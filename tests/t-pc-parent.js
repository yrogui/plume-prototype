// Physique-chimie : arrivée chez les familles déjà installées, spécialité en 1re, objectifs, synchro.
const assert = require('assert');
const PC = 'Physique-chimie', LOG = [{ id: 'l1', ts: 1, d: '2027-01-08', t: '10:00', lv: '4e', ex: 'Puissances', ok: true, tries: 1, h: 0, k: 'mission' }];
const relay = db => b => { if (!b.action || !b.id) return { ok: true }; const now = new Date().toISOString(), c = db.get(b.id);
  if (b.action === 'get') return c ? { status: 200, ...c } : { status: 404 };
  if (b.action === 'put') { if ((c ? c.ver : 0) !== +b.ver) return { status: 409 }; const v = (c ? c.ver : 0) + 1; db.set(b.id, { ver: v, blob: b.blob, updated: now }); return { status: 200, ver: v, updated: now }; }
  return { status: 200 }; };
const BUTS = [['4e', 'réussir le contrôle sur la loi d\'Ohm', ['Résistance et loi d\'Ohm']], ['4e', 'physique-chimie', [PC]], ['3e', 'progresser en physique', [PC]], ['6e', 'les circuits électriques', ['Circuits électriques']], ['5e', 'les changements d\'état', ['Changements d\'état']],
  ['5e', 'l\'électricité', null], ['2nde', 'la réfraction', ['Lumière, spectres et réfraction']], ['3e', 'maths et physique', ['Maths', PC]], ['4e', 'physique : la masse volumique', ['Masse volumique']], ['1re', 'l\'oxydoréduction', ['Oxydoréduction']]];
const SANS = [['5e', 'progresser en éducation physique'], ['6e', 'faire un portrait physique'], ['4e', 'les puissances'], ['3e', 'les fonctions affines'], ['5e', 'la conjugaison'], ['6e', 'les fractions'], ['3e', 'brevet'], ['2nde', 'les vecteurs'], ['4e', 'les volumes'], ['6e', 'lire des textes sur la nature'], ['1re', 'la dérivation'], ['5e', 'le vocabulaire des sentiments'], ['4e', 'anglais : le prétérit'], ['6e', 'les divisions'], ['2nde', 'poésie du Moyen Âge'], ['3e', 'la pression avant le brevet'], ['3e', "l'expression orale"], ['3e', 'les expressions littérales'], ['3e', 'la négation'], ['3e', 'améliorer sa concentration'], ['6e', 'raconter un voyage dans le système solaire'], ['5e', 'le champ lexical de la lumière'], ['6e', 'décrire un paysage avec la lumière'], ['5e', 'les mélanges de temps du passé'], ['6e', 'le mélange des temps'], ['6e', 'un mélange de tout le programme'], ['6e', 'le poids des mots']];
module.exports = [
  { name: 'Famille déjà installée avec les trois matières : physique-chimie ajoutée une fois, annoncée une fois', fn: async L => {
    const p = await L.open(L.base('4e', { log: LOG })); let s = await L.state(p); assert.deepStrictEqual(s.subj, ['Maths', 'Français', 'Anglais', PC]); assert.strictEqual(s.vPc, 1);
    await L.go(p, '#aujourdhui'); assert(await p.$eval('#pcNew', e => /Nouveau dans ta classe\s*: la physique-chimie/.test(e.textContent))); await p.click('#pcNew button'); assert.strictEqual(await p.$('#pcNew'), null);
    await L.run(p, `S.subj=S.subj.filter(x=>x!=='${PC}');save()`); await p.reload(); await p.waitForTimeout(300); s = await L.state(p); assert(!s.subj.includes(PC), 'recochée après un refus'); assert.strictEqual(await p.$('#pcNew'), null); } },
  { name: 'Famille qui avait choisi moins de matières : choix respecté', fn: async L => {
    const p = await L.open(L.base('5e', { subj: ['Maths'], mFr: 1, log: LOG })); assert.deepStrictEqual((await L.state(p)).subj, ['Maths']); await L.go(p, '#aujourdhui'); assert(await p.$eval('#pcNew', e => /un parent peut la cocher/.test(e.textContent)));
    await L.parent(p); assert.deepStrictEqual(await p.$$eval('#subjChecks input', e => e.map(x => [x.value, x.checked, x.disabled])), [['Maths', true, false], ['Français', false, false], ['Anglais', false, false], [PC, false, false], ['IA pour les jeunes', false, true]]); } },
  { name: 'École : la matière est grisée « à partir de la 6e », rien ne change pour l\'enfant', fn: async L => {
    const p = await L.open(L.base('CM2', { log: LOG })); await L.go(p, '#aujourdhui'); assert.strictEqual(await p.$('#pcNew'), null); await L.go(p, '#cours'); assert(!await p.$eval('#subjects', e => /Physique/.test(e.textContent)));
    await L.parent(p); assert(await p.$eval('#subjChecks', e => /Physique-chimie\s*\(à partir de la 6e\)/.test(e.textContent))); } },
  { name: '1re : la question est posée une fois, « Oui » ajoute la matière, « Non » ne change rien', fn: async L => {
    for (const v of ['1', '0']) { const p = await L.open(L.base('1re', { log: LOG })); await L.go(p, '#aujourdhui'); assert(await p.$eval('#pcNew', e => /Suis-tu la spécialité physique-chimie/.test(e.textContent)));
      assert.strictEqual(await L.run(p, `return!!SUBJECTS['${PC}']`), false); await p.click(`#pcNew [data-v="${v}"]`); assert.strictEqual(await p.$('#pcNew'), null); assert.strictEqual(await L.run(p, `return!!SUBJECTS['${PC}']`), v === '1');
      await p.reload(); await p.waitForTimeout(300); await L.go(p, '#aujourdhui'); assert.strictEqual(await p.$('#pcNew'), null); assert.strictEqual(await L.run(p, `return!!SUBJECTS['${PC}']`), v === '1'); }
    const t = await L.open(L.base('1re', { log: LOG, voie: 'T' })); await L.go(t, '#aujourdhui'); assert.strictEqual(await t.$('#pcNew'), null); } },
  { name: '1re, accueil et espace Parent : la case de la spécialité est enregistrée', fn: async L => {
    const p = await L.open(null); await p.fill('#welName', 'Léa'); await p.click('input[name=welLv][value="1re"]'); await p.click('input[name=welVo][value=T]'); assert(!await p.isVisible('#welSpc')); await p.click('input[name=welVo][value=GI]'); await p.check('#welSpc'); await p.click('#welForm button[type=submit]'); await p.waitForTimeout(300);
    assert.deepStrictEqual(await L.run(p, `return[S.spc,maSg(),!!SUBJECTS['${PC}'],frLvName()]`), [true, 'GIP', true, '1re (voie générale, spécialité physique-chimie, sans la spécialité maths)']);
    const q = await L.open(L.base('1re', { rwSet: true, rewards: [['F'], ['A'], ['S']] })); await L.parent(q); assert(await q.$eval('#subjChecks', e => /avec la spécialité physique-chimie/.test(e.textContent)));
    await q.check('#spc'); assert(await q.$eval('#subjChecks', e => !/avec la spécialité/.test(e.textContent))); assert(await q.$eval('#goalChList', e => /Chapitres de physique-chimie/.test(e.textContent))); assert.strictEqual((await L.state(q)).spc, undefined);
    await L.go(q, '#aujourdhui'); await L.parent(q); assert(await q.isChecked('#spc'), 'saisie en attente perdue'); await q.click('#goalSaveRow button'); await q.waitForTimeout(300); assert.strictEqual((await L.state(q)).spc, true); assert.strictEqual(await L.run(q, `return!!SUBJECTS['${PC}']`), true);
    await q.selectOption('#voie', 'T'); assert(!await q.isVisible('#spc')); assert(await q.$eval('#subjChecks', e => /pas en voie technologique/.test(e.textContent))); } },
  { name: 'Objectifs : la physique-chimie est comprise', fn: async L => {
    const p = await L.open(L.base('4e', { spc: true })), bad = []; for (const [lv, t, w] of BUTS) { const r = await L.run(p, `S.voie='G';S.mspe=true;S.spc=true;return goalDetect(${JSON.stringify(t)},'${lv}')`); if (w ? JSON.stringify(r) !== JSON.stringify(w) : !r.length || r.some(c => /Maths|Fran/.test(c))) bad.push([lv, t, r]); } assert.deepStrictEqual(bad, []); } },
  { name: 'Objectifs des autres matières : rien ne change', fn: async L => {
    const p = await L.open(L.base('4e', { spc: true })), bad = []; for (const [lv, t] of SANS) { const r = await L.run(p, `S.voie='G';S.mspe=true;S.spc=true;const a=goalDetect(${JSON.stringify(t)},'${lv}');pcGoal.on=1;const b=goalDetect(${JSON.stringify(t)},'${lv}');pcGoal.on=0;return[a,b]`); if (JSON.stringify(r[0]) !== JSON.stringify(r[1])) bad.push([lv, t, ...r]); } assert.deepStrictEqual(bad, []); } },
  { name: 'Objectifs : messages justes selon la classe', fn: async L => {
    const p = await L.open(L.base('4e')), N = (lv, t) => L.run(p, `return fx4Notes(${JSON.stringify(t)},'${lv}').join(' ')`);
    assert(!/ne propose pas/.test(await N('4e', 'progresser en physique'))); assert(/physique-chimie, pas encore la SVT/.test(await N('5e', 'progresser en sciences'))); assert(/ne propose pas encore/.test(await N('4e', 'la SVT'))); assert(/ne propose pas encore/.test(await N('CM2', 'la physique'))); assert(/suivent la spécialité/.test(await N('1re', 'progresser en physique'))); } },
  { name: 'Objectif de physique-chimie : 2 exercices sur 3 et fiche du jour', fn: async L => {
    const p = await L.open(L.base('3e', { goal: 'les atomes et les ions' })); const r = await L.run(p, `const x=newSet();return[x.filter(e=>e.skill==='Atomes et ions').length,frMain()]`); assert.deepStrictEqual(r, [2, PC]); await L.go(p, '#aujourdhui'); assert(await p.$eval('#v-aujourdhui', e => /atomes et ions/i.test(e.textContent))); } },
  { name: 'Synchro : la spécialité et la matière décochée arrivent sur l\'autre appareil', fn: async L => {
    const fn = relay(new Map()), o = { rewards: [['F'], ['A'], ['S']], rwSet: true, mSecours: 'K7MQ2XPA', mSecoursVu: true };
    const a = await L.open(L.base('1re', { ...o, spc: true }), { relay: fn }); await L.parent(a); await a.click('#syncCreate'); await a.waitForTimeout(2500); const code = await L.run(a, 'return SY.code||""');
    const c = await L.open(L.base('1re', o), { relay: fn }); await L.parent(c); await c.fill('#syncCode', code); await c.click('#syncJoinGo'); await c.waitForSelector('#syncJoinYes'); await c.click('#syncJoinYes'); await c.waitForTimeout(2500);
    assert.deepStrictEqual(await L.run(c, `return[S.spc,!!SUBJECTS['${PC}'],S.vPc]`), [true, true, 1]);
    await c.uncheck(`#subjChecks input[value="${PC}"]`); await c.click('#goalSaveRow button'); await c.waitForTimeout(300); await L.run(c, "sync('manual')"); await c.waitForTimeout(2000); await a.clock.runFor(120000); await L.run(a, "sync('manual')"); await a.waitForTimeout(2000);
    assert.strictEqual(await L.run(a, `return S.subj.includes('${PC}')`), false); } },
  { name: 'Fusion : la physique-chimie décochée hors réseau reste décochée', fn: async L => {
    const p = await L.open(L.base('4e')); const T = ['Maths', 'Français', 'Anglais'], A = [...T, 'Physique-chimie'];
    const m = (l, r) => L.run(p, `return syMerge({subj:${JSON.stringify(T)}},{subj:${JSON.stringify(l)},vPc:1},{subj:${JSON.stringify(r)},vPc:1},{subj:[9e12,'a']},{subj:[1,'b']}).subj`);
    const f = await L.run(p, `return String(syMtCmp)`); const r1 = await m(A, T), r2 = await m(T, A);
    assert.deepStrictEqual(r1, T, 'décochée dans la famille : ' + f); assert.deepStrictEqual(r2, T, 'décochée ici, hors réseau'); assert.deepStrictEqual(await m(A, A), A); } },
];
