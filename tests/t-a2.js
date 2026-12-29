// A2 : l'enfant ne doit pas pouvoir ouvrir l'espace parent ; code de secours.
const assert = require('assert'), fs = require('fs'), path = require('path');
const OLD = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'etat-21d1f69.json'), 'utf8'));
const SEC = 'K7MQ2XPA', seen = { t: Date.parse('2027-01-05T10:00:00'), seen: true, seenAt: Date.parse('2027-01-06T10:00:00'), lv: 'léger', id: 'c1' };
const st = (L, o = {}) => L.base('6e', { goal: 'les fractions', rewards: [['Une histoire de plus'], [], []], mSecours: SEC, mSecoursVu: true, ...o });
const isOpen = p => p.evaluate(() => !document.getElementById('parentOpen').hidden);
const vis = (p, id) => p.evaluate(i => { const e = document.getElementById(i); return !!e && !e.hidden && e.getClientRects().length > 0 && !e.closest('[hidden]'); }, id);
async function forgot(p) { await L_.go(p, '#parent'); await p.click('#openGate'); await p.click('#gateForgot'); }
let L_;
async function reset(p, sec, a, b = a) { await p.fill('#gateSecours', sec); await p.fill('#gateNew', a); await p.fill('#gateNew2', b); await p.click('#gateResetGo'); await p.waitForTimeout(200); }
module.exports = [
  { name: 'Écran verrouillé : sans code parent ni code de secours, aucun chemin ne mène à l\'espace parent', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await forgot(p);
    // ancienne porte : la multiplication pour adulte
    const q = await p.evaluate(() => { const e = document.getElementById('gateResetQ'); return e && !e.hidden && e.getClientRects().length ? e.textContent : ''; });
    if (q) { const m = q.match(/(\d+)\D+(\d+)/); await p.fill('#gateResetAns', String(+m[1] * +m[2])); await p.click('#gateResetGo'); await p.waitForTimeout(200); }
    assert.strictEqual(await isOpen(p), false, 'la multiplication ouvre encore l\'espace parent');
    assert.strictEqual(q, '', 'la multiplication est encore dans « Code oublié ? »');
    await reset(p, 'AAAA-BBBB', '4826'); assert.strictEqual(await isOpen(p), false);
    assert.strictEqual((await L.state(p)).pin, '1379');
    await p.click('#gateResetBack'); await p.fill('#gateCode', '2580'); await p.waitForTimeout(200); assert.strictEqual(await isOpen(p), false, '2580 ouvre'); } },
  { name: '5 codes faux puis « Code oublié ? » : bloqué pendant l\'attente, même après rechargement', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await L.go(p, '#parent'); await p.click('#openGate');
    for (let i = 0; i < 5; i++) { await p.fill('#gateCode', '000' + i); await p.waitForTimeout(80); }
    await p.click('#gateForgot');
    const dis = () => p.evaluate(() => ['gateSecours', 'gateNew', 'gateNew2', 'gateResetGo'].map(i => document.getElementById(i) && document.getElementById(i).disabled));
    assert.deepStrictEqual(await dis(), [true, true, true, true], 'saisies non bloquées');
    assert.ok(await vis(p, 'gateWait'), 'attente non affichée');
    await p.reload(); await p.waitForTimeout(300); await forgot(p);
    assert.deepStrictEqual(await dis(), [true, true, true, true], 'après rechargement');
    // le bon code de secours ne passe pas pendant l'attente
    await p.evaluate(() => ['gateSecours', 'gateNew', 'gateNew2', 'gateResetGo'].forEach(i => document.getElementById(i).disabled = false));
    await reset(p, SEC, '4826'); assert.strictEqual(await isOpen(p), false, 'ouvert pendant l\'attente'); } },
  { name: 'Un code de secours faux compte dans le même compteur', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await forgot(p);
    for (let i = 0; i < 5; i++) await reset(p, 'ZZZZ-ZZZ' + i, '4826');
    const s = await L.state(p); assert.strictEqual(s.gateF, 5); assert.ok(s.gateLk > Date.now() - 1000, 'pas d\'attente');
    assert.strictEqual(await p.evaluate(() => document.getElementById('gateSecours').disabled), true); } },
  { name: 'Bon code de secours : accès rendu, réglages gardés, relecture, blocage de 7 jours, anciens codes refusés', fn: async L => { L_ = L;
    const p = await L.open(st(L, { concerns: [seen], aiConsent: true, aiToken: 'tok-test', helpers: 'Mamie' })); await forgot(p);
    await reset(p, 'k7mq 2xpa', '4826');
    assert.strictEqual(await isOpen(p), true, 'accès non rendu');
    const s = await L.state(p);
    assert.strictEqual(s.pin, '4826'); assert.strictEqual(s.pinSet, true); assert.strictEqual(s.goal, 'les fractions'); assert.deepStrictEqual(s.rewards[0], ['Une histoire de plus']);
    assert.strictEqual(s.aiConsent, true); assert.strictEqual(s.aiToken, 'tok-test'); assert.ok(/Mamie/.test(s.helpers), s.helpers);
    assert.ok(s.mSecours && s.mSecours !== SEC && /^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/.test(s.mSecours), 'nouveau code de secours : ' + s.mSecours);
    assert.ok(await vis(p, 'secCard'), 'nouveau code de secours non affiché');
    assert.ok(s.concerns[0].seen === true && !s.concerns[0].again, 'alerte repassée en non lue');
    assert.ok(+s.mRelire > 0, 'mRelire');
    assert.ok(await vis(p, 'relCard'), 'message de relecture absent');
    const txt = (await p.textContent('#relCard')).replace(/[  ]/g, ' ');
    assert.ok(/Le code parent a été réinitialisé le 11 janvier\. Relisez les messages importants déjà vus\./.test(txt), txt);
    assert.strictEqual(await L.run(p, 'return cfAuth===true&&syPinOk===false'), true, 'droits');
    assert.strictEqual(await L.run(p, 'return syRecentReset()'), true, 'blocage de 7 jours');
    assert.ok((s.pinHist || []).some(x => x.k === 'reset'));
    // le lien montre la liste des messages déjà vus
    await p.click('#relGo'); assert.strictEqual(await p.evaluate(() => document.querySelector('details.cfhist').open), true);
    // la relecture reste après une synchro (rendu) et un rechargement
    await L.run(p, 'renderCf();renderParent()'); assert.ok(await vis(p, 'relCard'));
    await p.reload(); await p.waitForTimeout(300); await L.parent(p, '4826'); assert.ok(await vis(p, 'relCard'), 'après rechargement');
    await p.click('#relOk'); assert.ok(!(await vis(p, 'relCard'))); assert.ok(!(await L.state(p)).mRelire);
    // anciens codes refusés
    await p.click('#lockBtn'); await p.click('#openGate'); await p.fill('#gateCode', '1379'); await p.waitForTimeout(200); assert.strictEqual(await isOpen(p), false, 'ancien code accepté');
    await p.click('#gateForgot'); await reset(p, SEC, '5937'); assert.strictEqual(await isOpen(p), false, 'ancien code de secours accepté'); } },
  { name: 'Pas de message de relecture s\'il n\'y avait aucun message déjà vu', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await forgot(p); await reset(p, SEC, '4826');
    assert.strictEqual(await isOpen(p), true); assert.ok(!(await vis(p, 'relCard'))); } },
  { name: 'Réinitialisation avec synchro active : marqueur pour les autres appareils, synchro gardée', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await forgot(p);
    await L.run(p, `SY.on=true;SY.id='fam-test';SY.k='k';`);
    await reset(p, SEC, '4826');
    const r = await L.run(p, `return {on:SY.on,rst:Object.keys(S.syRst||{}),mine:S.syRstMine||[],rs:+S.syRs>0,tm:!!syTm}`);
    assert.strictEqual(r.on, true, 'synchro arrêtée'); assert.strictEqual(r.rst.length, 1); assert.deepStrictEqual(r.mine, r.rst); assert.ok(r.rs); assert.ok(r.tm, 'syLater non appelé'); } },
  { name: 'Codes trop faciles refusés (choix du code et code oublié), ancien code facile accepté', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await forgot(p);
    for (const c of ['1111', '1234', '4321', '0123', '2580', '0852', '9876']) {
      await reset(p, SEC, c); const e = (await p.textContent('#gateResetErr')).replace(/[  ]/g, ' ');
      assert.ok(/Ce code est trop facile à deviner\. Choisissez-en un autre\./.test(e), c + ' : ' + e); assert.strictEqual(await isOpen(p), false); }
    const q = await L.open(st(L, { pin: '1234' })); await L.parent(q, '1234'); assert.strictEqual(await isOpen(q), true, 'ancien code facile refusé');
    const m = (await q.textContent('#pinQ')).match(/(\d+)\D+(\d+)/);
    await q.fill('#pinOld', '1234'); await q.fill('#pinNew', '5555'); await q.fill('#pinNew2', '5555'); await q.fill('#pinAns', String(+m[1] * +m[2])); await q.click('#pinGo');
    assert.ok(/trop facile/.test(await q.textContent('#pinErr'))); assert.strictEqual((await L.state(q)).pin, '1234'); } },
  { name: 'Premier code choisi : code de secours créé, affiché en haut jusqu\'à « Je l\'ai noté »', fn: async L => { L_ = L;
    const b = L.base('6e', { pinSet: false }); delete b.pin;
    const p = await L.open(b); await L.parent(p, '2580');
    const m = (await p.textContent('#pinQ')).match(/(\d+)\D+(\d+)/);
    await p.fill('#pinNew', '4826'); await p.fill('#pinNew2', '4826'); await p.fill('#pinAns', String(+m[1] * +m[2])); await p.click('#pinGo'); await p.waitForTimeout(200);
    const s = await L.state(p); assert.ok(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/.test(s.mSecours || ''), 'pas de code de secours'); assert.ok(!s.mSecoursVu);
    const t = (await p.textContent('#secCard')).replace(/[  ]/g, ' ');
    assert.ok(t.includes('Votre code de secours : ' + s.mSecours.slice(0, 4) + '-' + s.mSecours.slice(4)), t);
    assert.ok(t.includes('Notez-le ou photographiez-le, loin de votre enfant. C\'est le seul moyen de retrouver l\'accès si vous oubliez votre code.'.replace(/'/g, '’')) || t.includes('Notez-le ou photographiez-le, loin de votre enfant. C\'est le seul moyen'), t);
    // en haut : avant la carte des alertes et des informations
    assert.ok(await p.evaluate(() => { const a = document.getElementById('secCard'), b = document.getElementById('cfInfo'); return !!(a.compareDocumentPosition(b) & 4); }));
    await p.click('#lockBtn'); await L.parent(p, '4826'); assert.ok(await vis(p, 'secCard'), 'ne revient pas à l\'ouverture');
    await p.click('#secOk'); assert.ok(!(await vis(p, 'secCard'))); assert.strictEqual((await L.state(p)).mSecoursVu, true);
    await p.click('#lockBtn'); await L.parent(p, '4826'); assert.ok(!(await vis(p, 'secCard'))); } },
  { name: '« Revoir mon code de secours » redemande le code parent, et les erreurs comptent', fn: async L => { L_ = L;
    const p = await L.open(st(L)); await L.parent(p);
    await p.click('#secShow'); assert.ok(!(await p.textContent('#pinForm')).includes('K7MQ'), 'affiché sans code');
    for (let i = 0; i < 5; i++) { await p.fill('#secAsk', '000' + i); await p.click('#secAskGo'); }
    const s = await L.state(p); assert.strictEqual(s.gateF, 5); assert.strictEqual(await p.evaluate(() => document.getElementById('secAsk').disabled), true);
    const q = await L.open(st(L)); await L.parent(q); await q.click('#secShow'); await q.fill('#secAsk', '1379'); await q.click('#secAskGo');
    assert.ok((await q.textContent('#pinForm')).includes('K7MQ-2XPA')); } },
  { name: 'Installation existante (état de la version 21d1f69) : s\'ouvre avec l\'ancien code, code de secours créé', fn: async L => { L_ = L;
    for (const lv of Object.keys(OLD)) { const p = await L.open(OLD[lv]); await L.go(p, '#aujourdhui'); await L.parent(p, '1379');
      assert.strictEqual(await isOpen(p), true, lv); const s = await L.state(p);
      assert.ok(/^[23456789ABCDEFGHJKMNPQRSTUVWXYZ]{8}$/.test(s.mSecours || ''), lv + ' : pas de code de secours'); assert.ok(await vis(p, 'secCard'));
      assert.strictEqual(s.log.length, OLD[lv].log.length); assert.strictEqual(s.goal, OLD[lv].goal); } } },
  { name: 'La synchro n\'envoie jamais le code de secours', fn: async L => { L_ = L;
    const p = await L.open(st(L, { mRelire: Date.now() })); await L.parent(p);
    const keys = await L.run(p, 'return Object.keys(syOut())'); for (const k of ['mSecours', 'mSecoursVu', 'mRelire', 'pin']) assert.ok(!keys.includes(k), k);
    assert.strictEqual(await L.run(p, `return ['mSecours','mSecoursVu','mRelire'].every(k=>SY_LOCAL.has(k))`), true); } },
  { name: 'Petit iPhone 320 × 568 : la fenêtre « Code oublié ? » défile jusqu\'au bouton', fn: async L => { L_ = L;
    const p = await L.open(st(L), { size: [320, 568] }); await forgot(p);
    await p.evaluate(() => document.getElementById('gateResetGo').scrollIntoView({ block: 'end' }));
    const r = await p.evaluate(() => { const b = document.getElementById('gateResetGo').getBoundingClientRect(), t = document.getElementById('gateT') || document.querySelector('#gate h2'); return { bot: b.bottom, h: innerHeight }; });
    assert.ok(r.bot <= r.h + 1, JSON.stringify(r)); } },
];
