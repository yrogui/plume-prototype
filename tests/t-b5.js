// B5 : changer le prénom quand des progrès existent demande s'il s'agit du même enfant.
const assert = require('assert');
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'");
const vis = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }, id);
const ent = { id: 'l1', ts: Date.parse('2027-01-08T16:00:00'), d: '2027-01-08', t: '16:00', lv: '6e', ex: 'Fractions', ok: true, tries: 1, h: 0, with: 'En solo', k: 'mission' };
const st = (L, o = {}) => L.base('6e', { log: [ent], days: ['2027-01-08'], mSecours: 'K7MQ2XPA', mSecoursVu: true, ...o });
const save = async p => { await p.click('#goalSaveRow button[type=submit]'); await p.waitForTimeout(200); };
module.exports = [
  { name: '« Non, c\'est un autre enfant » : rien n\'est enregistré, ancien prénom remis, autres champs en attente', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    await p.fill('#goalText', 'les fractions'); await p.fill('#kidName', 'Tom'); await save(p);
    assert.strictEqual(await vis(p, 'kidAsk'), true, 'pas de question'); assert.ok(norm(await p.textContent('#kidAsk')).includes('Est-ce le même enfant ?'));
    let s = await L.state(p); assert.deepStrictEqual([s.kid, s.goal], ['Léa', '']);
    await p.click('#kidOther');
    assert.strictEqual(await p.inputValue('#kidName'), 'Léa'); assert.strictEqual(await vis(p, 'kidAsk'), false);
    assert.ok(norm(await p.textContent('#kidOne')).includes('Plume suit un seul enfant par appareil pour l\'instant. Pour un autre enfant, utilisez un autre appareil ou un autre navigateur.'));
    assert.strictEqual(await vis(p, 'kidOne'), true); assert.strictEqual(await vis(p, 'goalPend'), true);
    s = await L.state(p); assert.deepStrictEqual([s.kid, s.goal], ['Léa', '']);
    await p.click('#lockBtn'); await L.parent(p);
    assert.strictEqual(await p.inputValue('#kidName'), 'Léa'); assert.strictEqual(await p.inputValue('#goalText'), 'les fractions'); assert.strictEqual(await vis(p, 'kidOne'), false); } },
  { name: '« Oui, je corrige son prénom » : enregistré', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    await p.fill('#kidName', 'Léna'); await save(p); assert.strictEqual(await vis(p, 'kidAsk'), true);
    await p.click('#kidSame'); await p.waitForTimeout(200);
    const s = await L.state(p); assert.strictEqual(s.kid, 'Léna'); assert.strictEqual(s.log.length, 1);
    assert.strictEqual(await vis(p, 'kidAsk'), false); assert.ok(/Enregistré/.test(await p.textContent('#saved'))); } },
  { name: 'Majuscule, accent, espace, premier prénom ou aucun progrès : pas de question', fn: async L => {
    for (const [o, name] of [[{}, 'LEA'], [{}, ' Lea '], [{}, 'léa'], [{ log: [], days: [] }, 'Tom']]) {
      const p = await L.open(st(L, o)); await L.parent(p); await p.fill('#kidName', name); await save(p);
      assert.strictEqual(await vis(p, 'kidAsk'), false, JSON.stringify([o, name])); assert.strictEqual((await L.state(p)).kid, name.trim()); } 
    // premier prénom (aucun prénom avant : l'accueil de bienvenue le demande)
    const q = await L.open(st(L)); assert.strictEqual(await L.run(q, `S.kid='';return kidAsk('Tom')`), false); } },
];
