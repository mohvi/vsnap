// Dados da página inicial: desafios públicos lidos pela API REST da Realtime
// Database (sem o SDK do Firebase, para a página abrir rápido em telemóveis).

const DB_URL = (import.meta.env.REACT_APP_FIREBASE_DATABASE_URL || 'https://votasnap-default-rtdb.firebaseio.com').replace(/\/$/, '');

function startsAt(c) {
  return Number.isFinite(c?.startsAt) ? c.startsAt : (c?.createdAt ?? 0);
}

export function isOpen(c, now = Date.now()) {
  return !!c && c.status === 'active' && startsAt(c) <= now && Number.isFinite(c.endsAt) && c.endsAt > now;
}

export function isUpcoming(c, now = Date.now()) {
  return !!c && c.status === 'active' && startsAt(c) > now;
}

// Prémio do 1.º lugar (desafios antigos só têm `prize`).
export function firstPrize(c) {
  if (Array.isArray(c?.prizes) && c.prizes.filter(Boolean).length) return c.prizes.filter(Boolean)[0];
  return c?.prize || '';
}

// "Faltam 3 dias", "Termina hoje"...
export function timeLeftLabel(endsAt, now = Date.now()) {
  const ms = endsAt - now;
  if (!Number.isFinite(ms) || ms <= 0) return 'Terminado';
  const hours = Math.floor(ms / 3_600_000);
  if (hours < 24) return hours <= 1 ? 'Termina já' : `Faltam ${hours} horas`;
  const days = Math.ceil(ms / 86_400_000);
  return days === 1 ? 'Falta 1 dia' : `Faltam ${days} dias`;
}

// Lista ordenada para a página: abertos (fecham primeiro à frente), depois em breve.
export function shapeChallenges(raw, now = Date.now()) {
  const list = Object.entries(raw || {})
    .filter(([, c]) => c && c.status !== 'cancelled' && c.title)
    .map(([id, c]) => ({ ...c, id }));
  const open = list.filter(c => isOpen(c, now)).sort((a, b) => a.endsAt - b.endsAt);
  const soon = list.filter(c => isUpcoming(c, now)).sort((a, b) => startsAt(a) - startsAt(b));
  const covers = list
    .filter(c => typeof c.coverImage === 'string' && /^https:\/\//.test(c.coverImage))
    .sort((a, b) => (b.endsAt || 0) - (a.endsAt || 0))
    .map(c => ({ id: c.id, src: c.coverImage, title: c.title }));
  return { open, soon, covers };
}

export async function fetchHomeChallenges(signal) {
  const url = `${DB_URL}/challenges.json?orderBy=${encodeURIComponent('"endsAt"')}&limitToLast=30`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return shapeChallenges(await res.json());
}
