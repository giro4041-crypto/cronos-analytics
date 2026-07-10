const { Router } = require('express');
const { authMiddleware } = require('../../middleware/auth');
const { getPlan } = require('../../utils/plans');

const router = Router();

const MAX_RESULTS = 10000;
const dataStore = { crash: [], spaceman: [], aviator: [], double: [], bacbo: [] };
const sinaisGerados = new Set();

const APIS = {
  crash: '/api/crash',
  spaceman: '/api/spaceman',
  aviator: '/api/aviator',
  double: '/api/double',
  'bac-bo': '/api/bac-bo',
};

function fmtVal(r) { return parseFloat(r.result); }

function mergeData(existing, incoming) {
  const seen = new Set(existing.map(r => r.uuid));
  incoming.forEach(r => { if (!seen.has(r.uuid)) { existing.push(r); seen.add(r.uuid); } });
  existing.sort((a, b) => new Date(b.instant) - new Date(a.instant));
  if (existing.length > MAX_RESULTS) existing.length = MAX_RESULTS;
  return existing;
}

function gerarSinalSpace(game, r) {
  const v = fmtVal(r);
  if (v >= 2) return null;
  const dt = new Date(r.instant);
  const h = dt.getHours(), m = dt.getMinutes();
  const soma = v + (h + m / 100);
  let eh = Math.floor(soma) % 24;
  let em = Math.round((soma - Math.floor(soma)) * 100);
  if (em >= 60) { em -= 60; eh = (eh + 1) % 24; }
  const hp = String(eh).padStart(2, '0');
  const mp = String(em).padStart(2, '0');
  const principal = hp + ':' + mp;
  const rev = parseInt(mp.split('').reverse().join(''));
  const mpr = rev >= 60 ? mp : String(rev).padStart(2, '0');
  const reverso = hp + ':' + mpr;
  const alts = principal === reverso ? [principal] : [reverso];
  return { entrada: principal, alternativas: alts, previsao: '2.20x - 3.30x', base: { valor: r.result, hora: h, minuto: m }, uuid: r.uuid, game, criado: new Date().toISOString() };
}

function gerarSinalCrash(r1, r2) {
  const v1 = fmtVal(r1), v2 = fmtVal(r2);
  const soma = v1 + v2;
  let min = Math.round((soma - Math.floor(soma)) * 100) % 60;
  const dt = new Date(r1.instant);
  const h = dt.getHours();
  const hp = String(h).padStart(2, '0');
  const mp = String(min).padStart(2, '0');
  const principal = hp + ':' + mp;
  const rev = parseInt(mp.split('').reverse().join(''));
  const mpr = rev >= 60 ? mp : String(rev).padStart(2, '0');
  const reverso = hp + ':' + mpr;
  const alts = principal === reverso ? [principal] : [reverso];
  return { entrada: principal, alternativas: alts, previsao: '2.20x - 3.30x', base: { valor1: r1.result, valor2: r2.result, hora: h }, uuid: r1.uuid, game: 'crash', criado: new Date().toISOString() };
}

function gerarSinalBacBo(r) {
  if (r.type !== 'TIE') return null;
  const dt = new Date(r.instant);
  const h = dt.getHours(), m = dt.getMinutes(), s = dt.getSeconds();
  let soma = 0;
  const dig = String(h).padStart(2,'0') + String(m).padStart(2,'0') + String(s).padStart(2,'0');
  for (const ch of dig) if (ch !== '0') soma += parseInt(ch);
  const sumStr = String(soma);
  const formatted = parseFloat(sumStr[0] + '.' + soma);
  const original = h + parseFloat('.' + String(m).padStart(2,'0'));
  let val = formatted + original;
  let newHour = Math.floor(val);
  let newMin = Math.round((val - newHour) * 100);
  if (newMin > 59) {
    newMin = String(newMin).split('').reduce((a, ch) => a + parseInt(ch), 0);
  }
  const entrada = String(newHour).padStart(2,'0') + ':' + String(newMin).padStart(2,'0');
  return { entrada, alternativas: [entrada], previsao: 'TIE', base: { type: r.type, result: r.result, hora: h, minuto: m }, uuid: r.uuid, game: 'bacbo', criado: new Date().toISOString() };
}

function gerarSinalDouble(r1, r2) {
  const v1 = parseInt(r1.result, 10), v2 = parseInt(r2.result, 10);
  if (v1 < 1 || v1 > 7 || v2 < 1 || v2 > 7) return null;
  let min = parseInt(String(v1) + String(v2));
  if (min > 59) {
    min = String(min).split('').reduce((a, ch) => a + parseInt(ch), 0);
  }
  const dt = new Date(r1.instant);
  let h = dt.getHours();
  const m = dt.getMinutes();
  if (min <= m) h = (h + 1) % 24;
  const entrada = String(h).padStart(2, '0') + ':' + String(min).padStart(2, '0');
  return { entrada, alternativas: [entrada], previsao: 'VERMELHO', base: { valor1: r1.result, valor2: r2.result, hora: h, minuto: m }, uuid: r1.uuid, game: 'double', criado: new Date().toISOString() };
}

function detectarSinais() {
  const sinais = { crash: [], spaceman: [], aviator: [], double: [], bacbo: [] };
  ['spaceman', 'aviator'].forEach(game => {
    const d = dataStore[game];
    if (!d || d.length < 3) return;
    for (let i = 1; i < d.length - 1; i++) {
      const r = d[i], prev = d[i - 1], next = d[i + 1];
      const v = fmtVal(r), pv = fmtVal(prev), nv = fmtVal(next);
      if (v < 2 && pv >= 2 && nv >= 2 && !sinaisGerados.has(r.uuid)) {
        sinaisGerados.add(r.uuid);
        const s = gerarSinalSpace(game, r);
        if (s) sinais[game].push(s);
      }
    }
  });
  const dc = dataStore.crash;
  if (dc && dc.length >= 2) {
    for (let i = 0; i < dc.length - 1; i++) {
      const r1 = dc[i], r2 = dc[i + 1];
      const v1 = fmtVal(r1), v2 = fmtVal(r2);
      if (v1 < 2 && v2 < 2 && !sinaisGerados.has(r1.uuid)) {
        sinaisGerados.add(r1.uuid);
        const s = gerarSinalCrash(r1, r2);
        if (s) sinais.crash.push(s);
      }
    }
  }
  const dd = dataStore.double;
  if (dd && dd.length >= 2) {
    for (let i = 0; i < dd.length - 1; i++) {
      const r1 = dd[i], r2 = dd[i + 1];
      const v1 = parseInt(r1.result, 10), v2 = parseInt(r2.result, 10);
      if (v1 >= 1 && v1 <= 7 && v2 >= 1 && v2 <= 7 && !sinaisGerados.has(r1.uuid)) {
        sinaisGerados.add(r1.uuid);
        const s = gerarSinalDouble(r1, r2);
        if (s) sinais.double.push(s);
      }
    }
  }
  const db = dataStore.bacbo;
  if (db && db.length) {
    for (let i = 0; i < db.length; i++) {
      const r = db[i];
      if (r.type === 'TIE' && !sinaisGerados.has(r.uuid)) {
        sinaisGerados.add(r.uuid);
        const s = gerarSinalBacBo(r);
        if (s) sinais.bacbo.push(s);
      }
    }
  }
  return sinais;
}

router.get('/live', async (req, res) => {
  const endpoints = ['crash', 'spaceman', 'aviator', 'double', 'bac-bo'];
  const baseUrl = `http://localhost:${process.env.PORT || 3000}`;
  try {
    const results = await Promise.all(
      endpoints.map(e => fetch(`${baseUrl}/api/${e}`, { cache: 'no-store' }).then(r => r.ok ? r.json() : []))
    );
    ['crash', 'spaceman', 'aviator', 'double', 'bacbo'].forEach((g, i) => {
      if (results[i] && results[i].length) dataStore[g] = mergeData(dataStore[g], results[i]);
    });
    const sinais = detectarSinais();
    res.json({ data: dataStore, sinais });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
