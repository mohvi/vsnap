// App Check na porta de participar e votar (api/challenge-action.js).
//
// A app verdadeira (Play Store, Play Integrity) envia X-Firebase-AppCheck.
// APP_CHECK_MODE na Vercel: "monitor" (por omissão: só regista no log),
// "enforce" (recusa pedidos sem token válido) ou "off". Passa a "enforce"
// quando quase toda a gente tiver a versão da app com App Check.
//
// O limite de uma conta por telemóvel (X-Device-Id) é aplicado no backend
// (mpesa_api_votasnap/security.js), dentro da mesma transacção do voto; aqui
// só se reencaminham os cabeçalhos.

const MODES = new Set(['off', 'monitor', 'enforce']);
const FORWARD = ['x-firebase-appcheck', 'x-device-id'];
const SAFE_HEADER = /^[A-Za-z0-9._-]{1,4096}$/;

function appCheckMode(env = process.env) {
  const mode = String(env.APP_CHECK_MODE || 'monitor').toLowerCase();
  return MODES.has(mode) ? mode : 'monitor';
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

// Cabeçalhos de segurança a passar ao backend (só valores com formato válido).
function forwardHeaders(headers = {}) {
  const out = {};
  for (const name of FORWARD) {
    const value = headers[name];
    if (typeof value === 'string' && SAFE_HEADER.test(value)) out[name] = value;
  }
  return out;
}

module.exports = { appCheckMode, checkAppCheck, forwardHeaders };
