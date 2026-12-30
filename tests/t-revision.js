// Révision espacée : une notion ratée revient après 2, 7 puis 16 jours, sans prendre la place d'un contrôle ni d'un objectif.
const assert = require('assert');
let n = 0; const l = (d, ex, o = {}) => ({ id: 'r' + (++n), ts: n, d, t: '10:00', lv: '6e', ex, ok: true, tries: 1, h: 0, k: 'mission', ...o });
const KO = { ok: false, tries: 3, h: 2 }, SUBJ = ['Maths', 'Français', 'Anglais', 'Physique-chimie', 'IA pour les jeunes'];
const st = (L, log, o = {}) => L.base('6e', { subj: SUBJ, vPc: 1, log: log.slice().reverse(), ...o });
const T = (L, p) => L.run(p, 'return srTrack()');
const relay = db => b => { if (!b.action || !b.id) return { ok: true }; const c = db.get(b.id), now = new Date().toISOString();
  if (b.action === 'get') return c ? { status: 200, ...c } : { status: 404 };
  if (b.action === 'put') { if ((c ? c.ver : 0) !== +b.ver) return { status: 409 }; const v = (c ? c.ver : 0) + 1; db.set(b.id, { ver: v, blob: b.blob, updated: now }); return { status: 200, ver: v, updated: now }; }
  return { status: 200 }; };
module.exports = [
  { name: 'Échéances : 2 jours, puis 7, puis 16, puis la notion sort du suivi', fn: async L => {
    const F = 'Fractions', A = [l('2027-01-04', F, KO)], p = await L.open(st(L, A), { day: '2027-01-05' });
    assert.deepStrictEqual((await T(L, p))[F], { b: 1, due: '2027-01-06', miss: '2027-01-04', last: '2027-01-04', nk: '' }); assert.strictEqual(await L.run(p, 'return srDue().length'), 0);
    const at = async (add, day) => { const q = await L.open(st(L, A.concat(add)), { day }); const r = await T(L, q); await q.context().close(); return r[F]; };
    const g1 = l('2027-01-06', F), g2 = l('2027-01-13', F), g3 = l('2027-01-29', F);
    let r = await at([g1], '2027-01-07'); assert.strictEqual(r.b, 2); assert.strictEqual(r.due, '2027-01-13');
    r = await at([g1, g2], '2027-01-14'); assert.strictEqual(r.b, 3); assert.strictEqual(r.due, '2027-01-29');
    assert.strictEqual(await at([g1, g2, g3], '2027-01-30'), undefined);
    r = await at([g1, l('2027-01-08', F)], '2027-01-09'); assert.strictEqual(r.due, '2027-01-13', 'une réussite trop tôt ne compte pas');
    r = await at([g1, l('2027-01-13', F, { tries: 2 })], '2027-01-14'); assert.strictEqual(r.b, 1); assert.strictEqual(r.due, '2027-01-15');
    r = await at([g1, l('2027-01-13', F, { h: 1 })], '2027-01-14'); assert.strictEqual(r.b, 2); assert.strictEqual(r.due, '2027-01-20');
    r = await at([l('2027-01-06', F, { nc: 1 })], '2027-01-07'); assert.strictEqual(r.b, 1); assert.strictEqual(r.miss, '2027-01-06'); } },
  { name: 'Réussie du premier coup, défi, autre classe, plus de 60 jours : pas de suivi ; réussie le jour même : toujours suivie', fn: async L => {
    const p = await L.open(st(L, [l('2026-10-20', 'Angles', KO), l('2027-01-04', 'Fractions'), l('2027-01-04', 'Question piège', { ...KO, k: 'défi' }), l('2027-01-04', 'Division euclidienne', { ...KO, lv: 'CM2' }),
      l('2027-01-05', 'Proportionnalité', KO), l('2027-01-05', 'Proportionnalité', { k: 'vérif' })]));
    assert.deepStrictEqual(Object.keys(await T(L, p)), ['Proportionnalité']); } },
  { name: 'La notion à revoir est dans la mission, une seule fois, à la place de sa matière', fn: async L => {
    for (const [k, s] of [['Fractions', 'Maths'], ['Angles', 'Maths']]) { const p = await L.open(st(L, [l('2027-01-07', k, KO)]));
      const M = await L.run(p, 'return S.run.set.map(e=>[e.s,e.skill,e._rv||null])'); assert.strictEqual(M.filter(e => e[2]).length, 1); const e = M.find(x => x[2]); assert.deepStrictEqual(e, [s, k, '2027-01-07']);
      assert(M.some(x => x[0] === 'Français'), JSON.stringify(M));
      await L.go(p, '#aujourdhui'); assert(/À revoir aujourd.hui/.test(await p.textContent('#rvToday'))); assert(await p.isVisible('#rvToday'));
      await L.go(p, '#cahier'); const i = M.findIndex(x => x[2]); await L.run(p, `cur=${i};S.run.cur=${i};renderEx()`); assert(/Tu as cherché cette notion le 7\sjanvier/.test(await p.textContent('#rvNote'))); assert(await p.isVisible('#rvNote'));
      await L.run(p, `cur=${(i + 1) % 3};renderEx()`); assert(!await p.isVisible('#rvNote')); }
    const q = await L.open(st(L, [l('2027-01-10', 'Fractions', KO)])); assert.strictEqual(await L.run(q, 'return S.run.set.filter(e=>e._rv).length'), 0, 'trop tôt'); } },
  { name: 'Matière décochée par le parent : la notion ne revient pas', fn: async L => {
    const p = await L.open(st(L, [l('2027-01-07', 'Fractions', KO)], { subj: ['Français', 'Anglais'] })); assert.strictEqual(await L.run(p, 'return S.run.set.filter(e=>e._rv||e.s==="Maths").length'), 0);
    await L.parent(p); assert(/Aucune notion à revoir/.test(await p.textContent('#rvParent'))); } },
  { name: 'Objectif : les deux exercices annoncés restent, la révision prend la 3e case', fn: async L => {
    const p = await L.open(st(L, [l('2027-01-07', 'Angles', KO)], { goal: 'progresser en fractions et en division' })); const M = await L.run(p, 'return S.run.set.map(e=>[e.skill,!!e._rv])');
    assert.deepStrictEqual(M.slice(0, 2).map(e => e[0]).sort(), ['Division euclidienne', 'Fractions']); assert.deepStrictEqual(M[2], ['Angles', true]); } },
  { name: 'Contrôle proche : toute la mission lui reste ; à plus de 3 jours : la révision prend la 3e case', fn: async L => {
    for (const [d, rv] of [['2027-01-13', 0], ['2027-01-20', 1]]) { const p = await L.open(st(L, [l('2027-01-07', 'Angles', KO)], { ctl: { '6e': { s: 'Maths', ch: ['Fractions'], nk: [], d, from: '2027-01-09', fl: [], by: 'kid', lg: [] } } }));
      const M = await L.run(p, 'return S.run.set.map(e=>[e.skill,!!e._rv])'); assert.strictEqual(M.filter(e => e[1]).length, rv, d + JSON.stringify(M)); assert.strictEqual(M[0][0], 'Fractions'); if (rv) assert.deepStrictEqual(M[2], ['Angles', true]); } } },
  { name: '2e mission du jour : la notion revue dans la 1re ne revient pas', fn: async L => {
    const p = await L.open(st(L, [l('2027-01-07', 'Fractions', KO), l('2027-01-11', 'Fractions'), l('2027-01-11', 'Lire et comprendre'), l('2027-01-11', 'Be (présent)')]));
    assert.strictEqual(await L.run(p, 'return srDue().length'), 0); assert.strictEqual((await T(L, p)).Fractions.due, '2027-01-18'); } },
  { name: 'Anglais et physique-chimie : la révision ne prend pas la 3e case deux jours de suite à l\'autre matière', fn: async L => {
    const E = 'Be (présent)', p = await L.open(st(L, [l('2027-01-05', E, KO), l('2027-01-10', 'Have got')])); const M = await L.run(p, 'return S.run.set.map(e=>[e.s,!!e._rv])');
    if (M[2][0] !== 'Anglais') assert.strictEqual(M.filter(e => e[1]).length, 0, JSON.stringify(M)); else assert(M[2][1]);
    const q = await L.open(st(L, [l('2027-01-05', E, KO), l('2027-01-10', 'Fractions')])); assert.deepStrictEqual((await L.run(q, 'return S.run.set.map(e=>[e.skill,!!e._rv])'))[2], [E, true]); } },
  { name: 'Deux appareils avec le même journal composent la même mission', fn: async L => {
    const log = [l('2027-01-05', 'Fractions', KO), l('2027-01-07', 'Be (présent)', { tries: 2 }), l('2027-01-08', 'Angles', KO)], M = [];
    for (const o of [{}, { device: 'p-autre-appareil-0002' }, { device: 'p-autre-appareil-0003', _rev: 1 }]) { const lg = o._rev ? log.slice().map(x => ({ ...x })) : log; const p = await L.open(st(L, lg, o)); M.push(await L.run(p, 'return S.run.set.map(e=>[e.skill,e.q,e._rv||0])')); }
    assert.deepStrictEqual(M[0], M[1]); assert.deepStrictEqual(M[0], M[2]); assert.strictEqual(M[0].filter(e => e[2]).length, 1); } },
  { name: 'Parent : la carte liste les notions suivies avec leur date, sans rien inventer', fn: async L => {
    const p = await L.open(st(L, [l('2027-01-05', 'Fractions', KO), l('2027-01-10', 'Angles', KO)])); await L.parent(p); const t = (await p.textContent('#rvParent')).replace(/\s+/g, ' ');
    assert(/Fractions.*à une prochaine mission/.test(t), t); assert(/Angles.*à partir du 12 janvier/.test(t), t);
    const q = await L.open(L.base('6e')); await L.parent(q); assert(!await q.isVisible('#rvParent')); } },
  { name: 'Toutes les classes : chaque notion peut revenir, avec un exercice de la bonne notion', fn: async L => {
    for (const lv of ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1re']) { const p = await L.open(L.base(lv, { subj: SUBJ, vPc: 1, ...(lv === '1re' ? { spc: true } : {}) }));
      const r = await L.run(p, `const K=srSkills(),bad=[];let n=0;for(const k in K){if(!GEN.some(g=>fxPer(g)&&fx8Has(g,k)))continue;n++;const y=srGen({k,s:K[k],nk:''});if(!y||y.skill!==k)bad.push(k)}return[n,bad]`); await p.context().close();
      const dict = r[1].filter(k => !/dict[ée]e|orthographe|sons?|lettres|mots/i.test(k)); assert(r[0] > 10, lv); assert.deepStrictEqual(dict, [], lv + ' ' + r[1].join(' / ')); } } },
  { name: 'Indice : même étape, sept jours plus tard ; travaillée hors mission aujourd\'hui : pas le même jour ; après une réussite, le texte change', fn: async L => {
    const p = await L.open(st(L, [l('2027-01-02', 'Fractions', KO), l('2027-01-05', 'Fractions', { h: 1 })])); assert.deepStrictEqual(await L.run(p, `const t=srTrack().Fractions;return [t.b,t.due]`), [1, '2027-01-12']);
    const q = await L.open(st(L, [l('2027-01-07', 'Fractions', KO)])); assert.strictEqual(await L.run(q, 'return srDue().length'), 1); await L.run(q, `S.log.unshift({...S.log[0],d:today(),k:'libre',ok:true,tries:1})`); assert.strictEqual(await L.run(q, 'return srDue().length'), 0);
    const r = await L.open(st(L, [l('2027-01-01', 'Fractions', KO), l('2027-01-03', 'Fractions')])); await L.go(r, '#cahier'); const i = await L.run(r, 'return S.run.set.findIndex(e=>e._rv)'); assert(i >= 0); await L.run(r, `cur=${i};S.run.cur=${i};renderEx()`); assert(/réussi cette notion la dernière fois/.test(await r.textContent('#rvNote'))); } },
  { name: 'Beaucoup de notions en attente : deux par mission, matières gardées ; peu : une seule', fn: async L => {
    const N = await (async () => { const p = await L.open(st(L, [])); return L.run(p, `const K=srSkills();return Object.keys(K).filter(k=>srGen({k,nk:''})).map(k=>[k,K[k]])`); })(), de = s => N.filter(x => x[1] === s).slice(0, 4).map(x => x[0]);
    const R = [...de('Maths'), ...de('Français'), ...de('Anglais')]; assert(R.length > 8); const p = await L.open(st(L, R.map(k => l('2027-01-07', k, KO)))); const M = await L.run(p, 'return S.run.set.map(e=>[e.s,!!e._rv])'); assert.strictEqual(M.filter(e => e[1]).length, 2); assert(M.some(e => e[0] === 'Maths') && M.some(e => e[0] === 'Français'));
    const q = await L.open(st(L, R.slice(0, 3).map(k => l('2027-01-07', k, KO)))); assert.strictEqual(await L.run(q, 'return S.run.set.filter(e=>e._rv).length'), 1); } },
  { name: 'Objectif : une matière absente des quatre derniers jours de mission garde la 3e case', fn: async L => {
    const lg = []; for (const d of ['2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08']) lg.push(l(d, 'Fractions'), l(d, 'Angles', KO)); const p = await L.open(st(L, lg, { goal: 'progresser en fractions et en division' })); const r = await L.run(p, `const M=[{s:'Maths',skill:'Fractions',q:'a'},{s:'Maths',skill:'Division',q:'b'},{s:'Anglais',skill:'Be (présent)',q:'c'}];return srMis(M).map(e=>e.s)`); assert.strictEqual(r[2], 'Anglais');
    const r2 = await L.run(p, `S.log[0]={...S.log[0],ex:'Be (présent)'};const M=[{s:'Maths',skill:'Fractions',q:'a'},{s:'Maths',skill:'Division',q:'b'},{s:'Anglais',skill:'Be (présent)',q:'c'}];return srMis(M).map(e=>e.s)`); assert.strictEqual(r2[2], 'Maths'); } },
];
