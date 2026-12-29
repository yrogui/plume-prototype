// Vérification de fin de lot : parcours complets, tailles, thèmes, ancien état, synchro entre deux appareils.
const assert = require('assert'), fs = require('fs'), path = require('path');
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'etat-21d1f69.json'), 'utf8'));
const SIZES = [[390, 664], [320, 568], [820, 1180], [1280, 800]];
// répond juste à l'exercice affiché si on trouve la bonne réponse, sinon faux ; rend true si juste
const ANSWER = `const e=set[cur];const ch=S.level==='CP'&&Array.isArray(e.choix)&&e.choix.length>=2,o=fxOpts(e,1);
  let c=ch?e.choix.map((_,i)=>e.type==='num'?String(i+1):(e.cands||[])[i]):o?o.opts.map((_,i)=>String(i+1)):[String(e.show),String(e.ans),String(e.a)].filter(x=>x&&x!=='undefined');
  const i=c.findIndex(x=>{try{return verify(e,x)}catch(_){return false}});
  if(i<0)return false;if(ch)cpChoose(i);else judge(e,c[i],o?'qc':true);return !!done`;
const overflow = p => p.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
async function parcours(L, lv, size, dark) {
  const p = await L.open(L.base(lv, { goal: 'les fractions' }), { size }); if (dark) await p.emulateMedia({ colorScheme: 'dark' });
  const out = { lv, size: size.join('x'), dark };
  await L.go(p, '#aujourdhui'); out.ovA = await overflow(p);
  await L.go(p, '#cahier'); out.ovC = await overflow(p);
  let ok = 0;
  for (let i = 0; i < 3; i++) { const r = await L.run(p, ANSWER); if (r) ok++; else break; if (i < 2) { await p.click('#nextBtn'); await p.waitForTimeout(80); } }
  out.ok = ok; out.valid = await L.run(p, `return !!(S.doneToday[today()]||{}).cahier`);
  out.card = await p.evaluate(() => /Mission du jour validée/.test(document.getElementById('fb').textContent));
  await L.go(p, '#aujourdhui'); out.ovA2 = await overflow(p);
  await L.parent(p); out.parent = await p.evaluate(() => !document.getElementById('parentOpen').hidden); out.ovP = await overflow(p);
  await L.go(p, '#legal'); out.ovL = await overflow(p);
  await p.context().close(); return out; }
// faux serveur de synchro (get / put / delete), partagé par les deux appareils
function fakeSync() { const db = new Map(), log = [];
  const fn = b => { log.push(b.action); if (!b.action || !b.id) return { ok: true };
    const now = new Date().toISOString(), cur = db.get(b.id);
    if (b.action === 'get') return cur ? { status: 200, ver: cur.ver, blob: cur.blob, updated: cur.updated } : { status: 404 };
    if (b.action === 'put') { if ((cur ? cur.ver : 0) !== +b.ver) return { status: 409 }; const v = (cur ? cur.ver : 0) + 1; db.set(b.id, { ver: v, blob: b.blob, updated: now }); return { status: 200, ver: v, updated: now }; }
    if (b.action === 'delete') { db.delete(b.id); return { status: 200 }; }
    return { ok: true }; };
  return { fn, db, log }; }
module.exports = [
  { name: 'Parcours CP, CE1, 6e, 4e, 1re : accueil, mission, fin, espace parent (4 tailles, clair et sombre)', fn: async L => {
    const bad = [];
    for (const lv of ['CP', 'CE1', '6e', '4e', '1re']) for (const size of SIZES) for (const dark of [false, true]) {
      const r = await parcours(L, lv, size, dark);
      if (r.ok < 2 || !r.valid || !r.card || !r.parent || [r.ovA, r.ovC, r.ovA2, r.ovP, r.ovL].some(x => x > 1)) bad.push(r); }
    assert.deepStrictEqual(bad, []); } },
  { name: 'Ancien état (version 21d1f69) : s\'ouvre et garde ses progrès', fn: async L => {
    for (const lv of Object.keys(OLD)) { const p = await L.open(OLD[lv]); await L.go(p, '#aujourdhui'); await L.go(p, '#cahier'); await L.go(p, '#moi');
      const s = await L.state(p); assert.strictEqual(s.log.length, OLD[lv].log.length, lv); assert.deepStrictEqual(s.tot, OLD[lv].tot, lv);
      assert.deepStrictEqual(s.agg, OLD[lv].agg, lv); assert.strictEqual(s.kid, OLD[lv].kid); assert.strictEqual(s.pin, '1379'); } } },
  { name: 'Deux appareils avec le même code famille se synchronisent', fn: async L => {
    const srv = fakeSync();
    const a = await L.open(L.base('6e', { log: [{ id: 'la1', ts: Date.now() - 864e5, d: '2027-01-10', t: '17:00', lv: '6e', ex: 'Fractions', ok: true, tries: 1, h: 0, k: 'mission' }] }), { relay: srv.fn });
    await L.parent(a); await a.click('#syncCreate'); await a.waitForFunction(() => { try { return !!SY.on; } catch (e) { return false; } }, null, { timeout: 20000 }).catch(() => {});
    await a.waitForTimeout(3000); const code = await L.run(a, 'return SY.code||""'); assert.ok(code && srv.db.size === 1, 'code non créé : ' + code + ' ' + srv.log);
    const b = await L.open(L.base('6e', { log: [] }), { relay: srv.fn }); await L.parent(b);
    await b.fill('#syncCode', code); await b.click('#syncJoinGo'); await b.waitForSelector('#syncJoinYes', { timeout: 20000 }); await b.click('#syncJoinYes');
    await b.waitForTimeout(3000);
    assert.ok((await L.state(b)).log.some(l => l.id === 'la1'), 'B n\'a pas reçu le journal de A');
    await L.run(b, `S.log.unshift({id:'lb1',ts:Date.now(),d:today(),t:'17:05',lv:'6e',ex:'Fractions',ok:true,tries:1,h:0,k:'mission'});save()`);
    await L.run(b, `sync('manual')`); await b.waitForTimeout(2500);
    await L.run(a, `sync('manual')`); await a.waitForTimeout(2500);
    assert.ok((await L.state(a)).log.some(l => l.id === 'lb1'), 'A n\'a pas reçu le journal de B');
    for (const p of [a, b]) { const k = await L.run(p, 'return Object.keys(syOut())'); assert.ok(!k.includes('mSecours') && !k.includes('mRelire')); } } },
];
