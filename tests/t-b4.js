// B4 : la saisie non enregistrée du parent survit au verrouillage, sans être écrite ni visible.
const assert = require('assert');
const vis = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }, id);
const isOpen = p => p.evaluate(() => !document.getElementById('parentOpen').hidden);
const val = (p, id) => p.evaluate(i => document.getElementById(i).value, id);
const st = L => L.base('6e', { goal: '', goalSet: true, rewards: [['Choisir le film'], ['Inviter un ami'], ['Une sortie']], rwSet: true, perWeek: '3', mSecours: 'K7MQ2XPA', mSecoursVu: true });
module.exports = [
  { name: 'Cas courant : objectif rempli, « Détails dans Confidentialité », retour, code : saisie retrouvée', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    assert.strictEqual(await vis(p, 'goalPend'), false);
    await p.fill('#goalText', 'les fractions'); await p.selectOption('#perWeek', '5');
    assert.strictEqual(await vis(p, 'goalPend'), true, 'message absent'); assert.strictEqual(await vis(p, 'rwPend'), false);
    await p.click('#goalForm a[href="#legal"]'); await p.waitForTimeout(250);
    await L.go(p, '#parent'); assert.strictEqual(await isOpen(p), false, 'pas verrouillé');
    // verrouillé : les champs ont repris les valeurs enregistrées, rien n'est écrit
    assert.strictEqual(await val(p, 'goalText'), ''); assert.strictEqual(await val(p, 'perWeek'), '3');
    assert.ok(!(await p.evaluate(() => localStorage.getItem('plume-proto-v1'))).includes('les fractions'));
    await L.go(p, '#aujourdhui'); assert.ok(!(await p.evaluate(() => document.body.innerText)).includes('les fractions'), 'visible dans l\'espace enfant');
    await L.parent(p); assert.strictEqual(await isOpen(p), true);
    assert.strictEqual(await val(p, 'goalText'), 'les fractions'); assert.strictEqual(await val(p, 'perWeek'), '5');
    assert.strictEqual(await vis(p, 'goalPend'), true); assert.strictEqual(await vis(p, 'goalUndo'), true);
    await p.click('#goalSaveRow button[type=submit]'); await p.waitForTimeout(200);
    assert.strictEqual(await vis(p, 'goalPend'), false); const s = await L.state(p); assert.strictEqual(s.goal, 'les fractions'); assert.strictEqual(s.perWeek, '5'); } },
  { name: 'Un nouveau rendu (synchro, autre formulaire enregistré) n\'écrase pas la saisie ; « Annuler » la retire', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    await p.fill('#goalText', 'la division'); await p.fill('#rw1', 'Un pique-nique');
    await L.run(p, `renderParent();renderRewards();syRender();return 1`);
    assert.strictEqual(await val(p, 'goalText'), 'la division'); assert.strictEqual(await val(p, 'rw1'), 'Un pique-nique');
    await p.fill('#rw0', 'Choisir le dessert'); await p.click('#rewardForm button[type=submit]'); await p.waitForTimeout(200);
    assert.strictEqual(await val(p, 'goalText'), 'la division', 'saisie de l\'objectif écrasée par l\'enregistrement des récompenses');
    assert.strictEqual(await vis(p, 'rwPend'), false); assert.strictEqual(await vis(p, 'goalPend'), true);
    assert.deepStrictEqual((await L.state(p)).rewards[1], ['Un pique-nique']);
    await p.click('#goalUndo'); assert.strictEqual(await val(p, 'goalText'), ''); assert.strictEqual(await vis(p, 'goalPend'), false);
    await p.click('#lockBtn'); await L.parent(p); assert.strictEqual(await val(p, 'goalText'), ''); } },
  { name: 'Classe et matières changées, passage en arrière-plan : tout est remis à l\'ouverture', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    await p.selectOption('#level', '1re'); await p.selectOption('#voie', 'T'); await p.waitForTimeout(100);
    await p.uncheck('#subjChecks input[value="Anglais"]');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.strictEqual(await isOpen(p), false); assert.strictEqual(await val(p, 'level'), '6e');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
    await L.parent(p);
    assert.deepStrictEqual([await val(p, 'level'), await val(p, 'voie'), await vis(p, 'voieRow')], ['1re', 'T', true]);
    assert.strictEqual(await p.isChecked('#subjChecks input[value="Anglais"]'), false); assert.strictEqual(await p.isChecked('#subjChecks input[value="Maths"]'), true);
    assert.strictEqual((await L.state(p)).level, '6e'); } },
  { name: 'Case d\'accord IA : pas de message ; avertissement à la fermeture seulement avec une saisie', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    const bu = () => p.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); dispatchEvent(e); return e.defaultPrevented; });
    await p.check('#aiConsent'); assert.strictEqual(await vis(p, 'goalPend'), false); assert.strictEqual(await bu(), false);
    await p.fill('#helpers', 'Mamie'); assert.strictEqual(await bu(), true);
    await L.run(p, `pdNoWarn=true;return 1`); assert.strictEqual(await bu(), false); } },
  { name: 'Verrouillage après 5 minutes sans toucher, taper ni défiler', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p); await p.fill('#goalText', 'les aires');
    await p.clock.runFor(240000); assert.strictEqual(await isOpen(p), true);
    await p.mouse.move(200, 300); await p.mouse.wheel(0, 200); await p.waitForTimeout(150); await p.clock.runFor(200000); assert.strictEqual(await isOpen(p), true, 'verrouillé malgré le défilement');
    await p.clock.runFor(130000); assert.strictEqual(await isOpen(p), false, 'pas verrouillé après 5 min');
    await L.parent(p); assert.strictEqual(await val(p, 'goalText'), 'les aires'); } },
  { name: 'Chapitres choisis puis « Revenir au choix automatique » : gardés dans la saisie', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    await p.evaluate(() => { document.getElementById('goalChBox').open = true; document.querySelectorAll('#goalChList details').forEach(d => d.open = true); });
    const ch = await p.$eval('#goalChList input[data-ch]:not(:checked)', e => e.dataset.ch);
    await p.check(`#goalChList input[data-ch="${ch}"]`);
    await p.click('#lockBtn'); await L.parent(p);
    assert.ok(await L.run(p, `return Array.isArray(goalChDraft)&&goalChDraft.includes(${JSON.stringify(ch)})`), 'chapitre choisi perdu');
    await p.evaluate(() => { document.getElementById('goalChBox').open = true; }); await p.click('#goalChAuto');
    await p.click('#lockBtn'); await L.parent(p);
    assert.strictEqual(await L.run(p, `return goalChDraft`), null, '« Revenir au choix automatique » perdu'); } },
];
