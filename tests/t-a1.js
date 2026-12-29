// A1 : une question à choix ne compte que si elle est réussie du premier coup.
const assert = require('assert'), sim = require('./sim');
// Outils internes à la page : questions à choix de la classe, lecture juste et fausse.
const H = `
  const ch=e=>S.level==='CP'&&Array.isArray(e.choix)&&e.choix.length>=2?{n:e.choix.length,read:i=>e.type==='num'?String(i+1):(e.cands||[])[i],cp:1}:(()=>{const o=fxOpts(e,1);return o?{n:o.opts.length,read:i=>String(i+1)}:null})();
  const good=e=>{const c=ch(e);for(let i=0;i<c.n;i++)if(verify(e,c.read(i)))return i;return -1};
  const bad=e=>{const c=ch(e);for(let i=0;i<c.n;i++)if(!verify(e,c.read(i)))return i;return -1};
  const tap=(e,i)=>{const c=ch(e);if(c.cp)cpChoose(i);else judge(e,c.read(i),'qc')};
  const find=(f,n=3)=>{const r=[];for(let k=0;k<4000&&r.length<n;k++){for(const e of newSet())if(r.length<n&&f(e)&&!r.some(x=>x.q===e.q))r.push(e)}if(r.length<n)throw new Error('pas assez de questions');return r};
  const mission=s=>{S.doneToday={};bonusMode=false;practice=false;set=s;S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx()};
  const go=i=>{cur=i;S.run.cur=i;renderEx()};`;
const choiceMission = `${H} mission(find(e=>!!ch(e)&&good(e)>=0&&bad(e)>=0));`;
module.exports = [
  { name: 'CP : 3 choix réussis après une erreur : mission non validée, 0 point, aucun badge', fn: async L => {
    const p = await L.open(L.base('CP')); await L.go(p, '#cahier');
    const r = await L.run(p, choiceMission + `const pts=[];for(let i=0;i<3;i++){go(i);const e=set[i];tap(e,bad(e));tap(e,good(e));pts.push(S.lastPts?1:0,($('fb').textContent.match(/\\+\\d+ point/)||[''])[0])}
      return {ok:S.run.ok,val:!!(S.doneToday[today()]||{}).cahier,pts,tot:S.tot.ok,badges:(S.newBadges||[]).length,fb:$('fb').textContent.replace(/[\u202f\u00a0]/g,' ').replace(/’/g,"'"),log:S.log.slice(0,3).map(l=>[l.ok,l.tries,l.nc])}`);
    assert.strictEqual(r.ok, 0, 'S.run.ok'); assert.strictEqual(r.val, false, 'mission validée');
    assert.ok(r.pts.every(x => !x), 'points : ' + r.pts); assert.strictEqual(r.tot, 0, 'S.tot.ok'); assert.strictEqual(r.badges, 0, 'badges');
    assert.ok(/Oui, c'est ça !\s*La prochaine fois, essaie du premier coup\./.test(r.fb), r.fb);
    assert.ok(/réponses? comptées? sur 3/.test(r.fb) && !/bonnes? réponses? sur 3/.test(r.fb), 'bilan : ' + r.fb);
    assert.deepStrictEqual(r.log, [[true, 2, 1], [true, 2, 1], [true, 2, 1]]); } },
  { name: 'CP : 2 choix réussis du premier coup sur 3 : mission validée', fn: async L => {
    const p = await L.open(L.base('CP')); await L.go(p, '#cahier');
    const r = await L.run(p, choiceMission + `go(0);tap(set[0],good(set[0]));go(1);tap(set[1],bad(set[1]));tap(set[1],good(set[1]));go(2);tap(set[2],good(set[2]));
      return {ok:S.run.ok,val:!!(S.doneToday[today()]||{}).cahier,tot:S.tot.ok,agg:S.agg}`);
    assert.strictEqual(r.ok, 2); assert.strictEqual(r.val, true); assert.strictEqual(r.tot, 2);
    const a = Object.values(r.agg).reduce((s, b) => ({ f: s.f + b.f, a: s.a + b.a, k: s.k + b.k }), { f: 0, a: 0, k: 0 });
    assert.deepStrictEqual(a, { f: 2, a: 0, k: 1 }, 'agg'); } },
  { name: '6e : réponse tapée juste au 2e essai : compte comme avant', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    const r = await L.run(p, `${H} const e=find(x=>!ch(x)&&x.type==='num'&&typeof x.ans==='number'&&!x.unit&&!fxOpts(x,1),1)[0];mission([e,...find(x=>!ch(x),2)]);
      judge(e,String(e.ans+1),true);judge(e,String(e.ans),true);return {ok:S.run.ok,tries:S.log[0].tries,nc:S.log[0].nc,tot:S.tot.ok,pts:S.lastPts,fb:$('fb').textContent.replace(/[\u202f\u00a0]/g,' ').replace(/’/g,"'")}`);
    assert.strictEqual(r.tries, 2); assert.strictEqual(r.ok, 1, r.fb); assert.strictEqual(r.tot, 1); assert.strictEqual(r.pts, true); assert.ok(!r.nc); } },
  { name: 'Indice puis bonne réponse au premier essai : compte', fn: async L => {
    const p = await L.open(L.base('CE1')); await L.go(p, '#cahier');
    const r = await L.run(p, choiceMission + `go(0);$('hintBtn').click();tap(set[0],good(set[0]));return {ok:S.run.ok,h:S.log[0].h,pts:S.lastPts}`);
    assert.strictEqual(r.h, 1); assert.strictEqual(r.ok, 1); assert.strictEqual(r.pts, true); } },
  { name: 'Choix au clavier (numéro tapé) : même règle que le bouton', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    const g = await L.run(p, `${H} const s=find(x=>!!fxOpts(x,1)&&good(x)>=0&&bad(x)>=0);mission(s);return [good(s[0])+1,bad(s[0])+1]`);
    const d = await p.$('#typed'); await p.evaluate(() => { const x = document.getElementById('typed').closest('details'); if (x) x.open = true; });
    await p.fill('#typed', String(g[1])); await p.click('#typedBtn', { force: true }); await p.waitForTimeout(100);
    await p.fill('#typed', String(g[0])); await p.click('#typedBtn', { force: true }); await p.waitForTimeout(100);
    const r = await L.run(p, `return {ok:S.run.ok,l:[S.log[0].ok,S.log[0].tries,S.log[0].nc],pts:S.lastPts,fb:$('fb').textContent.replace(/[\u202f\u00a0]/g,' ').replace(/’/g,"'")}`);
    assert.deepStrictEqual(r.l, [true, 2, 1], JSON.stringify(r)); assert.strictEqual(r.ok, 0); assert.strictEqual(r.pts, false);
    assert.ok(/Pour ta mission, une question à choix compte quand tu la réussis du premier coup\./.test(r.fb), r.fb); } },
  { name: 'Après une erreur, un rechargement ne redonne pas de premier essai', fn: async L => {
    const p = await L.open(L.base('4e')); await L.go(p, '#cahier');
    const g = await L.run(p, `${choiceMission} go(0);const e=set[0];tap(e,bad(e));save();return good(e)`);
    await p.reload(); await p.waitForTimeout(300); await L.go(p, '#cahier');
    const r = await L.run(p, `${H} tries=0;hintsUsed=0;tap(set[cur],${g});return {ok:S.run.ok,l:[S.log[0].ok,S.log[0].nc]}`);
    assert.deepStrictEqual(r, { ok: 0, l: [true, 1] }); } },
  { name: 'Après une erreur, un détour par un entraînement ne redonne pas de premier essai', fn: async L => {
    const p = await L.open(L.base('CE1')); await L.go(p, '#cahier');
    const r = await L.run(p, `${choiceMission} go(0);const e=set[0];tap(e,bad(e));
      bonusMode=true;practice=true;set=[find(x=>!ch(x),1)[0]];cur=0;renderEx();next();
      const e2=set[cur];return {same:e2.q===e.q,tries,ok:(tap(e2,good(e2)),S.run.ok),nc:S.log[0].nc}`);
    assert.strictEqual(r.same, true, 'retour à la même question'); assert.strictEqual(r.ok, 0); assert.strictEqual(r.nc, 1); } },
  { name: 'Entraînement : choix réussi après une erreur : pas de point, message', fn: async L => {
    const p = await L.open(L.base('5e')); await L.go(p, '#cahier');
    const r = await L.run(p, `${H} const e=find(x=>!!ch(x)&&good(x)>=0&&bad(x)>=0,1)[0];bonusMode=true;practice=true;set=[e];cur=0;renderEx();tap(e,bad(e));tap(e,good(e));
      return {free:S.tot.free||0,fb:$('fb').textContent.replace(/[\u202f\u00a0]/g,' ').replace(/’/g,"'")}`);
    assert.strictEqual(r.free, 0); assert.ok(/Oui, c'est ça !\s*La prochaine fois, essaie du premier coup\./.test(r.fb), r.fb); assert.ok(!/\+\d/.test(r.fb), r.fb); } },
  { name: 'fx21Part : une réussite qui ne compte pas retire 0 à ok, persev, a et 1 à k', fn: async L => {
    const p = await L.open(L.base('CE1'));
    const r = await L.run(p, `return [fx21Part({d:'2027-01-11',lv:'CE1',ex:'x',ok:true,tries:2,h:0,nc:1}),fx21Part({d:'2027-01-11',lv:'CE1',ex:'x',ok:true,tries:2,h:0})]`);
    assert.deepStrictEqual(r[0].slice(3), [0, 0, 0, 0, 0, 0, 1, 1]); assert.deepStrictEqual(r[1].slice(3), [1, 0, 1, 0, 0, 1, 0, 1]); } },
  { name: 'CP : le message « essaie du premier coup » est lu à voix haute', fn: async L => {
    const p = await L.open(L.base('CP')); await L.go(p, '#cahier');
    const r = await L.run(p, choiceMission + `go(0);const e=set[0];tap(e,bad(e));tap(e,good(e));const d=document.createElement('div');d.innerHTML=$('fb').innerHTML;
      d.querySelectorAll('.cpecho,button,.row,svg,script,style').forEach(n=>n.remove());return cpFbParts(cpPunct(d),e).map(x=>x[1]).join(' ')`);
    assert.ok(/La prochaine fois, essaie du premier coup/.test(r), r); } },
  { name: 'Second onglet ouvert : une erreur reste une erreur', fn: async L => {
    const p = await L.open(L.base('4e')); await L.go(p, '#cahier');
    const g = await L.run(p, `${choiceMission} go(0);return [good(set[0]),bad(set[0])]`);
    const p2 = await p.context().newPage(); await p2.goto(p.url()); await p2.waitForTimeout(500);
    await L.run(p, `${H} tap(set[0],${g[1]})`); await p.waitForTimeout(300);
    await L.go(p2, '#cahier');
    const r = await L.run(p2, `${H} tap(set[cur],${g[0]});return {ok:S.run.ok,pts:S.lastPts,nc:S.log[0].nc}`);
    assert.deepStrictEqual(r, { ok: 0, pts: false, nc: 1 }); } },
  { name: 'Après une erreur, la mission n\'est pas retirée (contrôle, réglages, synchro)', fn: async L => {
    const p = await L.open(L.base('CE1')); await L.go(p, '#cahier');
    const r = await L.run(p, `${choiceMission} go(0);const e=set[0];tap(e,bad(e));
      bonusMode=true;practice=true;set=[find(x=>!ch(x),1)[0]];cur=0;renderEx();next();
      ctlRefreshRun();const a=set[0].q===e.q;fxRunRedo();const b=set[0].q===e.q;fx9Redo();const c=set[0].q===e.q;return [a,b,c,fx20St(S.run)]`);
    assert.deepStrictEqual(r, [true, true, true, true]); } },
  { name: 'Simulation : 300 missions au hasard par classe : validation sous 15 %', fn: async L => {
    const out = {};
    for (const lv of ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1re']) {
      const p = await L.open(L.base(lv)); await L.go(p, '#cahier'); out[lv] = (await sim(L, p, 300)).val; await p.context().close(); }
    console.log('     simulation (% validées) : ' + JSON.stringify(out));
    for (const [lv, v] of Object.entries(out)) assert.ok(v < 15, lv + ' : ' + v + ' %'); } },
];
