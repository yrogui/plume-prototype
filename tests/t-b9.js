// B9 : retouches après la relecture du lot B.
const assert = require('assert');
const relay = db => b => { if (!b.action || !b.id) return { ok: true }; const now = new Date().toISOString(), c = db.get(b.id);
  if (b.action === 'get') return c ? { status: 200, ...c } : { status: 404 };
  if (b.action === 'put') { if ((c ? c.ver : 0) !== +b.ver) return { status: 409 }; const v = (c ? c.ver : 0) + 1; db.set(b.id, { ver: v, blob: b.blob, updated: now }); return { status: 200, ver: v, updated: now }; }
  return { status: 200 }; };
const H = `const pick=(f,n)=>{const r=[];for(let k=0;k<3000&&r.length<n;k++)for(const e of newSet())if(r.length<n&&f(e)&&!r.some(x=>x.q===e.q))r.push(e);return r};
  const s=pick(e=>!fxOpts(e,1)&&e.type==='num'&&typeof e.ans==='number'&&!e.unit,3);S.doneToday={};bonusMode=false;practice=false;set=s;S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx();return String(s[0].ans)`;
const lire = async (L, lu) => { let r = null; const p = await L.open(L.base('6e', { aiConsent: true, aiToken: 'tok-test' }), { relay: b => b.action === 'read' ? r : { ok: true } });
  await L.go(p, '#cahier'); const ans = await L.run(p, H), v = lu === undefined ? ans : lu; r = { ok: true, kind: 'answer', lu: v, reponse_finale: v, confiance: .9 };
  await p.$eval('#pad', e => e.scrollIntoView({ block: 'center' })); const b = await (await p.$('#pad')).boundingBox();
  await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); await p.mouse.move(b.x + 90, b.y + 70, { steps: 5 }); await p.mouse.up();
  await p.click('#checkBtn'); await p.waitForTimeout(600); return p; };
module.exports = [
  { name: 'Saisie en attente : un réglage reçu d\'un autre appareil n\'est pas écrasé', fn: async L => {
    const fn = relay(new Map()), o = { rewards: [['F'], ['A'], ['S']], rwSet: true, perWeek: '3', mSecours: 'K7MQ2XPA', mSecoursVu: true };
    const a = await L.open(L.base('6e', o), { relay: fn }); await L.parent(a); await a.click('#syncCreate'); await a.waitForTimeout(2500);
    const code = await L.run(a, 'return SY.code||""');
    const b = await L.open(L.base('6e', o), { relay: fn }); await L.parent(b); await b.fill('#syncCode', code); await b.click('#syncJoinGo'); await b.waitForSelector('#syncJoinYes'); await b.click('#syncJoinYes'); await b.waitForTimeout(2500);
    await a.fill('#goalText', 'les fractions'); await L.go(a, '#aujourdhui'); await a.clock.runFor(60000);
    await b.clock.runFor(90000); await b.selectOption('#level', '5e'); await b.selectOption('#perWeek', '6'); await b.fill('#helpers', 'Mamie'); await b.click('#goalSaveRow button'); await b.waitForTimeout(300);
    await L.run(b, "sync('manual')"); await b.waitForTimeout(2000); await a.clock.runFor(120000); await L.run(a, "sync('manual')"); await a.waitForTimeout(2000);
    await L.parent(a); assert.deepStrictEqual([await a.inputValue('#level'), await a.inputValue('#perWeek'), await a.inputValue('#helpers'), await a.inputValue('#goalText')], ['5e', '6', 'Mamie', 'les fractions']);
    await a.click('#goalSaveRow button'); await a.waitForTimeout(300); const s = await L.state(a); assert.deepStrictEqual([s.level, String(s.perWeek), s.helpers, s.goal], ['5e', '6', 'Mamie', 'les fractions']); } },
  { name: 'Espace parent resté ouvert, curseur dans un champ : le réglage reçu de l\'autre appareil est gardé', fn: async L => {
    const fn = relay(new Map()), o = { rewards: [['F'], ['A'], ['S']], rwSet: true, perWeek: '3', mSecours: 'K7MQ2XPA', mSecoursVu: true };
    const a = await L.open(L.base('6e', o), { relay: fn }); await L.parent(a); await a.click('#syncCreate'); await a.waitForTimeout(2500);
    const code = await L.run(a, 'return SY.code||""');
    const b = await L.open(L.base('6e', o), { relay: fn }); await L.parent(b); await b.fill('#syncCode', code); await b.click('#syncJoinGo'); await b.waitForSelector('#syncJoinYes'); await b.click('#syncJoinYes'); await b.waitForTimeout(2500);
    await a.click('#goalText'); await a.keyboard.type('fractions'); await a.clock.runFor(60000);
    await b.clock.runFor(90000); await b.selectOption('#level', '5e'); await b.selectOption('#perWeek', '6'); await b.click('#goalSaveRow button'); await b.waitForTimeout(300);
    await L.run(b, "sync('manual')"); await b.waitForTimeout(2000); await a.clock.runFor(120000); await L.run(a, "sync('manual')"); await a.waitForTimeout(2000);
    assert.strictEqual(await L.run(a, 'return S.level'), '5e', 'réglage non reçu'); assert.strictEqual(await a.inputValue('#goalText'), 'fractions');
    await a.click('#goalSaveRow button'); await a.waitForTimeout(300); const s = await L.state(a); assert.deepStrictEqual([s.level, String(s.perWeek), s.goal], ['5e', '6', 'fractions']); } },
  { name: '« Oui, corrige » : un double appui ne saute pas le résultat', fn: async L => {
    const p = await lire(L), b = await (await p.$('#aiYes')).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await p.touchscreen.tap(x, y); await p.waitForTimeout(180); await p.touchscreen.tap(x, y); await p.waitForTimeout(300);
    assert.deepStrictEqual(await L.run(p, 'return [cur,done]'), [0, true]);
    await p.clock.runFor(1000); await p.click('#nextBtn'); assert.strictEqual(await L.run(p, 'return cur'), 1); } },
  { name: 'Lecture vide : traitée comme illisible, aucune question', fn: async L => {
    const p = await lire(L, ''); assert.strictEqual(await p.$('#aiYes'), null); assert.ok((await p.textContent('#fb')).includes('Réécris')); assert.strictEqual((await L.state(p)).log.length, 0); } },
  { name: 'Première visite du parent : guidé vers le code de départ, puis vers le choix du sien', fn: async L => {
    const p = await L.open(L.base('6e', { pin: '', pinSet: false })); await L.go(p, '#parent');
    assert.ok(await p.isVisible('#lockFirst')); assert.ok(!(await p.textContent('#lockFirst')).includes('2580'));
    await L.parent(p, '2580'); assert.ok(await p.isVisible('#pinFirst')); await p.click('#pinFirstGo'); assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'pinNew'); } },
  { name: 'Code déjà choisi : aucune invitation ; « Annuler » ferme la question sur le prénom', fn: async L => {
    const p = await L.open(L.base('6e', { mSecours: 'K7MQ2XPA', mSecoursVu: true, days: ['2027-01-08'] })); await L.go(p, '#parent'); assert.ok(!await p.isVisible('#lockFirst')); await L.parent(p); assert.ok(!await p.isVisible('#pinFirst'));
    await p.fill('#kidName', 'Zoé'); await p.click('#goalSaveRow button'); assert.ok(await p.isVisible('#kidAsk')); await p.click('#goalUndo'); assert.ok(!await p.isVisible('#kidAsk')); } },
];
