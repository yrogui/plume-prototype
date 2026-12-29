// Lance les tests : node tests/run.js [a1 a2 …] ; PLUME=chemin pour tester une autre copie d'index.html.
const lib = require('./lib'), fs = require('fs'), path = require('path');
const only = process.argv.slice(2), moteurs = (process.env.MOTEURS || 'chromium,webkit').split(',');
const files = fs.readdirSync(__dirname).filter(f => /^t-.*\.js$/.test(f) && (!only.length || only.some(o => f.includes(o))));
(async () => { let ok = 0, ko = 0;
  for (const m of moteurs) { const L = await lib.start(m);
    for (const f of files) for (const t of require('./' + f)) { L.errs.length = 0; const t0 = Date.now();
      try { await t.fn(L); if (L.errs.length) throw new Error('erreur JS : ' + L.errs.join(' | ')); ok++; console.log(`ok   ${m} ${f} : ${t.name} (${Date.now() - t0} ms)`); }
      catch (e) { ko++; console.log(`ÉCHEC ${m} ${f} : ${t.name}\n     ${String(e && e.message || e).split('\n').join('\n     ')}`); }
      for (const c of L.br.contexts()) await c.close(); }
    await L.br.close(); }
  console.log(`\n${ok} réussis, ${ko} en échec`); process.exit(ko ? 1 : 0); })();
