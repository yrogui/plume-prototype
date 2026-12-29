// A2, point 12 : l'aller-retour vers la page Légal verrouille l'espace parent.
const assert = require('assert');
const isOpen = p => p.evaluate(() => !document.getElementById('parentOpen').hidden);
const st = L => L.base('6e', { mSecours: 'K7MQ2XPA', mSecoursVu: true });
module.exports = [
  { name: 'Espace parent, page Légal, retour : verrouillé', fn: async L => {
    const p = await L.open(L.base('6e')); await L.parent(p); assert.strictEqual(await isOpen(p), true);
    await L.go(p, '#legal'); await L.go(p, '#parent'); assert.strictEqual(await isOpen(p), false); } },
  { name: 'Code de secours affiché, page Légal puis autre onglet : plus visible à la réouverture', fn: async L => {
    const p = await L.open(st(L)); await L.parent(p);
    await p.click('#secShow'); await p.fill('#secAsk', '1379'); await p.click('#secAskGo');
    assert.ok((await p.textContent('#pinForm')).includes('K7MQ-2XPA'), 'code de secours non affiché');
    await L.go(p, '#legal'); await L.go(p, '#aujourdhui'); await L.parent(p);
    assert.strictEqual(await isOpen(p), true);
    assert.ok(!(await p.textContent('#pinForm')).includes('K7MQ'), 'le code de secours est resté affiché'); } },
];
