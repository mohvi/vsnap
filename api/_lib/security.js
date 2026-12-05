// Protecções contra contas falsas e bots na porta de participar e votar.
//
// 1. App Check: a app verdadeira (Play Store) envia X-Firebase-AppCheck.
//    APP_CHECK_MODE na Vercel: "off", "monitor" (por omissão: só regista no log)
//    ou "enforce" (recusa pedidos sem token válido). Passa a "enforce" quando
//    quase toda a gente já tiver a versão da app com App Check.
// 2. Telemóvel: a app envia X-Device-Id (Android ID). Guardamos só um hash.
//    Num desafio, cada telemóvel vota e participa com uma só conta.
//    DEVICE_LIMIT=off na Vercel desliga este limite (o registo continua).
//    Contas no mesmo telemóvel ficam sinalizadas como risco no painel.
const crypto = require('node:crypto');

const DEVICE_RE = /^[A-Za-z0-9_-]{4,128}$/;
const MODES = new Set(['off', 'monitor', 'enforce']);

function appCheckMode(env = process.env) {
  const mode = String(env.APP_CHECK_MODE || 'monitor').toLowerCase();
  return MODES.has(mode) ? mode : 'monitor';
}

const deviceLimitOn = (env = process.env) => String(env.DEVICE_LIMIT || 'on').toLowerCase() !== 'off';

// Hash do ID do telemóvel (não guardamos o ID verdadeiro).
function deviceKey(raw, salt = process.env.DEVICE_SALT || 'votasnap-device') {
  const id = String(raw || '').trim();
  if (!DEVICE_RE.test(id)) return null;
  return crypto.createHash('sha256').update(`${salt}:${id}`).digest('hex').slice(0, 32);
}

// { ok, reason }. Em "monitor" nunca recusa; só diz o que encontrou.
async function checkAppCheck(token, verify, mode = appCheckMode()) {
  if (mode === 'off') return { ok: true, reason: 'off' };
  if (!token) return { ok: mode !== 'enforce', reason: 'missing' };
  try {
    await verify(token);
    return { ok: true, reason: 'valid' };
  } catch {
    return { ok: mode !== 'enforce', reason: 'invalid' };
  }
}

// Outra conta já usou este telemóvel para a mesma acção neste desafio?
const deviceConflict = (record, uid) => !!record?.uid && record.uid !== uid;

const DEVICE_MESSAGES = {
  vote: 'Já votaram neste desafio com outra conta neste telemóvel. Cada telemóvel vota com uma só conta.',
  submit: 'Já participaram neste desafio com outra conta neste telemóvel. Cada telemóvel participa com uma só conta.',
};

// Contas vistas no mesmo telemóvel (mais recentes primeiro, no máximo 20).
function sharedAccounts(accounts = {}) {
  return Object.entries(accounts || {})
    .sort(([, a], [, b]) => (b || 0) - (a || 0))
    .slice(0, 20)
    .map(([uid]) => uid);
}

// Regista a conta no telemóvel e sinaliza todas as contas se houver mais de uma.
async function recordDevice(db, key, uid, now = Date.now()) {
  const ref = db.ref(`deviceAccounts/${key}`);
  await ref.child(uid).set(now);
  const uids = sharedAccounts((await ref.get()).val());
  if (uids.length < 2) return uids;
  const updates = {};
  uids.forEach((u) => {
    updates[`users/${u}/riskFlags/sharedDevice`] = true;
    updates[`users/${u}/riskFlags/sharedDeviceUids`] = uids.filter((x) => x !== u);
  });
  await db.ref().update(updates);
  return uids;
}

module.exports = {
  appCheckMode, deviceLimitOn, deviceKey, checkAppCheck, deviceConflict, DEVICE_MESSAGES, sharedAccounts, recordDevice,
};
