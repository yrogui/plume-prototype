// B2 : plus de traces de maquette dans l'interface.
const assert = require('assert'), fs = require('fs'), path = require('path');
const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const norm = s => s.replace(/[\u202f\u00a0]/g, ' ').replace(/’/g, "'");
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }, sel);
// texte visible de toute l'app (toutes les vues, l'espace parent ouvert et l'écran du code) ; la page Légal est traitée en B8
const allText = p => p.evaluate(() => { document.querySelectorAll('.view:not(#v-legal)').forEach(v => v.classList.add('on')); document.getElementById('v-legal').classList.remove('on'); return document.body.innerText + ' ' + document.getElementById('gate').innerText + ' ' + document.title; });
module.exports = [
  { name: 'Badge de classe : seulement la classe, rien avant le choix', fn: async L => {
    const p = await L.open(null); assert.strictEqual((await p.textContent('#lvTag')).trim(), '');
    const q = await L.open(L.base('4e')); assert.strictEqual((await q.textContent('#lvTag')).trim(), '4e');
    const r = await L.open(L.base('1re')); assert.strictEqual((await r.textContent('#lvTag')).trim(), '1re générale'); } },
  { name: 'Titre, pied de page, carte « Pas compris ? », code de départ', fn: async L => {
    const p = await L.open(L.base('6e', { pinSet: false, pin: '2580' }));
    assert.ok(!/prototype/i.test(await p.title()), await p.title());
    assert.ok(!/prototype/i.test(await p.getAttribute('meta[name="claude:search"]', 'content')));
    assert.ok((await p.textContent('footer')).includes('Version de test, janvier 2027'));
    await L.go(p, '#cours'); assert.strictEqual(await vis(p, '#reExplain'), false, 'carte « Pas compris ? » visible sans IA');
    await L.go(p, '#parent'); await p.click('#openGate');
    assert.ok(norm(await p.textContent('#gateDemo')).includes('Code de départ : 2580'), await p.textContent('#gateDemo'));
    await p.fill('#gateCode', '2580'); await p.waitForTimeout(300);
    const t = await p.textContent('#parentOpen'); assert.ok(!/démo/i.test(t), (t.match(/.{60}démo.{60}/i) || [''])[0]);
    for (const lv of ['CP', '6e', '1re']) { const q = await L.open(L.base(lv)); await L.parent(q);
      const a = await allText(q); assert.ok(!/\bdémo\b|prototype|maquette/i.test(a), lv + ' : ' + (a.match(/.{60}(\bdémo\b|prototype|maquette).{60}/i) || [''])[0]); } } },
  { name: 'Ni script claude.ai ni vidéo absente du dépôt', fn: async L => {
    assert.ok(!SRC.includes('claude.ai/artifact'));
    for (const m of SRC.matchAll(/<source src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', m[1])), m[1]); } },
];
