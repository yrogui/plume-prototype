// B6 : chaque lecture de l'IA est confirmée par l'enfant avant la correction.
const assert = require('assert');
const norm = s => s.replace(/[  ]/g, ' ').replace(/’/g, "'");
const H = `const pick=(f,n)=>{const r=[];for(let k=0;k<3000&&r.length<n;k++)for(const e of newSet())if(r.length<n&&f(e)&&!r.some(x=>x.q===e.q))r.push(e);return r};
  const s=pick(e=>!fxOpts(e,1)&&e.type==='num'&&typeof e.ans==='number'&&!e.unit,3);S.doneToday={};bonusMode=false;practice=false;set=s;S.run={d:today(),set,cur:0,ok:0};cur=0;renderEx();return String(s[0].ans)`;
async function setup(L) {
  const box = { r: null, n: 0 };
  const p = await L.open(L.base('6e', { aiConsent: true, aiToken: 'tok-test' }), { relay: b => { if (b.action !== 'read') return { ok: true }; box.n++; return box.r; } });
  await L.go(p, '#cahier'); const ans = await L.run(p, H);
  return { p, box, ans, wrong: String(+ans + 1) };
}
const st = p => p.evaluate(() => window.__T(`({tries,hints:lastHints.slice(),hu:hintsUsed,log:S.log.length,cf:(S.concerns||[]).length,fb:$('fb').textContent,yes:!!$('aiYes'),mis:!!$('misread')})`));
const draw = async p => { await p.$eval('#pad', e => e.scrollIntoView({ block: 'center' })); const b = await (await p.$('#pad')).boundingBox(); await p.mouse.move(b.x + 40, b.y + 40); await p.mouse.down(); await p.mouse.move(b.x + 90, b.y + 70, { steps: 5 }); await p.mouse.up(); };
const check = async p => { await draw(p); await p.click('#checkBtn'); await p.waitForTimeout(600); };
module.exports = [
  { name: 'Lecture juste : « J\'ai lu : … C\'est bien ça ? », rien compté avant « Oui, corrige »', fn: async L => {
    const { p, box, ans } = await setup(L); box.r = { ok: true, kind: 'answer', lu: ans, reponse_finale: ans, confiance: 0.9, indice1: 'Relis la consigne.' };
    await check(p); let s = await st(p);
    assert.ok(norm(s.fb).includes(`IA J'ai lu : ${ans}. C'est bien ça ?`), s.fb);
    assert.deepStrictEqual([s.tries, s.log, s.hints.length, s.yes], [0, 0, 0, true]);
    assert.ok(norm(s.fb).includes('Oui, corrige') && norm(s.fb).includes('Non, je la tape'));
    await p.click('#aiYes'); s = await st(p); assert.deepStrictEqual([s.tries, s.log], [1, 1]); assert.strictEqual((await L.state(p)).log[0].ok, true); assert.strictEqual(s.mis, false); } },
  { name: 'Lecture fausse : « Non, je la tape » n\'enlève pas d\'essai ni ne donne d\'indice ; « Oui » corrige avec l\'indice de l\'IA', fn: async L => {
    const { p, box, wrong } = await setup(L); box.r = { ok: true, kind: 'answer', lu: wrong, reponse_finale: wrong, confiance: 0.9, indice1: 'Compte encore.' };
    await check(p); await p.click('#aiNo'); let s = await st(p);
    assert.deepStrictEqual([s.tries, s.hu, s.hints.length, s.log, s.yes], [0, 0, 0, 0, false]);
    assert.ok(await p.evaluate(() => document.getElementById('typed').closest('details').open)); assert.ok(norm(s.fb).includes('Tape ta réponse'));
    await check(p); await p.click('#aiYes'); s = await st(p);
    assert.strictEqual(s.tries, 1); assert.strictEqual(s.hints[0], 'Compte encore.'); assert.strictEqual(s.mis, false, 'ancien bouton « Ce n\'est pas ce que j\'ai écrit »'); } },
  { name: 'Confidence, hors sujet, lecture incertaine : contrôlés avant la question, rien de lu n\'est affiché', fn: async L => {
    const { p, box, ans } = await setup(L);
    box.r = { ok: true, kind: 'concern', level: 'sérieux', lu: 'texte secret' }; await check(p); let s = await st(p);
    assert.deepStrictEqual([s.cf, s.yes, s.tries], [1, false, 0]); assert.ok(!/texte secret|J.ai lu/.test(s.fb), s.fb);
    box.r = { ok: true, kind: 'off_topic' }; await check(p); s = await st(p); assert.ok(/pas vu de réponse/.test(norm(s.fb)), s.fb); assert.strictEqual(s.yes, false);
    box.r = { ok: true, kind: 'answer', lu: ans, reponse_finale: ans, confiance: 0.3, indice1: 'x' }; await check(p); s = await st(p);
    assert.ok(/bien lire/.test(norm(s.fb)), s.fb); assert.deepStrictEqual([s.yes, s.hints.length, s.tries], [false, 0, 0]); } },
  { name: 'Changement d\'exercice ou d\'onglet : la question disparaît, rien n\'est compté ; une confidence tardive reste une alerte', fn: async L => {
    const { p, box, ans } = await setup(L); box.r = { ok: true, kind: 'answer', lu: ans, reponse_finale: ans, confiance: 0.9 };
    // question affichée, puis passage à l'onglet Cours et retour
    await check(p); assert.strictEqual((await st(p)).yes, true);
    await L.go(p, '#cours'); await L.go(p, '#cahier'); let s = await st(p); assert.deepStrictEqual([s.yes, s.tries, s.log], [false, 0, 0]); assert.ok(!/J.ai lu/.test(s.fb), s.fb);
    // lecture arrivée après le changement d'exercice
    await draw(p); await L.run(p, `$('checkBtn').click();cur=1;S.run.cur=1;renderEx();return 1`); await p.waitForTimeout(600);
    s = await st(p); assert.deepStrictEqual([s.yes, s.tries, s.log], [false, 0, 0]); assert.ok(!/J.ai lu/.test(s.fb), s.fb);
    box.r = { ok: true, kind: 'concern', level: 'sérieux' };
    await draw(p);
    await L.run(p, `$('checkBtn').click();cur=2;S.run.cur=2;renderEx();return 1`); await p.waitForTimeout(600);
    s = await st(p); assert.strictEqual(s.cf, 1, 'confidence tardive non enregistrée'); assert.ok(!/119|tracasse/.test(s.fb), 'message affiché sur un autre exercice'); } },
  { name: 'Réponse tapée pendant la lecture : la lecture arrivée ensuite n\'efface pas la fin de l\'exercice', fn: async L => {
    const { p, box, ans } = await setup(L); box.r = { ok: true, kind: 'answer', lu: ans, reponse_finale: ans, confiance: 0.9 };
    await draw(p); await L.run(p, `$('checkBtn').click();judge(set[0],String(set[0].ans),true);return 1`); await p.waitForTimeout(600);
    const s = await st(p); assert.strictEqual(s.yes, false, 'question affichée après la fin de l\'exercice'); assert.strictEqual(s.log, 1);
    assert.ok(await p.evaluate(() => !!document.getElementById('nextBtn')), 'plus de bouton pour continuer'); } },
];
