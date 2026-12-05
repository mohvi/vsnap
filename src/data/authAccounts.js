import { toCsv } from '../utils/csv';

// Contas do Firebase Auth cruzadas com os perfis da app (/users).
// As contas antigas entravam com Google; hoje a app usa o número de telefone.

export const PROVIDER_LABELS = {
  'google.com': 'Google',
  phone: 'Telefone',
  password: 'Email e palavra-passe',
  'apple.com': 'Apple',
  'facebook.com': 'Facebook',
};

export const providerLabel = (id) => PROVIDER_LABELS[id] || id;

export const isGoogle = (a) => a.providers?.includes('google.com');

export const ACCOUNT_FILTERS = {
  all: 'Todas as contas',
  google: 'Google (antigas)',
  phone: 'Telefone',
  noProfile: 'Sem perfil na app',
  withProfile: 'Com perfil na app',
  disabled: 'Desactivadas',
};

export const ACCOUNT_SORTS = {
  recent: 'Criadas recentemente',
  oldest: 'Mais antigas',
  lastSignIn: 'Último login',
};

// Junta a informação do perfil a cada conta e conta os casos que interessam.
export function classifyAccounts(accounts = [], users = {}) {
  const authUids = new Set();
  const rows = accounts.map((a) => {
    authUids.add(a.uid);
    const profile = users[a.uid] || null;
    return { ...a, profile, hasProfile: !!profile };
  });
  const orphanProfiles = Object.entries(users)
    .filter(([uid, u]) => !authUids.has(uid) && !u?.isFake)
    .map(([uid, u]) => ({ uid, ...u }));
  return {
    rows,
    orphanProfiles,
    counts: {
      total: rows.length,
      google: rows.filter(isGoogle).length,
      googleNoProfile: rows.filter((a) => isGoogle(a) && !a.hasProfile).length,
      noProfile: rows.filter((a) => !a.hasProfile).length,
      disabled: rows.filter((a) => a.disabled).length,
      orphanProfiles: orphanProfiles.length,
    },
  };
}

export function filterAccounts(rows, { search = '', filter = 'all' }) {
  const q = search.trim().toLowerCase();
  return rows.filter((a) => {
    const matchesFilter = filter === 'all'
      || (filter === 'google' && isGoogle(a))
      || (filter === 'phone' && a.providers?.includes('phone'))
      || (filter === 'noProfile' && !a.hasProfile)
      || (filter === 'withProfile' && a.hasProfile)
      || (filter === 'disabled' && a.disabled);
    const matchesSearch = !q
      || a.uid === search.trim()
      || a.email?.toLowerCase().includes(q)
      || a.phone?.includes(q)
      || a.name?.toLowerCase().includes(q)
      || a.profile?.username?.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });
}

export function sortAccounts(rows, sort) {
  const by = {
    recent: (a) => -(a.createdAt || 0),
    oldest: (a) => a.createdAt || Infinity,
    lastSignIn: (a) => -(a.lastSignInAt || 0),
  }[sort] || ((a) => -(a.createdAt || 0));
  return [...rows].sort((a, b) => by(a) - by(b));
}

// Pode ser apagada aqui: sem perfil (nada na app a apagar junto) e não admin.
export const canDeleteAccount = (a, myUid) => !!a && !a.hasProfile && !a.admin && a.uid !== myUid;

// Emails únicos das contas, para contactar quem ainda não passou para o telefone.
export function accountEmails(rows) {
  return [...new Set(rows.map((a) => a.email).filter(Boolean))];
}

const isoDate = (ts) => (ts ? new Date(ts).toISOString().slice(0, 10) : '');

export function buildAccountsCsv(rows) {
  return toCsv([
    ['ID', 'Nome', 'Email', 'Telefone', 'Forma de entrada', 'Perfil na app', 'Username', 'Criada em', 'Último login', 'Desactivada'],
    ...rows.map((a) => [
      a.uid, a.name || '', a.email || '', a.phone || '', (a.providers || []).map(providerLabel).join(' + '),
      a.hasProfile ? 'Sim' : 'Não', a.profile?.username || '', isoDate(a.createdAt), isoDate(a.lastSignInAt),
      a.disabled ? 'Sim' : 'Não',
    ]),
  ]);
}
