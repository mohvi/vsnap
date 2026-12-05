import { DAY_MS } from '../config';
import { provinceName } from '../utils/provinces';
import { ageBreakdown } from './audience';
import { buildUserIndex } from './users';

// Relatório geral da VotaSnap num período (para imprimir ou guardar em PDF).
// Funções puras: recebem os nós já carregados pelo painel.

const startOfDay = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); };
const endOfDay = (ts) => { const d = new Date(ts); d.setHours(23, 59, 59, 999); return d.getTime(); };

export const REPORT_PERIODS = {
  '7': 'Últimos 7 dias',
  '30': 'Últimos 30 dias',
  '90': 'Últimos 90 dias',
  month: 'Este mês',
  lastMonth: 'Mês passado',
  year: 'Este ano',
  custom: 'Datas à escolha',
};

// Período a partir da escolha do ecrã. `from`/`to` são datas AAAA-MM-DD (custom).
export function resolvePeriod(choice, { from, to } = {}, now = Date.now()) {
  const d = new Date(now);
  if (choice === 'month') return { start: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), end: now };
  if (choice === 'lastMonth') {
    return { start: new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), end: new Date(d.getFullYear(), d.getMonth(), 1).getTime() - 1 };
  }
  if (choice === 'year') return { start: new Date(d.getFullYear(), 0, 1).getTime(), end: now };
  if (choice === 'custom') {
    const parse = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(s || '') ? new Date(`${s}T12:00:00`).getTime() : null);
    const start = parse(from);
    const end = parse(to);
    if (start && end && start <= end) return { start: startOfDay(start), end: Math.min(endOfDay(end), now) };
  }
  const days = Number(choice) > 0 ? Number(choice) : 30;
  return { start: startOfDay(now) - (days - 1) * DAY_MS, end: now };
}

const paidAt = (deal) => deal?.paidAt || (deal?.paymentStatus === 'paid' ? deal.updatedAt : null);

export function buildGeneralReport({
  users = {}, challenges = {}, entries = {}, votes = {}, reports = {}, sponsors = {}, challengeDeals = {},
  prizeDeliveries = {}, snapsHistory = {}, userDemographics = {},
}, { start, end }, now = Date.now()) {
  const inPeriod = (ts) => !!ts && ts >= start && ts <= end;
  const realUsers = Object.entries(users).filter(([, u]) => !u?.isFake);
  const index = buildUserIndex({ users, entries, votes, reports });

  // ── Utilizadores ──
  const existing = realUsers.filter(([, u]) => !u.createdAt || u.createdAt <= end);
  const newUsers = realUsers.filter(([, u]) => inPeriod(u.createdAt));
  const activeUids = existing.filter(([uid]) => inPeriod(index[uid]?.lastActiveAt)).map(([uid]) => uid);

  const provinces = {};
  existing.forEach(([, u]) => {
    const key = u.province || '—';
    provinces[key] = provinces[key] || { code: key, name: u.province ? provinceName(u.province) : 'Sem província', total: 0, new: 0 };
    provinces[key].total += 1;
    if (inPeriod(u.createdAt)) provinces[key].new += 1;
  });

  // ── Desafios, publicações e votos ──
  const entriesIn = {};
  const participantsIn = new Set();
  let entriesCount = 0;
  Object.entries(entries).forEach(([cid, list]) => {
    Object.values(list || {}).forEach((e) => {
      if (!inPeriod(e?.createdAt)) return;
      entriesCount += 1;
      entriesIn[cid] = (entriesIn[cid] || 0) + 1;
      if (e.userId) participantsIn.add(e.userId);
    });
  });
  const votesIn = {};
  const votersIn = new Set();
  let votesCount = 0;
  Object.entries(votes).forEach(([cid, list]) => {
    Object.entries(list || {}).forEach(([uid, v]) => {
      if (!inPeriod(v?.votedAt)) return;
      votesCount += 1;
      votesIn[cid] = (votesIn[cid] || 0) + 1;
      votersIn.add(uid);
    });
  });

  const challengeList = Object.entries(challenges).map(([id, c]) => ({ id, ...c }));
  const touched = challengeList.filter((c) => inPeriod(c.createdAt) || entriesIn[c.id] || votesIn[c.id]);
  const topChallenges = touched
    .map((c) => ({
      id: c.id,
      title: c.title || 'Sem título',
      sponsor: c.sponsorId ? sponsors[c.sponsorId]?.name || c.sponsorName || '—' : 'VotaSnap',
      status: c.status,
      entries: entriesIn[c.id] || 0,
      votes: votesIn[c.id] || 0,
    }))
    .sort((a, b) => b.votes + b.entries - (a.votes + a.entries))
    .slice(0, 10);

  // ── Marcas e receitas (MZN) ──
  const dealList = Object.entries(challengeDeals).filter(([, d]) => d && Number(d.amountMzn) > 0);
  const received = dealList.filter(([, d]) => d.paymentStatus === 'paid' && inPeriod(paidAt(d)));
  const pending = dealList.filter(([, d]) => d.paymentStatus !== 'paid');
  const sum = (list) => list.reduce((s, [, d]) => s + Number(d.amountMzn), 0);
  const bySponsor = {};
  received.forEach(([cid, d]) => {
    const sid = challenges[cid]?.sponsorId || '—';
    bySponsor[sid] = bySponsor[sid] || { id: sid, name: sponsors[sid]?.name || 'Sem marca', amount: 0, challenges: 0 };
    bySponsor[sid].amount += Number(d.amountMzn);
    bySponsor[sid].challenges += 1;
  });
  const sponsoredInPeriod = touched.filter((c) => c.type === 'sponsored' || c.sponsorId);

  // ── Prémios ──
  let delivered = 0;
  let prizesPending = 0;
  Object.values(prizeDeliveries).forEach((byPlace) => Object.values(byPlace || {}).forEach((p) => {
    if (p?.status === 'delivered' && inPeriod(p.deliveredAt)) delivered += 1;
    if (p?.status === 'pending') prizesPending += 1;
  }));
  const winnersConfirmed = challengeList.filter((c) => c.status === 'completed' && inPeriod(c.confirmedAt || c.processedAt)).length;

  // ── Moderação ──
  const reportList = Object.values(reports);
  const bans = realUsers.filter(([, u]) => inPeriod(u.bannedAt)).length;
  const warnings = realUsers.reduce((n, [, u]) => n + Object.values(u.warnings || {}).filter((w) => inPeriod(w?.createdAt)).length, 0);

  // ── Snaps (moeda interna) ──
  let snapsGiven = 0;
  Object.values(snapsHistory).forEach((txs) => Object.values(txs || {}).forEach((tx) => {
    const at = tx?.createdAt || tx?.timestamp;
    if (inPeriod(at) && Number(tx.amount) > 0) snapsGiven += Number(tx.amount);
  }));

  return {
    period: { start, end, days: Math.max(1, Math.round((end - start) / DAY_MS)) },
    users: {
      total: existing.length,
      new: newUsers.length,
      active: activeUids.length,
      activeRate: existing.length ? activeUids.length / existing.length : 0,
      banned: existing.filter(([, u]) => u.banned).length,
      provinces: Object.values(provinces).sort((a, b) => b.total - a.total),
      ages: ageBreakdown(activeUids, userDemographics, now),
    },
    content: {
      challengesCreated: challengeList.filter((c) => inPeriod(c.createdAt)).length,
      challengesActive: challengeList.filter((c) => c.status === 'active').length,
      entries: entriesCount,
      votes: votesCount,
      participants: participantsIn.size,
      voters: votersIn.size,
      topChallenges,
    },
    business: {
      activeSponsors: Object.values(sponsors).filter((s) => s.active !== false).length,
      sponsoredChallenges: sponsoredInPeriod.length,
      receivedMzn: sum(received),
      pendingMzn: sum(pending),
      pendingCount: pending.length,
      bySponsor: Object.values(bySponsor).sort((a, b) => b.amount - a.amount),
    },
    prizes: { winnersConfirmed, delivered, pending: prizesPending },
    moderation: {
      reports: reportList.filter((r) => inPeriod(r?.createdAt)).length,
      resolved: reportList.filter((r) => inPeriod(r?.resolvedAt)).length,
      removed: reportList.filter((r) => r?.status === 'removed' && inPeriod(r.resolvedAt)).length,
      pendingNow: reportList.filter((r) => r?.status === 'pending').length,
      bans,
      warnings,
    },
    snapsGiven,
  };
}
