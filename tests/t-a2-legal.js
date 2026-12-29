// A2, point 12 : l'aller-retour vers la page Légal verrouille l'espace parent.
const assert = require('assert');
const isOpen = p => p.evaluate(() => !document.getElementById('parentOpen').hidden);
module.exports = [
  { name: 'Espace parent, page Légal, retour : verrouillé', fn: async L => { L_ = L;
    const p = await L.open(L.base('6e')); await L.parent(p); assert.strictEqual(await isOpen(p), true);
    await L.go(p, '#legal'); await L.go(p, '#parent'); assert.strictEqual(await isOpen(p), false); } },
];
