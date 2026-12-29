// B8 : page Légal pour le test gratuit (texte à faire relire par un juriste).
const assert = require('assert');
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ');
module.exports = [
  { name: 'Titres, sommaire, pied de page et sections des conditions', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#legal');
    assert.strictEqual(norm(await p.textContent('#h-legal')), 'Conditions du test et confidentialité');
    assert.strictEqual(norm(await p.textContent('#lg-cgv')), 'Conditions du test gratuit');
    assert.ok(norm(await p.textContent('nav.toc')).includes('Conditions du test'));
    assert.ok(norm(await p.textContent('footer')).includes('Conditions du test et confidentialité'));
    const h3 = (await p.$$eval('#v-legal h3', e => e.map(x => x.textContent))).map(norm).filter(t => /^\d+\./.test(t));
    assert.deepStrictEqual(h3, ['1. Le service', '2. Qui peut participer', '3. Un test gratuit', '4. Arrêter le test', '5. Une version de test', "6. Ce que fait l'IA, et ses limites", '7. Récompenses', '8. Propriété intellectuelle', '9. Responsabilité', '10. Modification des conditions', '11. Litiges']); } },
  { name: 'Textes du test gratuit présents, affirmations fausses retirées, passages à compléter surlignés', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#legal');
    const t = norm(await p.textContent('#v-legal'));
    for (const x of ["Si la lecture est activée, l'image de ta réponse est gardée environ 30 jours par Anthropic, l'entreprise de l'IA, puis effacée. Plume ne la garde pas.",
      'Tes parents, et les proches à qui ils donnent le code famille, voient tes progrès. Pendant le test, tes parents peuvent aussi choisir d\'envoyer à l\'équipe de Plume une image de ta page de suivi. Personne d\'autre ne voit tes progrès.',
      'Le test est gratuit : pas d\'abonnement, pas de paiement, pas de carte bancaire.',
      "Il n'y a pas de compte, et Plume ne demande pas d'adresse e-mail.",
      'Les pages de Plume sont servies par GitHub Pages',
      "l'image d'une réponse et l'énoncé de l'exercice (sans prénom ni nom) passent par notre serveur relais",
      "Si GitHub ou l'hébergeur de notre serveur traitent des données hors de l'UE",
      'Safari peut le faire après plusieurs jours sans visite',
      "Dans l'espace parent, vous pouvez aussi télécharger une copie, effacer les données de l'appareil, supprimer celles du serveur et retirer l'accord pour l'IA.",
      "tant que le parent n'a pas choisi son code", 'Brouillon']) assert.ok(t.includes(x), x);
    for (const x of [/Apple/, /abonnement mensuel|Prix et paiement|renouvelle automatiquement/i, /statistiques agrégées/, /e-mail d'avertissement/, /Union européenne chez/, /réexplications/, /démo/, /Le compte parent/, /en dehors de l'abonnement/, /Votre abonnement/, /résilier/])
      assert.ok(!x.test(t), String(x));
    const m = (await p.$$eval('#v-legal mark', e => e.map(x => x.textContent.trim()))).map(norm);
    for (const x of ['[raison sociale]', '[nom]', '[téléphone]', '[adresse e-mail]', "[nom, adresse et téléphone de l'hébergeur]", '[hébergeur du serveur, pays]', '[durée]', '[nom et site du médiateur]']) assert.ok(m.includes(x), x); } },
  { name: 'Texte de l\'accord IA : ce qui est envoyé, conforme à l\'appel du relais', fn: async L => {
    const sent = [];
    const p = await L.open(L.base('6e', { aiConsent: true, aiToken: 'tok-test', mSecours: 'K7MQ2XPA', mSecoursVu: true }), { relay: b => { sent.push(b); return b.action === 'read' ? { ok: true, kind: 'answer', lu: '1', reponse_finale: '1', confiance: 0.9 } : { ok: true }; } });
    await L.parent(p);
    const t = norm(await p.textContent('#aiConsentHelp'));
    assert.ok(t.includes("Sont envoyés à notre serveur relais, qui ne garde pas l'image : l'image de la réponse, l'énoncé de l'exercice, un identifiant d'appareil tiré au hasard et le jeton de votre accord. Pas de prénom."), t);
    assert.ok(!t.includes("Seule l'image de la réponse est envoyée"));
    await L.go(p, '#cahier');
    await L.run(p, `const e=newSet().find(x=>!fxOpts(x,1))||newSet()[0];S.doneToday={};bonusMode=false;practice=false;set=[e,...newSet().slice(1)];S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx();return 1`);
    await p.$eval('#pad', e => e.scrollIntoView({ block: 'center' })); const b = await (await p.$('#pad')).boundingBox();
    await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); await p.mouse.move(b.x + 90, b.y + 70, { steps: 5 }); await p.mouse.up();
    await p.click('#checkBtn'); await p.waitForTimeout(600);
    const rd = sent.find(x => x.action === 'read'); assert.ok(rd, 'pas de lecture');
    assert.deepStrictEqual(Object.keys(rd).sort(), ['action', 'device', 'image', 'q', 'token']);
    assert.ok(!JSON.stringify(rd).includes('Léa'), 'prénom envoyé'); } },
];
