// Contas do Firebase Authentication para o painel (só admins).
// A Realtime Database só tem os perfis (/users); as contas de acesso — incluindo
// as antigas, criadas com Google antes do login por telefone — só se vêem aqui.
//   GET  /api/admin-auth              → lista todas as contas
//   GET  /api/admin-auth?uid=…        → uma conta
//   POST /api/admin-auth?action=revoke  { uid }  → termina as sessões
//   POST /api/admin-auth?action=delete  { uid }  → apaga a conta (só sem perfil e não admin)
// O registo de auditoria é gravado pelo painel depois da resposta.
const { firebaseAdmin } = require('./_lib/admin');

const SAFE_ID = /^[A-Za-z0-9_-]{1,128}$/;
const MAX_ACCOUNTS = 50000;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
};

function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(req.body || '{}');
  } catch {
    return {};
  }
}

const time = (s) => (s ? Date.parse(s) || null : null);

// Só os campos de que o painel precisa (nada de hashes nem tokens).
function compact(u) {
  return {
    uid: u.uid,
    email: u.email || null,
    phone: u.phoneNumber || null,
    name: u.displayName || null,
    photo: u.photoURL || null,
    providers: (u.providerData || []).map((p) => p.providerId),
    createdAt: time(u.metadata?.creationTime),
    lastSignInAt: time(u.metadata?.lastSignInTime),
    lastActiveAt: time(u.metadata?.lastRefreshTime),
    disabled: !!u.disabled,
    admin: u.customClaims?.admin === true,
  };
}

async function requireAdmin(req, auth) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) throw new HttpError(401, 'Sessão em falta.');
  let decoded;
  try {
    decoded = await auth.verifyIdToken(header.slice(7));
  } catch {
    throw new HttpError(401, 'Sessão expirada. Volta a entrar.');
  }
  if (decoded.admin !== true) throw new HttpError(403, 'Sem permissão: a conta não é admin.');
  return decoded;
}

async function listAll(auth) {
  const accounts = [];
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    accounts.push(...page.users.map(compact));
    pageToken = page.pageToken;
  } while (pageToken && accounts.length < MAX_ACCOUNTS);
  return { accounts, truncated: !!pageToken };
}

module.exports = async (req, res) => {
  try {
    const { auth, db } = firebaseAdmin();
    const me = await requireAdmin(req, auth);

    if (req.method === 'GET') {
      const uid = req.query?.uid ? String(req.query.uid) : '';
      if (!uid) return json(res, 200, await listAll(auth));
      if (!SAFE_ID.test(uid)) throw new HttpError(400, 'ID inválido.');
      try {
        return json(res, 200, { account: compact(await auth.getUser(uid)) });
      } catch (err) {
        if (err.code === 'auth/user-not-found') return json(res, 200, { account: null });
        throw err;
      }
    }

    if (req.method !== 'POST') throw new HttpError(405, 'Método não permitido.');
    const action = String(req.query?.action || '');
    const uid = String(readBody(req).uid || '');
    if (!SAFE_ID.test(uid)) throw new HttpError(400, 'ID inválido.');
    if (uid === me.uid) throw new HttpError(400, 'Não podes fazer isto à tua própria conta.');

    if (action === 'revoke') {
      await auth.revokeRefreshTokens(uid);
      return json(res, 200, { ok: true });
    }

    if (action === 'delete') {
      const account = compact(await auth.getUser(uid));
      if (account.admin) throw new HttpError(409, 'Esta conta é de administrador e não pode ser apagada aqui.');
      const profile = await db.ref(`users/${uid}`).get();
      if (profile.exists()) {
        throw new HttpError(409, 'Esta conta tem perfil na app. Usa o pedido de eliminação de conta, para apagar também os dados.');
      }
      await auth.deleteUser(uid);
      return json(res, 200, { ok: true, account });
    }

    throw new HttpError(404, 'Operação desconhecida.');
  } catch (err) {
    if (err.code === 'auth/user-not-found') return json(res, 404, { error: 'Esta conta já não existe.' });
    if (!err.status) console.error('[admin-auth]', err);
    return json(res, err.status || 500, { error: err.status ? err.message : 'Erro ao falar com o Firebase Auth.' });
  }
};
