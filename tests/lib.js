const { chromium, webkit } = require('playwright');
const fs = require('fs'), path = require('path');
const TMP = path.join(__dirname, '.tmp'); fs.mkdirSync(TMP, { recursive: true });
// Copie de test : __T donne accès aux variables internes (set, cur, newSet, verify…). Jamais dans index.html.
const src = fs.readFileSync(process.env.PLUME || path.join(__dirname, '..', 'index.html'), 'utf8');
const A = 'function applyLevel(){';
if (src.split(A).length !== 2) throw new Error('repère applyLevel introuvable');
const PAGE = path.join(TMP, 'plume-' + process.pid + '.html');
fs.writeFileSync(PAGE, src.replace(A, () => 'window.__T=c=>eval(c);' + A));

exports.start = async (moteur = 'chromium') => {
  process.on('exit', () => { try { fs.unlinkSync(PAGE); } catch (e) {} });
  const br = await (moteur === 'webkit' ? webkit : chromium).launch(), L = { br, errs: [] };
  // relay(corps, url) renvoie la réponse simulée ; sans relay, tout appel réseau est coupé.
  L.open = async (state, { size = [390, 664], day = '2027-01-11', relay } = {}) => {
    const c = await br.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: true });
    c.setDefaultTimeout(60000); c.setDefaultNavigationTimeout(120000);
    const p = await c.newPage(); p.on('pageerror', e => L.errs.push(e.message));
    await c.route(/^https?:/, async r => { if (!relay) return r.abort();
      let b = {}; try { b = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
      const x = relay(b, r.request().url()) || { ok: false };
      return r.fulfill({ status: x.status || 200, contentType: 'application/json',
        headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }, body: JSON.stringify(x) }); });
    await c.clock.install({ time: new Date(day + 'T17:00:00') });
    await p.goto('file://' + PAGE);
    if (state) { await p.evaluate(s => { localStorage.clear(); localStorage.setItem('plume-proto-v1', s); }, JSON.stringify(state)); await p.reload(); }
    await p.waitForTimeout(250); return p; };
  L.base = (lv, o = {}) => ({ kid: 'Léa', level: lv, lvChosen: true, goalSet: true, goal: '', log: [], agg: {}, mastered: [],
    days: [], claims: [], doneToday: {}, subj: ['Maths', 'Français', 'Anglais'], vMa: 1, start: '2027-01-04',
    pin: '1379', pinSet: true, ...(lv === '1re' ? { voie: 'G', mspe: true } : {}), ...o });
  L.state = p => p.evaluate(() => JSON.parse(localStorage.getItem('plume-proto-v1')));
  L.run = (p, code) => p.evaluate(c => window.__T('(()=>{' + c + '})()'), code);
  L.go = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(200); };
  L.parent = async (p, code = '1379') => { await L.go(p, '#parent'); await p.click('#openGate'); await p.fill('#gateCode', code); await p.waitForTimeout(300); };
  return L; };
