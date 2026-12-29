// Fabrique tests/fixtures/etat-21d1f69.json en jouant avec la version du commit 21d1f69 (avant les corrections).
// node tests/make-fixture.js
const { execSync } = require('child_process'), fs = require('fs'), path = require('path');
const old = path.join(__dirname, '.tmp', 'index-21d1f69.html'); fs.mkdirSync(path.dirname(old), { recursive: true });
fs.writeFileSync(old, execSync('git show 21d1f69:index.html', { cwd: path.join(__dirname, '..'), maxBuffer: 64e6 }));
process.env.PLUME = old;
const lib = require('./lib');
(async () => { const L = await lib.start('chromium'); const out = {};
  for (const lv of ['CE1', '6e']) {
    const base = L.base(lv, { pin: '', pinSet: false, goalSet: false, goal: '' }); delete base.pin;
    const p = await L.open(base, { day: '2027-01-08' }); await L.go(p, '#parent'); await p.click('#openGate'); await p.fill('#gateCode', '2580'); await p.waitForTimeout(300);
    // le parent choisit son code, l'objectif et une récompense
    const q = await p.textContent('#pinQ'), m = q.match(/(\d+)\D+(\d+)/);
    await p.fill('#pinNew', '1379'); await p.fill('#pinNew2', '1379'); await p.fill('#pinAns', String(+m[1] * +m[2])); await p.click('#pinGo'); await p.waitForTimeout(200);
    await L.run(p, `S.goal='les fractions';S.goalSet=true;S.rewards=[['Une histoire de plus'],[],[]];S.concerns=[{t:Date.now()-864e5,seen:true,seenAt:Date.now()-36e5,lv:'léger',id:'c1'}];save()`);
    // une mission jouée : une réponse juste du premier coup, une fausse trois fois
    await L.go(p, '#cahier');
    await L.run(p, `const e=set[0];judge(e,String(e.show),true);`);
    out[lv] = await L.state(p); await p.context().close(); }
  if (L.errs.length) throw new Error(L.errs.join(' | '));
  fs.writeFileSync(path.join(__dirname, 'fixtures', 'etat-21d1f69.json'), JSON.stringify(out, null, 1));
  console.log(Object.entries(out).map(([k, s]) => k + ': pinSet=' + s.pinSet + ' log=' + s.log.length + ' tot.ok=' + (s.tot && s.tot.ok)).join(' ; '));
  await L.br.close(); })();
