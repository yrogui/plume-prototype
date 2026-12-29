// Physique-chimie, 6e à 1re : présence par classe, missions, correction, objectifs, défi, contrôle.
const assert = require('assert');
const PC = 'Physique-chimie', LVS = ['6e', '5e', '4e', '3e', '2nde'], TS = ['Maths', 'Français', 'Anglais', PC], b = (L, lv, o = {}) => L.base(lv, { subj: TS, vPc: 1, ...o });
const REP = `const rep=e=>e.forme==='sci'?String(e.show):e.kind==='qcm'?String(e.ans):e.unit&&!/[a-z€%°µΩ]\\s*$/i.test(String(e.ans))?String(e.ans)+' '+e.unit:Array.isArray(e.ans)?e.ans.map(x=>Array.isArray(x)?x[0]:x).join(' ; '):String(e.ans);`;
module.exports = [
  { name: 'Matière présente de la 6e à la 2nde, en 1re avec la spécialité seulement, jamais avant la 6e', fn: async L => {
    const n = { '6e': [9, 29], '5e': [16, 48], '4e': [14, 37], '3e': [16, 48], '2nde': [16, 61], '1re': [16, 55] };
    const p = await L.open(b(L, '6e')), J = `const F=SUBJECTS['${PC}'];return F?[F.chapters.length,ficheList('${PC}').length,F.chapters.every(c=>GENSK.has(c)),Object.keys(SUBJECTS).join()]:null`;
    for (const lv of LVS) { const r = await L.run(p, `switchLevel('${lv}');${J}`); assert.deepStrictEqual(r.slice(0, 3), [...n[lv], true], lv); assert(r[3].includes('Anglais,' + PC), lv + ' ' + r[3]); }
    for (const lv of ['CP', 'CE1', 'CE2', 'CM1', 'CM2']) assert.strictEqual(await L.run(p, `switchLevel('${lv}');${J}`), null, lv);
    for (const [o, ok] of [[{ voie: 'G', mspe: true }, 0], [{ voie: 'G', mspe: true, spc: false }, 0], [{ voie: 'G', mspe: true, spc: true }, 1], [{ voie: 'G', mspe: false, spc: true }, 1], [{ voie: 'T', spc: true }, 0], [{ voie: 'T', std2a: true, spc: true }, 0]]) {
      const q = await L.open(b(L, '1re', o)), r = await L.run(q, J); if (ok) assert.deepStrictEqual(r.slice(0, 3), [...n['1re'], true], JSON.stringify(o)); else assert.strictEqual(r, null, JSON.stringify(o)); await q.context().close(); } } },
  { name: 'Aucun nom de chapitre partagé avec une autre matière', fn: async L => {
    const p = await L.open(b(L, '1re', { spc: true })), J = `const o={};for(const k in SUBJECTS)for(const c of SUBJECTS[k].chapters)(o[c]=o[c]||[]).push(k);return Object.entries(o).filter(x=>x[1].length>1)`;
    assert.deepStrictEqual(await L.run(p, J), []); for (const lv of LVS) assert.deepStrictEqual(await L.run(p, `switchLevel('${lv}');${J}`), [], lv); } },
  { name: 'Missions : 1 exercice de physique-chimie environ une mission sur deux, maths et français gardés', fn: async L => {
    for (const lv of [...LVS, '1re']) { const p = await L.open(b(L, lv, { spc: true }));
      const r = await L.run(p, `const o={};let m=0;S.log=[];const t0=Date.now;for(let i=0;i<40;i++){Date.now=()=>t0()+i*864e5;const x=newSet();if(x.length!==3)throw new Error('mission de '+x.length);x.forEach(e=>{o[e.s]=(o[e.s]||0)+1});if(x.some(e=>e.s==='${PC}'))m++;x.forEach(e=>S.log.unshift({id:'m'+i+e.skill,ts:Date.now(),d:'2026-'+(10+Math.floor(i/28))+'-'+(i%28+1),t:'10:00',lv:'${lv}',ex:e.skill,ok:true,tries:1,h:0}))}Date.now=t0;return[m,o]`);
      assert(r[0] >= 12 && r[0] <= 26, lv + ' ' + JSON.stringify(r)); assert(r[1].Maths >= 36 && r[1]['Français'] >= 36 && r[1].Anglais >= 8, lv + ' ' + JSON.stringify(r)); await p.context().close(); } } },
  { name: 'Matière décochée : aucun exercice, aucun défi de physique-chimie ; seule cochée : elle remplit la mission', fn: async L => {
    const p = await L.open(b(L, '4e', { subj: ['Maths', 'Français', 'Anglais'] }));
    assert.strictEqual(await L.run(p, `for(let i=0;i<60;i++)if(newSet().some(e=>e.s==='${PC}'))return'mission';return BONUS.map((_,i)=>i).filter(bonusOk).some(i=>BQ[i][0]==='pc')`), false);
    const q = await L.open(b(L, '6e', { subj: [PC] })); assert.deepStrictEqual(await L.run(q, `const x=newSet().map(e=>e.s);return[frMain(),...x,ficheList('${PC}').includes(ficheOfDay(frMain()))]`), [PC, PC, PC, PC, true]);
    } },
  ...[...LVS, '1re'].map(lv => ({ name: 'Correction dans la page, ' + lv + ' : réponse attendue acceptée, erreurs prévues refusées, énoncés affichés', fn: async L => {
    const p = await L.open(b(L, lv, { spc: true })); await L.go(p, '#cahier');
    const r = await L.run(p, `${REP}const bad=[];let n=0;for(const g of GEN)if(g.ma==='${PC}')for(let i=0;i<4;i++){const e=g();n++;const a=rep(e);if(!verify(e,a))bad.push(['juste refusé',e.nk,e.q,a]);for(const f of e.faux||[]){const t=String(Array.isArray(f)?f[0]:f);if(verify(e,t))bad.push(['faux accepté',e.nk,e.q,t])}
      if(!i){set=[e];cur=0;renderEx();const q=$('exQ').textContent;if(!q||/undefined|NaN|\\[object/.test(q+$('exHelp').textContent))bad.push(['affichage',e.nk,q]);if(!exFiche(e))bad.push(['sans fiche',e.nk]);if($('exQ').scrollWidth>innerWidth)bad.push(['déborde',e.nk])}}return[n,bad.slice(0,8)]`);
    assert(r[0] > 250, 'générateurs : ' + r[0]); assert.deepStrictEqual(r[1], []); } })),
  { name: 'Défi du jour : une question de physique-chimie est corrigée par son juge et ouvre sa fiche', fn: async L => {
    const p = await L.open(b(L, '4e')); const r = await L.run(p, `${REP}const I=BONUS.map((_,i)=>i).filter(i=>BQ[i][0]==='pc');const bad=[];I.forEach(i=>{const e=BONUS[i]();if(e.s!=='Défi'||!e.pc||!verify(e,rep(e))||(exFiche(e)||{}).k!=='${PC}')bad.push([e.nk,e.q,rep(e)])});return[I.length,bad]`);
    assert(r[0] >= 20); assert.deepStrictEqual(r[1], []);
    const six = await L.open(b(L, '6e')); const s = await L.run(six, `return[BONUS.length===BQ.length,BQ.filter(x=>x[0]==='pc').length,BONUS.slice(0,3).every(f=>!f().pc)]`); assert(s[0] && s[1] >= 20 && s[2], JSON.stringify(s)); } },
  { name: 'Saisie réelle : unité oubliée rappelée, unité écrite acceptée, formule avec aperçu et touches', fn: async L => {
    const p = await L.open(b(L, '4e')); await L.go(p, '#cahier'); const jouer = f => L.run(p, `const t=${f};const g=GEN.filter(g=>g.ma==='${PC}');let e;for(let i=0;i<6000&&!e;i++){const x=PICK(g)();if(t(x))e=x}bonusMode=false;practice=false;set=[e,e,e];S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx();return[e.ans,e.unit||'']`);
    const a = await jouer("e=>e.unit==='V'&&/^[\\d,]+$/.test(e.ans)"); await p.fill('#typed', a[0]); await p.click('#typedBtn'); assert(await p.$eval('#fb', e => /unité/i.test(e.textContent)), a.join(' ') + ' : ' + await p.$eval('#fb', e => e.textContent) + ' ' + await L.run(p, 'return JSON.stringify([tries,done,set[0].q,S.log[0]])')); for (const [u, w] of [['Ω', 'Ω'], ['kg/m³', 'kg/m3'], ['cm³', 'cm³']]) { const z = await jouer(`e=>e.unit==='${u}'&&/^[\\d,]+$/.test(e.ans)`); await p.fill('#typed', z[0] + ' ' + w); await p.click('#typedBtn'); assert(await L.run(p, 'return done'), w); assert(!/écris aussi l.unité/.test(await p.$eval('#fb', e => e.textContent)), 'rappel à tort : ' + w); }
    const c = await jouer("e=>e.kind==='chim'&&e.ans==='CO2'"); await p.fill('#typed', ''); await p.type('#typed', 'CO2'); assert.strictEqual(await p.$eval('#mxPv', e => e.hidden ? '' : e.innerHTML.replace(/^.*<\/span> /, '')), 'CO<sub>2</sub>');
    assert(await p.$eval('#mxKeys', e => !e.hidden && /→/.test(e.textContent))); await p.click('#typedBtn'); assert(await L.run(p, 'return done'), 'CO2 refusé'); } },
  { name: 'Contrôle de physique-chimie : la veille, les 3 exercices et la fiche portent dessus', fn: async L => {
    const p = await L.open(b(L, '5e')); await L.run(p, `S.ctl['5e']={s:'${PC}',ch:['Circuits électriques'],nk:[],d:plusDays(1),from:today()};save();ctlRefreshRun()`);
    const r = await L.run(p, `return[set.map(e=>e.skill),ctlSN('${PC}'),ficheList('${PC}').indexOf(ficheOfDay('${PC}'))>=0]`); assert.deepStrictEqual(r, [Array(3).fill('Circuits électriques'), 'de physique-chimie', true]);
    await L.go(p, '#aujourdhui'); assert(await p.$eval('#v-aujourdhui', e => /physique-chimie/i.test(e.textContent))); } },
  { name: 'Moi : carte et compteur de physique-chimie', fn: async L => {
    const p = await L.open(b(L, '3e')); await L.go(p, '#moi'); await L.run(p, `S.agg['Atomes et ions']={f:9,a:0,k:0,n:9};S.log=[0,1,2,3,4,5,6,7,8].map(i=>({id:'l'+i,ts:i+1,d:plusDays(-1-i%3),t:'10:00',lv:'3e',ex:'Atomes et ions',ok:true,tries:1,h:0,k:'mission'}));recomputeMastered();pcCarte();renderMoi()`); await p.waitForTimeout(300);
    assert.strictEqual(await p.$$eval('#skillsPc .skill', e => e.length), 16); assert.strictEqual(await p.$$eval('#skillsPc .skill.m', e => e.length), 1); assert(await p.$eval('#v-moi', e => /1 \/ 15\s*notions de physique-chimie/.test(e.textContent.replace(/[\u00a0\s]+/g, ' '))), await p.$eval('#v-moi', e => e.textContent.slice(0, 600)));
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); } },
  { name: 'Mission un jour sur deux : anglais et physique-chimie alternent, l\'IA revient en 6e', fn: async L => {
    for (const [lv, min] of [['4e', [6, 6, 0]], ['6e', [4, 4, 2]]]) for (const pas of [1, 2]) {
      const p = await L.open(L.base(lv, { vPc: 1, mFr: 1, subj: ['Maths', 'Français', 'Anglais', 'Physique-chimie', 'IA pour les jeunes'] }));
      const r = await L.run(p, `const t0=Date.now,N={};S.log=[];try{for(let i=0;i<14;i++){Date.now=()=>t0()+i*${pas}*864e5;for(const e of newSet()){N[e.s]=(N[e.s]||0)+1;S.log.unshift({id:'x'+i+e.skill,ts:Date.now(),d:'2026-12-'+(10+i),t:'10:00',lv:'${lv}',ex:e.skill,ok:true,tries:1,h:0})}}}finally{Date.now=t0}return N`);
      const n = ['Anglais', 'Physique-chimie', 'IA pour les jeunes'].map(k => r[k] || 0); assert(n.every((x, i) => x >= min[i]), lv + ' tous les ' + pas + ' jours : ' + JSON.stringify(r)); assert(r['Maths'] >= 14 && r['Français'] >= 14, JSON.stringify(r)); } } },
  { name: 'Objectif : matière décochée non promise, écriture en français gardée', fn: async L => {
    const p = await L.open(L.base('5e', { vPc: 1, mFr: 1, subj: ['Maths', 'Français'] }));
    assert.deepStrictEqual(await L.run(p, `return goalDetect('la lumière')`), []); assert(/physique-chimie est décochée/.test(await L.run(p, `return fx4NoteTxt('la lumière')`)));
    assert(!/décochée/.test(await L.run(p, `return fx4NoteTxt('les fractions')`)));
    const q = await L.open(L.base('5e', { vPc: 1, mFr: 1, subj: ['Maths', 'Français', 'Anglais', 'Physique-chimie'] }));
    for (const t of ['écrire un texte sur l\'énergie', 'comprendre un texte sur le système solaire', 'rédiger un récit sur l\'électricité']) {
      const r = await L.run(q, `const t=${JSON.stringify(t)};return{r:goalDetect(t),fr:SUBJECTS['Français'].chapters}`); assert(r.r.length && r.r.every(c => c === 'Français' || r.fr.includes(c)), t + ' : ' + r.r); }
    assert((await L.run(q, `return goalDetect('la lumière')`)).length); } },
  { name: 'Arrondi correct accepté en 3e et 2nde, date « 1er » acceptée en 6e', fn: async L => {
    const p = await L.open(L.base('3e')); const v = (a, u, nk, t, q) => L.run(p, `return verify(${JSON.stringify({ s: 'Physique-chimie', type: 'mx', kind: 'expr', q: q || 'Calcule.', help: 'Un nombre.', ans: a, unit: u || undefined, nk })},${JSON.stringify(t)})`);
    for (const [t, ok] of [['137 N', true], ['137,2 N', true], ['138 N', false], ['140 N', false]]) assert.strictEqual(!!await v('137,2', 'N', 'pc3-pmg', t), ok, t);
    for (const [t, m] of [['15 N', true], ['17 N', false]]) { const j = await L.run(p, `return mxJudge({s:'Physique-chimie',type:'mx',kind:'expr',q:'Calcule.',help:'Un nombre.',ans:'14,7',unit:'N',nk:'pc3-pmg'},'${t}')`); assert.deepStrictEqual([j.ok, /trop arrondie/.test(j.msg || '')], [false, m], t); }
    for (const [t, ok] of [['1er', true], ['1 er', true], ['le 1er janvier', true], ['1er avril', false]]) assert.strictEqual(!!await v('1', '', 'pc6-lune', t, 'Quel jour de janvier cela tombe-t-il ?'), ok, t); } },
  { name: 'Réponse fausse réaffichée avec son unité ou sa formule ; phrase jamais gardée', fn: async L => {
    const p = await L.open(b(L, '3e')); const X = { expr: { ans: '5', vars: [] }, form: { kind: 'expr', ans: 'U/R', vars: ['U', 'R'] }, chim: { ans: '2 H2 + O2 -> 2 H2O', q: 'MnO4, SO4, CO2' }, tuple: { ans: ['1', '2'] }, set: { ans: ['1'] } };
    const K = (k, t, s) => L.run(p, `return cfKeep(Object.assign({s:'${s || PC}',kind:'${k}',q:'',show:''},${JSON.stringify(X[k])}),${JSON.stringify(t)})`);
    for (const [k, t] of [['expr', '131 N'], ['expr', '300 000 000 m/s'], ['expr', '2,7 g/cm³'], ['expr', '3 × 10^8 m/s'], ['expr', '6,67×10^(-11) N'], ['expr', '4 m·s⁻¹'], ['form', 'R/U'], ['chim', 'H⁺'], ['chim', 'SO4^2-'], ['chim', '2 H2 + O2 -> 2 H2O'], ['chim', '2 MnO₄⁻ + 5 H₂O₂ + 6 H⁺ → 2 Mn²⁺ + 5 O₂ + 8 H₂O'], ['tuple', '4 ; 2 ; 1 ; 3'], ['set', '1 et 3']]) assert.strictEqual(await K(k, t), t, k);
    for (const k of ['expr', 'form', 'chim', 'tuple', 'set']) for (const t of ['papa me tape 3 fois', '2 garçons me frappent', 'je suis seul', 'OSCOUR 3 fois', '06 12 34 56 78 stp', 'C 0612345678', 'Al 06 12 34 56 78', 'PIN 1379', '3 mal', 'CON 1']) assert.strictEqual(await K(k, t), '(réponse non conservée)', k + ' ' + t);
    for (const [k, t] of [['tuple', '06 ; 12 ; 34 ; 56 ; 78'], ['set', '12 ; 05 ; 2014'], ['set', '4970 ; 1234 ; 5678 ; 9012'], ['expr', 'C 1379'], ['expr', '12 A 75011']]) assert.strictEqual(await K(k, t), '(réponse non conservée)', k + ' ' + t);
    for (const t of ['131 N', 'CO2', 'PIN 1379']) assert.strictEqual(await K('expr', t, 'Maths'), '(réponse non conservée)', 'maths : ' + t);
    await L.go(p, '#cahier'); await L.run(p, `const g=GEN.filter(g=>g.ma==='${PC}');let e;for(let i=0;i<9000&&!e;i++){const x=PICK(g)();if(x.unit==='N'&&/^\\d+$/.test(x.ans))e=x}bonusMode=false;practice=false;set=[e,e,e];S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx()`);
    await p.fill('#typed', '99999 N'); await p.click('#typedBtn'); assert(/99.?999 N/.test(await p.$eval('#fb', e => e.textContent)), await p.$eval('#fb', e => e.textContent)); } },
];
