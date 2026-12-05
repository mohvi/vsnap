import { toCsv } from '../utils/csv';
import { computeSponsorSummary, toList } from './metrics';

// Funções puras da página de marcas: linhas com resumo e contacto, filtros,
// ordenação, totais, ligações de contacto e exportação.

export const SPONSOR_FILTERS = {
  all: 'Todas as marcas',
  active: 'Activas',
  inactive: 'Inactivas',
  pending: 'Com pagamentos por receber',
  noChallenges: 'Sem desafios',
};

export const SPONSOR_SORTS = {
  name: 'Nome (A–Z)',
  received: 'Mais receita',
  pending: 'Mais por receber',
  challenges: 'Mais desafios',
  participants: 'Mais participantes',
};

export function buildSponsorRows({ sponsors = {}, sponsorPrivate = {}, challenges = {}, challengeDeals = {} }) {
  return toList(sponsors).map((s) => ({
    ...s,
    inactive: s.active === false,
    contact: sponsorPrivate[s.id] || {},
    summary: computeSponsorSummary(s.id, challenges, challengeDeals),
  }));
}

export function filterSponsors(rows, { search = '', status = 'all' } = {}) {
  const q = search.trim().toLowerCase();
  return rows.filter((r) => {
    const text = [r.name, r.contact.contactName, r.contact.legalName, r.contact.sector, r.contact.contactEmail]
      .filter(Boolean).join(' ').toLowerCase();
    if (q && !text.includes(q)) return false;
    if (status === 'active') return !r.inactive;
    if (status === 'inactive') return r.inactive;
    if (status === 'pending') return r.summary.dealsPendingMzn > 0;
    if (status === 'noChallenges') return r.summary.challengesCount === 0;
    return true;
  });
}

export function sortSponsors(rows, sort = 'name') {
  const byName = (a, b) => (a.name || '').localeCompare(b.name || '');
  const key = {
    received: (r) => r.summary.dealsReceivedMzn,
    pending: (r) => r.summary.dealsPendingMzn,
    challenges: (r) => r.summary.challengesCount,
    participants: (r) => r.summary.participants,
  }[sort];
  // Inactivas sempre no fim; dentro de cada grupo, pelo critério escolhido.
  return [...rows].sort((a, b) => (a.inactive - b.inactive) || (key ? key(b) - key(a) : 0) || byName(a, b));
}

export function sponsorTotals(rows) {
  return rows.reduce((t, r) => ({
    total: t.total + 1,
    active: t.active + (r.inactive ? 0 : 1),
    receivedMzn: t.receivedMzn + r.summary.dealsReceivedMzn,
    pendingMzn: t.pendingMzn + r.summary.dealsPendingMzn,
    pendingSponsors: t.pendingSponsors + (r.summary.dealsPendingMzn > 0 ? 1 : 0),
    challenges: t.challenges + r.summary.challengesCount,
  }), { total: 0, active: 0, receivedMzn: 0, pendingMzn: 0, pendingSponsors: 0, challenges: 0 });
}

// Ligações para ligar e abrir o WhatsApp. Números de 9 dígitos começados
// por 8 são moçambicanos e levam o indicativo 258.
export function contactLinks(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 8) return null;
  const intl = digits.length === 9 && digits.startsWith('8') ? `258${digits}` : digits.replace(/^00/, '');
  return { tel: `tel:+${intl}`, whatsapp: `https://wa.me/${intl}` };
}

export function buildSponsorsCsv(rows) {
  return toCsv([
    ['ID', 'Marca', 'Estado', 'Razão social', 'NUIT', 'Sector', 'Morada', 'Contacto', 'Telefone', 'Email', 'Site',
      'Desafios', 'Desafios activos', 'Participantes', 'Votos', 'Recebido (MZN)', 'Por receber (MZN)', 'Notas'],
    ...rows.map((r) => [
      r.id, r.name || '', r.inactive ? 'Inactiva' : 'Activa', r.contact.legalName || '', r.contact.nuit || '',
      r.contact.sector || '', r.contact.address || '', r.contact.contactName || '', r.contact.contactPhone || '',
      r.contact.contactEmail || '', r.website || '', r.summary.challengesCount, r.summary.activeCount,
      r.summary.participants, r.summary.votes, r.summary.dealsReceivedMzn, r.summary.dealsPendingMzn,
      r.contact.notes || '',
    ]),
  ]);
}
