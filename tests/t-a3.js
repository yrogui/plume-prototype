// A3 : sans l'accord IA, un seul bouton de validation (le clavier) ; avec l'IA, « Vérifier » lit la copie.
const assert = require('assert');
const vis = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e || e.closest('[hidden]')) return false; const r = e.getClientRects(); return r.length > 0 && getComputedStyle(e).visibility !== 'hidden'; }, sel);
// mission sans question à choix (sauf demande contraire), première question affichée
const H = `const qc=e=>!!fxOpts(e,1);const pick=(f,n)=>{const r=[];for(let k=0;k<3000&&r.length<n;k++)for(const e of newSet())if(r.length<n&&f(e))r.push(e);return r};
  const mission=s=>{S.doneToday={};bonusMode=false;practice=false;set=s;S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx()};`;
const plain = `${H} mission(pick(e=>!qc(e)&&e.type!=='mx',3));`;
const checkVisible = async p => ({ check: await vis(p, '#checkBtn'), typed: await vis(p, '#typedBtn'), input: await vis(p, '#typed') });
const noDemo = async p => { const t = await p.evaluate(() => document.getElementById('v-cahier').innerText + ' ' + document.getElementById('v-aujourdhui').innerText); assert.ok(!/Démo|démo|fini d.écrire/.test(t), t.match(/.{0,60}(Démo|démo|fini d.écrire).{0,60}/)); };
module.exports = [
  { name: 'Sans IA, 6e : un seul bouton de validation, pas de « Démo », une réponse tapée se valide', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier'); await L.run(p, plain);
    assert.deepStrictEqual(await checkVisible(p), { check: false, typed: true, input: true });
    await noDemo(p);
    await p.fill('#typed', '12345'); await p.click('#typedBtn'); await p.waitForTimeout(150);
    assert.ok(await p.evaluate(() => /\b(ok|ko|wait)\b/.test(document.getElementById('fb').className)), 'pas de retour');
    await noDemo(p); } },
  { name: 'Sans IA : toujours un seul bouton après « Exercice suivant » et après un rechargement', fn: async L => {
    const p = await L.open(L.base('CE2')); await L.go(p, '#cahier'); await L.run(p, plain + `next();`);
    assert.deepStrictEqual(await checkVisible(p), { check: false, typed: true, input: true }, 'après Exercice suivant');
    await L.run(p, 'save()'); await p.reload(); await p.waitForTimeout(300); await L.go(p, '#cahier');
    const qcNow = await L.run(p, 'return !!fxOpts(set[cur],1)');
    const r = await checkVisible(p); assert.strictEqual(r.check, false); assert.strictEqual(r.typed, true); assert.strictEqual(r.input, true, 'case fermée ' + qcNow); } },
  { name: 'Sans IA : la ligne « Brouillon » au-dessus du cahier, sauf en CP et pour un choix', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier'); await L.run(p, plain);
    assert.ok(await vis(p, '#nbLab'), 'pas de ligne Brouillon'); const t = (await p.textContent('#nbLab')).replace(/[  ]/g, ' ');
    assert.ok(/Brouillon/.test(t) && /Cherche ici si tu veux, puis tape ta réponse\./.test(t), t);
    await L.run(p, `${H} mission(pick(qc,3));`); assert.ok(!(await vis(p, '#nbLab')), 'visible pour un choix');
    const q = await L.open(L.base('CP')); await L.go(q, '#cahier'); assert.ok(!(await vis(q, '#nbLab')), 'visible en CP'); } },
  { name: 'Sans IA : l\'accueil dit « 3 exercices », sans « au cahier »', fn: async L => {
    const p = await L.open(L.base('CM1')); await L.go(p, '#aujourdhui'); const t = await p.evaluate(() => document.getElementById('v-aujourdhui').innerText);
    assert.ok(/3 exercices/.test(t) && !/3 exercices au cahier/.test(t), t.slice(0, 400)); } },
  { name: 'Sans IA, question à choix : toucher une réponse marche toujours', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier'); await L.run(p, `${H} mission(pick(qc,3));`);
    assert.ok(await vis(p, '#qcCh .qcb'), 'pas de boutons de choix'); assert.strictEqual(await vis(p, '#checkBtn'), false);
    await p.click('#qcCh .qcb'); await p.waitForTimeout(150);
    assert.ok(await p.evaluate(() => /\b(ok|ko)\b/.test(document.getElementById('fb').className))); } },
  { name: 'L\'affichage suit l\'accord IA tout de suite (donné, retiré, perdu)', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier'); await L.run(p, plain);
    await L.run(p, `S.aiConsent=true;S.aiToken='tok-test';aiStatus()`);
    assert.strictEqual(await vis(p, '#checkBtn'), true, 'Vérifier absent avec l\'IA'); assert.strictEqual((await p.textContent('#checkBtn')).trim(), 'Vérifier');
    assert.ok(!(await vis(p, '#nbLab')), 'Brouillon avec l\'IA');
    await L.run(p, `S.aiConsent=false;aiStatus()`); assert.strictEqual(await vis(p, '#checkBtn'), false, 'retiré');
    await L.run(p, `S.aiConsent=true;S.aiToken='';S.aiLost=true;aiStatus()`); assert.strictEqual(await vis(p, '#checkBtn'), false, 'perdu'); await noDemo(p); } },
  { name: 'Avec une IA simulée : « Vérifier » est visible et envoie l\'image', fn: async L => {
    const sent = [];
    const p = await L.open(L.base('6e', { aiConsent: true, aiToken: 'tok-test' }), { relay: b => { sent.push(b); return b.action === 'read' ? { ok: true, kind: 'answer', lu: '12', reponse_finale: '12', confiance: 0.9 } : { ok: true }; } });
    await L.go(p, '#cahier'); await L.run(p, plain); assert.strictEqual(await vis(p, '#checkBtn'), true);
    const b = await p.$('#pad'); const r = await b.boundingBox(); await p.mouse.move(r.x + 40, r.y + 40); await p.mouse.down(); await p.mouse.move(r.x + 90, r.y + 70, { steps: 5 }); await p.mouse.up();
    await p.click('#checkBtn'); await p.waitForTimeout(800);
    const rd = sent.find(x => x.action === 'read'); assert.ok(rd && typeof rd.image === 'string' && rd.image.length > 100, 'image non envoyée');
    assert.ok(/J.ai lu/.test(await p.textContent('#fb'))); } },
  { name: 'Avec l\'IA, lecture en panne : message clair, la case s\'ouvre', fn: async L => {
    const p = await L.open(L.base('6e', { aiConsent: true, aiToken: 'tok-test' }), { relay: b => b.action === 'read' ? { ok: false, error: 'panne', status: 500 } : { ok: true } });
    await L.go(p, '#cahier'); await L.run(p, plain);
    const b = await p.$('#pad'); const r = await b.boundingBox(); await p.mouse.move(r.x + 40, r.y + 40); await p.mouse.down(); await p.mouse.move(r.x + 90, r.y + 70, { steps: 5 }); await p.mouse.up();
    await p.click('#checkBtn'); await p.waitForTimeout(800);
    const t = (await p.textContent('#fb')).replace(/[  ]/g, ' ').replace(/’/g, "'");
    assert.ok(/Je n'arrive pas à lire ta copie pour le moment\. Tape ta réponse dans la case\./.test(t), t); assert.ok(await vis(p, '#typed')); } },
];
