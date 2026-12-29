// B7 : petites suites du lot A.
const assert = require('assert');
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'");
const vis = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return !!e && e.getClientRects().length > 0 && !e.closest('[hidden]'); }, id);
module.exports = [
  { name: 'Numéro tapé hors de la liste : redemandé, sans compter d\'essai', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    const n = await L.run(p, `let e=null;for(let k=0;k<3000&&!e;k++)for(const x of newSet()){const o=fxOpts(x,1);if(o&&o.opts.length===3){e=x;break}}
      S.doneToday={};bonusMode=false;practice=false;set=[e,...newSet().slice(1)];S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx();return fxOpts(e,1).opts.length`);
    await p.evaluate(() => { const d = document.getElementById('typed').closest('details'); if (d) d.open = true; });
    await p.fill('#typed', '8'); await p.click('#typedBtn');
    let r = await L.run(p, `return {tries,log:S.log.length,fb:$('fb').textContent}`);
    assert.deepStrictEqual([r.tries, r.log], [0, 0], JSON.stringify(r));
    assert.ok(norm(r.fb).includes("Tape le numéro d'une des réponses : 1, 2 ou 3."), r.fb);
    await p.fill('#typed', '0'); await p.click('#typedBtn'); r = await L.run(p, `return {tries}`); assert.strictEqual(r.tries, 0);
    const bad = await L.run(p, `const e=set[0];for(let i=1;i<=3;i++)if(!verify(e,String(i)))return String(i)`);
    await p.fill('#typed', bad); await p.click('#typedBtn'); r = await L.run(p, `return {tries}`); assert.strictEqual(r.tries, 1, 'numéro de la liste faux : compte comme une erreur'); } },
  { name: '« Code oublié ? » sans code de secours : seulement l\'explication', fn: async L => {
    const p = await L.open(L.base('6e', { mSecours: undefined })); await L.go(p, '#parent'); await p.click('#openGate'); await p.click('#gateForgot');
    for (const id of ['gateResetTxt', 'gateResetF', 'gateSecours', 'gateNew', 'gateResetGo']) assert.strictEqual(await vis(p, id), false, id);
    assert.strictEqual(await vis(p, 'gateResetNo'), true); assert.strictEqual(await vis(p, 'gateResetBack'), true);
    const q = await L.open(L.base('6e', { mSecours: 'K7MQ2XPA', mSecoursVu: true })); await L.go(q, '#parent'); await q.click('#openGate'); await q.click('#gateForgot');
    assert.strictEqual(await vis(q, 'gateResetTxt'), true); assert.strictEqual(await vis(q, 'gateSecours'), true); } },
  { name: 'Mission reprise d\'un autre appareil : « réponses comptées », pas « bonnes réponses »', fn: async L => {
    for (const [ok, win] of [[1, true], [0, false]]) {
      const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
      const t = await L.run(p, `const g=e=>{const o=fxOpts(e,1);if(o){for(let i=1;i<=o.opts.length;i++)if(verify(e,String(i)))return String(i);return null}for(const c of [e.show,String(e.ans)])if(c!=null&&verify(e,String(c)))return String(c);return null};
        let s=null;for(let k=0;k<300&&!s;k++){const x=newSet();if(g(x[2]))s=x}
        fx20Adopt({d:today(),set:s,cur:2,ok:${ok},di:1,sg:''});const e=set[2];if(${win})judge(e,g(e),true);else for(let k=0;k<3&&!done;k++){const n=tries;for(const x of ['zzz',...(e.faux||[]),...(e.opts||[]).map((_,i)=>String(i+1))]){if(tries>n||done)break;if(!verify(e,x))judge(e,x,true)}}
        return $('fb').textContent`);
      assert.ok(/comptée/.test(t) && !/bonnes? réponses?/.test(t), t); } } },
  { name: 'La saisie « EFFACER » est vidée quand l\'espace parent se verrouille', fn: async L => {
    const p = await L.open(L.base('6e', { mSecours: 'K7MQ2XPA', mSecoursVu: true })); await L.parent(p);
    await p.click('#dataDel'); await p.fill('#dataDelWord', 'EFFAC'); await p.click('#lockBtn');
    assert.strictEqual(await p.inputValue('#dataDelWord'), '');
    await L.parent(p); if (!(await vis(p, 'dataDelWord'))) await p.click('#dataDel'); await p.fill('#dataDelWord', 'EFFACER'); await L.go(p, '#moi');
    assert.strictEqual(await p.inputValue('#dataDelWord'), ''); } },
  { name: 'Réponse tapée égale au texte d\'un choix (un nombre) : jugée, pas redemandée', fn: async L => {
    const p = await L.open(L.base('5e')); await L.go(p, '#cahier');
    const r = await L.run(p, `let e=null,t=null;for(let k=0;k<40000&&!e;k++)for(const x of [PICK(GEN)()]){const o=fxOpts(x,1);if(!o)continue;const n=o.opts.length;
        const hit=o.opts.map(v=>String(v).replace(/\\s/g,'')).find(v=>/^\\d+$/.test(v)&&+v>n&&verify(x,v));if(hit){e=x;t=hit;break}}
      if(!e)return null;S.doneToday={};bonusMode=false;practice=false;set=[e,...newSet().slice(1)];S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx();
      judge(e,t,true);return {t,tries,ok:S.log[0]&&S.log[0].ok}`);
    assert.ok(r, 'aucune question à choix avec un nombre comme réponse');
    assert.deepStrictEqual([r.tries, r.ok], [1, true], JSON.stringify(r)); } },
];
