// B1 : la mission fait 3 exercices, sans durée affichée ni réglage « Durée ».
const assert = require('assert');
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'");
module.exports = [
  { name: 'Accueil : « 3 exercices », aucune durée en minutes', fn: async L => {
    for (const lv of ['CP', '6e', '1re']) {
      const p = await L.open(L.base(lv, { minutes: '20' })); await L.go(p, '#aujourdhui');
      assert.strictEqual(norm(await p.textContent('#cta small')), '3 exercices', lv);
      const t = norm(await p.textContent('#v-aujourdhui'));
      assert.ok(!/\d+\s*min\b/.test(t), lv + ' : ' + (t.match(/.{40}\d+\s*min\b.{20}/) || [''])[0]); } } },
  { name: 'Carte de fin de mission : pas de minutes', fn: async L => {
    const p = await L.open(L.base('6e')); await L.go(p, '#cahier');
    const t = await L.run(p, `const g=e=>{const o=fxOpts(e,1);if(o){for(let i=1;i<=o.opts.length;i++)if(verify(e,String(i)))return String(i);return null}for(const c of [e.show,String(e.ans),...(e.cands||[])])if(c!=null&&verify(e,String(c)))return String(c);return null};
      let s=null;for(let k=0;k<300&&!s;k++){const x=newSet();if(x.every(e=>g(e)))s=x}if(!s)return 'pas de mission';S.doneToday={};bonusMode=false;practice=false;set=s;S.run={d:today(),set,cur:0,ok:0};
      for(let i=0;i<3;i++){cur=i;S.run.cur=i;renderEx();judge(set[i],g(set[i]),true)}return (S.doneToday[today()]||{}).cahier+' '+$('fb').textContent`);
    assert.ok(/^true /.test(t), t); assert.ok(/fiche du jour/.test(t), t); assert.ok(!/\d+\s*min\b/.test(norm(t)), t); } },
  { name: 'Espace parent : plus de réglage « Durée », l\'enregistrement marche et garde S.minutes', fn: async L => {
    const p = await L.open(L.base('6e', { minutes: '20' })); await L.parent(p);
    assert.strictEqual(await p.$('#minutes'), null);
    assert.ok(!/Durée(?!s)/.test(await p.textContent('#goalForm')));
    await p.fill('#goalText', 'les fractions'); await p.click('#goalSaveRow button[type=submit]'); await p.waitForTimeout(200);
    assert.ok(/Enregistré/.test(await p.textContent('#saved')), await p.textContent('#saved'));
    const s = await L.state(p); assert.strictEqual(s.goal, 'les fractions'); assert.strictEqual(s.minutes, '20');
    // grille sans trou : la date et les missions par semaine sur la même ligne en largeur ordinateur
    const q = await L.open(L.base('6e'), { size: [1280, 800] }); await L.parent(q);
    const g = await q.evaluate(() => { const a = document.getElementById('goalDate').closest('div').getBoundingClientRect(), b = document.getElementById('perWeek').closest('div').getBoundingClientRect(), c = document.getElementById('goalDate').closest('.grid').getBoundingClientRect(); return [Math.round(a.top - b.top), Math.round(b.right - c.right)]; });
    assert.deepStrictEqual(g, [0, 0], 'grille : ' + g); } },
];
