// B3 : une série ratée laisse un bilan sur l'accueil et propose 3 nouveaux exercices.
const assert = require('assert');
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'").replace(/\s+/g, ' ').trim();
const H = `const g=e=>{const o=fxOpts(e,1);if(o){for(let i=1;i<=o.opts.length;i++)if(verify(e,String(i)))return String(i);return null}for(const c of [e.show,String(e.ans),...(e.cands||[])])if(c!=null&&verify(e,String(c)))return String(c);return null};
  const cpg=e=>{if(!Array.isArray(e.choix))return null;for(let i=0;i<e.choix.length;i++){const r=e.type==='num'?String(i+1):(e.cands||[])[i];if(r!=null&&verify(e,r))return i}return null};
  const win=e=>cpg(e)!=null&&S.level==='CP'?cpChoose(cpg(e)):judge(e,g(e),true);const cpb=e=>{for(let i=0;i<e.choix.length;i++){const r=e.type==='num'?String(i+1):(e.cands||[])[i];if(r!=null&&!verify(e,r))return i}return null};
  const lose=e=>{for(let k=0;k<3&&!done;k++){if(S.level==='CP'&&Array.isArray(e.choix))cpChoose(cpb(e));else{const n=tries;for(const x of [e.type==='num'&&!isNaN(+e.ans)?String(+e.ans+1):'zzz',...(e.faux||[]),...(e.opts||[]).map((_,i)=>String(i+1))]){if(tries>n||done)break;if(!verify(e,x))judge(e,x,true)}}}};
  const pick=()=>{for(let k=0;k<300;k++){const x=newSet();if(x.every(e=>cpg(e)!=null||g(e)))return x}throw new Error('pas de mission')};
  const start=()=>{set=pick();S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx()};S.doneToday={};bonusMode=false;practice=false;start();
  const play=w=>{for(let i=0;i<3;i++){cur=i;S.run.cur=i;renderEx();w[i]?win(set[i]):lose(set[i])}};`;
const acc = async p => { await L_.go(p, '#aujourdhui'); return { line: await p.evaluate(() => { const e = document.getElementById('effLine'); return e.hidden ? null : e.textContent; }), cta: norm(await p.textContent('#cta')), href: await p.getAttribute('#cta', 'href') }; };
let L_;
module.exports = [
  { name: 'Série ratée, bouton « 3 nouveaux exercices » : bilan sur l\'accueil, rechargement compris', fn: async L => { L_ = L;
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    await L.run(p, H + `play([0,0,0]);return S.run.ok`); await p.click('#nextBtn');
    let a = await acc(p);
    assert.strictEqual(norm(a.line || ''), "Dans ta dernière série, aucune réponse sur 3 n'a compté. Il en faut 2 pour valider ta mission.");
    assert.deepStrictEqual([a.cta, a.href], ['Faire 3 nouveaux exercices', '#cahier']);
    await p.reload(); await p.waitForTimeout(250); a = await acc(p); assert.ok(a.line, 'bilan perdu au rechargement'); assert.strictEqual(a.cta, 'Faire 3 nouveaux exercices');
    await p.click('#cta'); await p.waitForTimeout(250);
    assert.strictEqual(new URL(p.url()).hash, '#cahier'); assert.ok(/Exercice 1 sur 3/.test(await p.textContent('#exCount')), await p.textContent('#exCount'));
    const s = await L.state(p); assert.deepStrictEqual([s.mEffort.d, s.mEffort.n, s.mEffort.ok], ['2027-01-11', 3, 0]);
    assert.strictEqual(await L.run(p, `return 'mEffort' in syOut()`), false, 'mEffort part dans la synchro');
    // le lendemain : plus de bilan
    const q = await L.open(s, { day: '2027-01-12' }); a = await acc(q); assert.strictEqual(a.line, null); assert.ok(/Commencer ma mission/.test(a.cta), a.cta); } },
  { name: 'Série ratée, retour par l\'onglet : pas de « exercice 3 sur 3 », nouvelle série', fn: async L => { L_ = L;
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    await L.run(p, H + `play([1,0,0]);window.__old=set;return 1`);
    const a = await acc(p);
    assert.strictEqual(norm(a.line || ''), 'Dans ta dernière série, 1 réponse sur 3 a compté. Il en faut 2 pour valider ta mission.');
    assert.strictEqual(a.cta, 'Faire 3 nouveaux exercices'); assert.ok(!/3 sur 3/.test(a.cta));
    await p.click('#cta'); await p.waitForTimeout(250);
    const r = await L.run(p, `return {cur,di:S.run.doneIdx,same:set===window.__old,c:$('exCount').textContent}`);
    assert.deepStrictEqual([r.cur, r.di, r.same], [0, undefined, false]); assert.ok(/Exercice 1 sur 3/.test(r.c), r.c);
    // une nouvelle série commencée : « Continuer », le bilan reste
    await L.run(p, H.split('let s=null')[0] + `lose(set[0]);cur=1;S.run.cur=1;save();return 1`);
    const b = await acc(p); assert.ok(b.line); assert.ok(/Continuer : exercice 2 sur 3/.test(b.cta), b.cta); } },
  { name: 'Mission validée ensuite : le bilan disparaît ; CP : bilan lu à voix haute', fn: async L => { L_ = L;
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    await L.run(p, H + `play([0,1,0]);next();start();play([1,1,0]);return S.run.ok`);
    const a = await acc(p); assert.strictEqual(a.line, null); assert.ok(!/nouveaux exercices/.test(a.cta), a.cta);
    const q = await L.open(L.base('CP')); await L.go(q, '#cahier');
    await L.run(q, H + `play([1,0,0]);next();return 1`); await acc(q);
    const t = norm(await L.run(q, `return cpTodayText()`));
    assert.ok(/Dans ta dernière série, 1 réponse sur 3 a compté\. Il en faut 2 pour valider ta mission\./.test(t), t);
    assert.ok(/Faire 3 nouveaux exercices/.test(t), t); } },
];
