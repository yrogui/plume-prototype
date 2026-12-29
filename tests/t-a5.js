// A5 : retouches du lot A (défi rechargé, page « Moi », suivi et journal du parent).
const assert = require('assert');
const H = `
  const ch=e=>{const o=fxOpts(e,1);return o?{n:o.opts.length,read:i=>String(i+1)}:null};
  const good=e=>{const c=ch(e);for(let i=0;i<c.n;i++)if(verify(e,c.read(i)))return i;return -1};
  const bad=e=>{const c=ch(e);for(let i=0;i<c.n;i++)if(!verify(e,c.read(i)))return i;return -1};
  const tap=(e,i)=>judge(e,ch(e).read(i),'qc');
  const okQ=e=>!!ch(e)&&good(e)>=0&&bad(e)>=0;`;
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'");
module.exports = [
  { name: 'Défi de la 5e à la 1re : une erreur reste une erreur après rechargement', fn: async L => {
    let n = 0;
    for (const lv of ['5e', '4e', '3e', '2nde', '1re']) {
      const p = await L.open(L.base(lv, { doneToday: { '2027-01-11': { cahier: true, fiche: true } } }));
      const found = await L.run(p, `${H} for(let k=0;k<400;k++){const e=newSet(true)[0];if(e&&e.s==='Défi'&&okQ(e)){S.bonusDay=today();S.bonusQ=e;save();return true}}return false`);
      if (!found) continue; n++;
      await p.reload(); await p.waitForTimeout(250); await L.go(p, '#defi');
      const a = await L.run(p, `${H} const e=set[0];if(!bonusMode||e.s!=='Défi')return 'pas de défi';tap(e,bad(e));return tries`);
      assert.strictEqual(a, 1, lv + ' : ' + a);
      await p.reload(); await p.waitForTimeout(250); await L.go(p, '#defi');
      const r = await L.run(p, `${H} const e=set[0];tap(e,good(e));return {ok:S.log[0].ok,nc:S.log[0].nc,k:S.log[0].k,pts:S.lastPts}`);
      assert.deepStrictEqual([r.ok, r.nc, r.k, !!r.pts], [true, 1, 'défi', false], lv + ' : ' + JSON.stringify(r));
    }
    assert.ok(n >= 3, 'trop peu de classes avec un défi à choix : ' + n); } },
];
// Ligne du journal : réussite qui ne compte pas (question à choix réussie après une erreur).
const ent = (i, o = {}) => ({ id: 'l' + i, ts: Date.parse('2027-01-11T16:00:00') - i * 60000, d: '2027-01-11', t: '16:00', lv: '6e', ex: 'Fractions', ok: true, tries: 2, h: 0, with: 'En solo', k: 'mission', nc: 1, ...o });
module.exports.push(
  { name: 'Page « Moi » : pas de « Tout juste du premier coup » après une erreur', fn: async L => {
    const p = await L.open(L.base('6e', { log: [ent(0), ent(1, { tries: 1, nc: undefined })] })); await L.go(p, '#moi');
    const t = norm(await p.textContent('#cheer'));
    assert.ok(!/Tout juste/.test(t), t); } }
);
module.exports.push(
  { name: 'Suivi du parent : 6 réussites qui ne comptent pas sont « à retravailler »', fn: async L => {
    const p = await L.open(L.base('6e', { log: [0, 1, 2, 3, 4, 5].map(i => ent(i)), agg: { Fractions: { n: 6, f: 0, a: 0, k: 6 } } }));
    const r = await L.run(p, `return {w:fx8Weak('Fractions',S.agg['Fractions']),k:(S.agg['Fractions']||{}).k}`);
    assert.strictEqual(r.k, 6, 'agg'); assert.strictEqual(r.w, true, 'fx8Weak');
    await L.parent(p); const t = norm(await p.textContent('#parentOpen'));
    assert.ok(/Fractions[^]{0,80}à retravailler/.test(t), t.slice(t.indexOf('Fractions') - 50, t.indexOf('Fractions') + 200)); } }
);
module.exports.push(
  { name: 'Journal du parent : réussite qui ne compte pas au 1er essai affichée « après une erreur »', fn: async L => {
    const p = await L.open(L.base('6e', { log: [ent(0, { tries: 1 }), ent(1, { tries: 1, h: 1 })] })); await L.parent(p);
    const li = (await p.$$eval('#sessionLog li', e => e.map(x => x.textContent))).map(norm);
    assert.strictEqual(li.length, 2, li.join(' | '));
    for (const t of li) { assert.ok(t.includes('réussi après une erreur (question à choix : ne compte pas)'), t); assert.ok(!/premier coup|indice/.test(t), t); } } }
);
