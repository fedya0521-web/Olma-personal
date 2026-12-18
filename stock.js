// Jonli qoldiq: ilova skanerlagan tovarning qoldig'ini TSD'dan shu zahoti so'raydi.
// Netlify -> Environment variables: TSD_LOGIN, TSD_PASSWORD
const TSD = (process.env.TSD_URL || 'https://tsd.xalqretail.com').replace(/\/$/, '');
const DOC = 'https://firestore.googleapis.com/v1/projects/olma-exp/databases/(default)/documents/stock/g24';
let G = null, GT = 0, KEY = null, ST = null, KT = 0;
const J = (c, o) => ({ statusCode: c, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: JSON.stringify(o) });

async function guids() {                       // shtrixkod -> TSD guid (robot yozadi), 1 soat keshlanadi
  if (G && Date.now() - GT < 3600e3) return G;
  const r = await fetch(DOC);
  if (!r.ok) throw new Error('guid xaritasi o‘qilmadi: ' + r.status);
  const m = ((await r.json()).fields?.g?.mapValue?.fields) || {};
  G = {}; for (const k in m) G[k] = m[k].stringValue;
  GT = Date.now(); return G;
}
async function login() {
  const { TSD_LOGIN, TSD_PASSWORD } = process.env;
  if (!TSD_LOGIN || !TSD_PASSWORD) throw new Error('TSD_LOGIN/TSD_PASSWORD sozlanmagan');
  const r = await fetch(`${TSD}/api/checkAuth?user=${encodeURIComponent(TSD_LOGIN)}&password=${encodeURIComponent(TSD_PASSWORD)}`);
  const j = await r.json();
  if (!j.status) throw new Error('TSD kirish xato');
  KEY = j.data.apiKey; ST = j.data.storage; KT = Date.now();
}
const rests = async g => (await fetch(TSD + '/api/restsCheck', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ storage: ST, products: [{ product: g }] }) })).json();

exports.handler = async e => {
  const bc = String((e.queryStringParameters || {}).bc || '').replace(/\D/g, '');
  if (bc.length < 6 || bc.length > 20) return J(400, { ok: false, error: 'bc noto‘g‘ri' });
  try {
    const g = (await guids())[bc];
    if (!g) return J(200, { ok: true, known: false });
    if (!KEY || Date.now() - KT > 20 * 60e3) await login();
    let j = await rests(g);
    if (j.status === false) { await login(); j = await rests(g); }
    if (j.status === false) throw new Error(j.message || 'TSD xato');
    const p = ((j.data || {}).products || [])[0];
    return J(200, { ok: true, known: true, q: p ? (+p.quantity || 0) : 0, price: p ? p.price : null, t: Date.now() });
  } catch (er) { return J(502, { ok: false, error: String(er.message || er) }); }
};
