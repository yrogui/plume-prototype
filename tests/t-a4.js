// A4 : textes vrais sur ce qui est envoyé, copie des données, effacement de l'appareil.
const assert = require('assert'), fs = require('fs');
const N = t => String(t).replace(/[  ]/g, ' ').replace(/’/g, "'");
const texts = p => p.evaluate(() => ({ n: document.getElementById('lgEnfNote').textContent, d: document.getElementById('footDemo').textContent }));
const EXCL = ['pin', 'mSecours', 'mSecoursVu', 'mRelire', 'aiToken', 'revokePending', 'device', 'sy', 'syC', 'sySeen', 'syOld', 'syRst', 'syRstMine', 'gateF', 'gateLk', 'gateLv', 'concerns', 'cfz', 'cfLoc', 'cfOld', 'pinHist'];
const rich = L => L.base('6e', { goal: 'les fractions', mSecours: 'K7MQ2XPA', mSecoursVu: true, aiConsent: true, aiToken: 'tok-actif-123', revokePending: 'tok-ancien-456', device: 'dev-test',
  concerns: [{ t: Date.now() - 864e5, seen: true, seenAt: Date.now(), lv: 'léger', id: 'c1' }], pinHist: [{ t: Date.now() - 864e5, k: 'choisi' }], gateF: 2,
  log: [{ id: 'l1', ts: Date.now(), d: '2027-01-10', t: '17:00', lv: '6e', ex: 'Fractions', ok: true, tries: 1, h: 0, k: 'mission' }] });
async function eraseUI(p, word = 'EFFACER') { await p.click('#dataDel'); await p.fill('#dataDelWord', word); await p.click('#dataDelGo'); }
module.exports = [
  { name: 'Ce qui est envoyé : textes vrais dans les 4 cas, sans « démo », mis à jour quand l\'accord change', fn: async L => {
    const p = await L.open(L.base('6e')); const set = (ai, sy) => L.run(p, `S.aiConsent=${ai};S.aiToken=${ai ? "'tok'" : "''"};SY.on=${sy};aiStatus();syInd()`);
    const cas = {};
    for (const [ai, sy] of [[false, false], [true, false], [false, true], [true, true]]) { await set(ai, sy); cas[ai + '/' + sy] = await texts(p); }
    for (const [k, v] of Object.entries(cas)) { assert.ok(!/démo/i.test(v.n + v.d), k + ' : ' + JSON.stringify(v)); }
    const n = k => N(cas[k].n), d = k => N(cas[k].d);
    assert.ok(/rien n'est envoyé/.test(n('false/false')) && /rien n'est envoyé/.test(d('false/false')), JSON.stringify(cas['false/false']));
    assert.ok(!/rien n'est envoyé/.test(n('true/false') + d('true/false')), 'IA : ' + JSON.stringify(cas['true/false']));
    assert.ok(/Quand tu touches « Vérifier », l'image de ta réponse est envoyée à une IA qui la lit\./.test(n('true/false')), n('true/false'));
    assert.ok(/IA/.test(d('true/false')) && !/famille/.test(n('true/false')), d('true/false'));
    assert.ok(/famille/.test(n('false/true')) && !/IA/.test(n('false/true')) && /famille/.test(d('false/true')) && !/IA/.test(d('false/true')), JSON.stringify(cas['false/true']));
    assert.ok(/famille/.test(n('true/true')) && /IA/.test(n('true/true')) && /famille/.test(d('true/true')) && /IA/.test(d('true/true')), JSON.stringify(cas['true/true']));
    // en CP, l'IA ne lit rien, même avec l'accord
    const q = await L.open(L.base('CP', { aiConsent: true, aiToken: 'tok' })); assert.ok(/rien n'est envoyé/.test(N((await texts(q)).n)), N((await texts(q)).n)); } },
  { name: 'Copie des données : fichier plume-AAAA-MM-JJ.json, sans code, jeton ni alerte', fn: async L => {
    const p = await L.open(rich(L)); await L.parent(p);
    const note = N(await p.textContent('#dataCard')); assert.ok(/Les codes et les messages importants n'y sont pas\. Plume ne sait pas recharger ce fichier : il sert à garder une trace\./.test(note), note);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dataGet')]);
    assert.strictEqual(dl.suggestedFilename(), 'plume-2027-01-11.json');
    const f = await dl.path(), j = JSON.parse(fs.readFileSync(f, 'utf8')), raw = fs.readFileSync(f, 'utf8');
    for (const k of EXCL) assert.ok(!(k in j), 'clé ' + k);
    for (const s of ['1379', 'K7MQ', 'tok-actif', 'tok-ancien', 'dev-test']) assert.ok(!raw.includes(s), 'contient ' + s);
    assert.strictEqual(j.kid, 'Léa'); assert.strictEqual(j.log.length, 1); assert.strictEqual(j.goal, 'les fractions'); } },
  { name: 'Effacement : retrait de l\'accord IA, accueil neuf, rien de l\'ancien enfant 5 s plus tard, même avec un second onglet', fn: async L => {
    const sent = [];
    const p = await L.open(rich(L), { relay: b => { sent.push(b); return { ok: true }; } });
    const p2 = await p.context().newPage(); await p2.goto(p.url()); await p2.waitForTimeout(400);
    await L.run(p2, `setInterval(()=>{try{save()}catch(e){}},200)`);   // l'autre onglet écrit sans arrêt
    await L.parent(p);
    const txt = N(await p.evaluate(() => { document.getElementById('dataDel').click(); return document.getElementById('dataCard').textContent; }));
    assert.ok(/copie téléchargée ne permet pas de les remettre/.test(txt) && /Supprimer les données de la famille sur le serveur/.test(txt), txt);
    await p.fill('#dataDelWord', 'EFFACER'); await p.click('#dataDelGo');
    await p.waitForTimeout(5500);
    assert.deepStrictEqual(sent.map(b => b.action + ':' + b.token).sort(), ['revoke:tok-actif-123', 'revoke:tok-ancien-456']);
    for (const pg of [p, p2]) { const raw = await pg.evaluate(() => localStorage.getItem('plume-proto-v1') || '');
      assert.ok(!/Léa|fractions|tok-|K7MQ/.test(raw), 'ancien enfant encore là : ' + raw.slice(0, 200)); }
    assert.ok(await p.evaluate(() => { const w = document.getElementById('welT'); return !!w && w.getClientRects().length > 0 && /Bienvenue dans Plume/.test(w.textContent); }), 'pas d\'accueil'); } },
  { name: 'Effacement : sans EFFACER, rien ne se passe', fn: async L => {
    const p = await L.open(rich(L), { relay: () => ({ ok: true }) }); await L.parent(p); await eraseUI(p, 'effacer pas');
    await p.waitForTimeout(400); assert.strictEqual((await L.state(p)).kid, 'Léa'); } },
  { name: 'Effacement : retrait de l\'accord en échec, « Réessayer » puis « Effacer quand même »', fn: async L => {
    let n = 0; const p = await L.open(rich(L), { relay: b => { n++; return { ok: false, status: 500 }; } }); await L.parent(p); await eraseUI(p);
    await p.waitForTimeout(500); const t = N(await p.textContent('#dataCard')); assert.ok(/Réessayer/.test(t) && /Effacer quand même/.test(t), t);
    assert.strictEqual((await L.state(p)).kid, 'Léa'); const n1 = n; await p.click('#dataRetry'); await p.waitForTimeout(500); assert.ok(n > n1, 'pas de nouvel essai');
    await p.click('#dataForce'); await p.waitForTimeout(1500);
    const raw = await p.evaluate(() => localStorage.getItem('plume-proto-v1') || ''); assert.ok(!/Léa/.test(raw)); } },
  { name: 'Effacement avec synchro : rien n\'est effacé sur le serveur de synchro', fn: async L => {
    const sent = []; const p = await L.open(rich(L, {}), { relay: b => { sent.push(b); return { ok: true }; } });
    await L.run(p, `SY.on=true;SY.id='fam-test';SY.k='k';save()`); await L.parent(p); await eraseUI(p); await p.waitForTimeout(2500);
    assert.ok(!sent.some(b => b.action === 'delete'), 'suppression envoyée : ' + JSON.stringify(sent.map(b => b.action))); } },
  { name: 'Page Légal : les passages sans valeur restent surlignés (25 + la légende, texte du test gratuit B8)', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#legal');
    const r = await p.evaluate(() => { const m = [...document.querySelectorAll('#v-legal mark')]; return { n: m.length, b: m.filter(x => /^\[.*\]$/.test(x.textContent.trim())).length }; });
    assert.deepStrictEqual(r, { n: 26, b: 25 }); } },
];
