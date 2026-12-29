// B10 : textes exacts pour les parents de CP et la page Légal ; « pas ton nom » avant l'envoi de l'écriture.
const assert = require('assert');
const ia = { aiConsent: true, aiToken: 'tok-test' }, relay = () => ({ ok: true });
const vu = (p, s) => p.$eval(s, e => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0);
const mis = (L, p, f) => L.run(p, `const t=${f};let r=[];for(let k=0;k<4000&&r.length<3;k++)for(const e of newSet())if(r.length<3&&t(e))r.push(e);if(r.length<3)throw new Error('exercices introuvables');S.doneToday={};bonusMode=false;practice=false;set=r;S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx()`);
module.exports = [
  { name: 'CP : le message aux parents parle des dictées tapées', fn: async L => {
    const p = await L.open(L.base('CP')); await L.parent(p); const t = await p.$eval('#cfCP', e => e.textContent);
    assert(/tape du texte seulement dans les dictées et quand il demande de changer un contrôle/.test(t) && !/ne tape jamais/.test(t) && !/ne vous signalera donc rien/.test(t), t); } },
  { name: 'CP : hors dictée, aucun exercice ne demande de taper des mots', fn: async L => {
    const p = await L.open(L.base('CP', { subj: ['Maths', 'Français', 'Anglais', 'IA pour les jeunes'] })); await L.go(p, '#cahier');
    const r = await L.run(p, `const o={};let n=0;for(const g of GEN)for(let i=0;i<6;i++){const e=g();if(e.type!=='word'&&e.type!=='mx')continue;set=[e];cur=0;renderEx();const vis=!$('typedBox').hidden&&$('typed').getBoundingClientRect().height>0,ch=$('cpCh')&&!$('cpCh').hidden;if(vis&&!ch){n++;if(!fx13Dict(e)&&!e.ecoute)o[e.nk||e.skill]=e.q}}return{n,o}`);
    assert(r.n > 0, 'aucune dictée tapée trouvée'); assert.deepStrictEqual(r.o, {}); } },
  { name: 'Légal : contenu des alertes et image envoyée par les parents', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#legal');
    const lu = async x => (await p.$eval(x, e => e.textContent)).replace(/[\u00a0\u202f\s]+/g, ' ').replace(/’/g, "'");
    const s = await lu('#lg-sync'), c = await lu('#lg-confidence'), k = await lu('#lg-enfant + ul');
    assert(!/date et heure seulement/.test(s) && /niveau « léger » ou « sérieux », si un parent les a vues, et quand ; jamais ce que l'enfant a écrit/.test(s));
    assert(/seulement la date, l'heure, le niveau de l'alerte, si un parent l'a vue, et quand\./.test(c)); assert((await lu('#v-legal')).includes("vous pouvez choisir de nous envoyer vous-même une image de la page de suivi : l'app ne l'envoie jamais seule.")); assert(/une image de ta page de suivi\. Personne d'autre ne voit/.test(k));
    assert(s.includes('Base : exécution du contrat avec le parent') && s.includes('[hébergeur, pays]'), 'base légale ou passage à remplir modifié'); } },
  { name: 'Une alerte ne contient que les champs annoncés dans Légal', fn: async L => {
    const p = await L.open(L.base('6e')); const k = await L.run(p, `S.concerns=[];cfNote('léger');S.pinSet=true;cfAuth=true;renderCf();$('cfSeen').click();return Object.keys(S.concerns[0]).sort()`);
    assert.deepStrictEqual(k, ['id', 'lv', 'seen', 'seenAt', 't']); } },
  { name: '« Pas ton nom » : visible seulement quand la copie part à l\'IA', fn: async L => {
    const p = await L.open(L.base('6e', ia), { relay }); await L.go(p, '#cahier'); await mis(L, p, 'e=>!fxOpts(e,1)&&e.type==="num"'); await p.waitForTimeout(200);
    assert(await vu(p, '#penNote'), 'IA active : absent'); assert(!await vu(p, '#nbLab'));
    assert.strictEqual(await p.$eval('#penNote', e => e.textContent), 'Écris seulement ta réponse, pas ton nom.');
    await mis(L, p, 'e=>!!fxOpts(e,1)&&!e.ecoute'); await p.waitForTimeout(200); if (await L.run(p, "return document.body.classList.contains('qc-on')")) assert(!await vu(p, '#penNote'), 'visible sur un QCM');
    const q = await L.open(L.base('6e')); await L.go(q, '#cahier'); await mis(L, q, 'e=>!fxOpts(e,1)&&e.type==="num"'); assert(!await vu(q, '#penNote'), 'sans IA : visible'); assert(await vu(q, '#nbLab'));
    const c = await L.open(L.base('CP', ia), { relay }); await L.go(c, '#cahier'); assert(!await vu(c, '#penNote'), 'visible en CP'); } },
  { name: '« Pas ton nom » : le bouton Vérifier reste à l\'écran', fn: async L => {
    for (const size of [[320, 568], [375, 667], [390, 844], [820, 1180], [1180, 820]]) {
      const p = await L.open(L.base('6e', ia), { relay, size }); await L.go(p, '#cahier'); await mis(L, p, 'e=>!fxOpts(e,1)&&e.type==="num"&&e.q.length<90&&!/<svg/.test(e.q)'); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const b = document.querySelector('#checkBtn').getBoundingClientRect(), n = document.querySelector('nav.tabs').getBoundingClientRect(), d = document.querySelector('#pad').getBoundingClientRect(); return { b: b.bottom, nt: n.height && n.top < innerHeight && n.top > innerHeight / 2 ? n.top : innerHeight, h: d.height, w: document.documentElement.scrollWidth <= innerWidth }; });
      assert(r.h >= 100, size + ' cahier ' + r.h); assert(r.w, size + ' déborde'); if (size[1] >= 660) assert(r.b <= r.nt + 1, size + ' bouton caché ' + JSON.stringify(r)); } } },
];
