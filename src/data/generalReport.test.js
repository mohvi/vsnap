import { describe, expect, it } from 'vitest';
import { buildGeneralReport, resolvePeriod } from './generalReport';

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date(2026, 11, 5, 12).getTime();
const period = { start: NOW - 10 * DAY, end: NOW };

const data = {
  users: {
    ana: { province: 'MPM', createdAt: NOW - 2 * DAY, banned: false },
    rui: { province: 'MPM', createdAt: NOW - 100 * DAY, bannedAt: NOW - DAY, banned: true, warnings: { w: { createdAt: NOW - DAY } } },
    eva: { province: 'NMP', createdAt: NOW - 50 * DAY },
    mock: { createdAt: NOW - DAY, isFake: true },
    futuro: { createdAt: NOW + DAY },
  },
  challenges: {
    c1: { title: 'Pôr do sol', createdAt: NOW - 3 * DAY, status: 'active', sponsorId: 's1', type: 'sponsored' },
    c2: { title: 'Antigo', createdAt: NOW - 60 * DAY, status: 'completed', confirmedAt: NOW - 5 * DAY },
  },
  entries: {
    c1: { e1: { userId: 'ana', createdAt: NOW - DAY }, e2: { userId: 'rui', createdAt: NOW - 2 * DAY } },
    c2: { e3: { userId: 'eva', createdAt: NOW - 59 * DAY } },
  },
  votes: { c1: { eva: { votedAt: NOW - DAY }, ana: { votedAt: NOW - 30 * DAY } } },
  reports: {
    r1: { createdAt: NOW - DAY, status: 'pending' },
    r2: { createdAt: NOW - 20 * DAY, status: 'removed', resolvedAt: NOW - 2 * DAY },
  },
  sponsors: { s1: { name: 'Marca X', active: true }, s2: { name: 'Parada', active: false } },
  challengeDeals: {
    c1: { amountMzn: 5000, paymentStatus: 'paid', paidAt: NOW - DAY },
    c2: { amountMzn: 2000, paymentStatus: 'pending' },
  },
  prizeDeliveries: { c2: { 1: { status: 'delivered', deliveredAt: NOW - DAY }, 2: { status: 'pending' } } },
  snapsHistory: { ana: { t1: { amount: 5, createdAt: NOW - DAY }, t2: { amount: -3, createdAt: NOW - DAY } } },
  userDemographics: { ana: { birthDate: '2004-01-01' } },
};

describe('buildGeneralReport', () => {
  const r = buildGeneralReport(data, period, NOW);

  it('conta utilizadores reais até ao fim do período', () => {
    expect(r.users).toMatchObject({ total: 3, new: 1, banned: 1 });
    expect(r.users.provinces[0]).toMatchObject({ code: 'MPM', total: 2, new: 1 });
    expect(r.users.active).toBe(3);
    expect(r.users.ages.known).toBe(1);
  });

  it('conta só a actividade dentro do período', () => {
    expect(r.content).toMatchObject({ challengesCreated: 1, challengesActive: 1, entries: 2, votes: 1, participants: 2, voters: 1 });
    expect(r.content.topChallenges.map((c) => c.title)).toEqual(['Pôr do sol']);
    expect(r.content.topChallenges[0].sponsor).toBe('Marca X');
  });

  it('soma receitas, prémios, moderação e Snaps', () => {
    expect(r.business).toMatchObject({ activeSponsors: 1, receivedMzn: 5000, pendingMzn: 2000, pendingCount: 1, sponsoredChallenges: 1 });
    expect(r.business.bySponsor).toEqual([{ id: 's1', name: 'Marca X', amount: 5000, challenges: 1 }]);
    expect(r.prizes).toEqual({ winnersConfirmed: 1, delivered: 1, pending: 1 });
    expect(r.moderation).toEqual({ reports: 1, resolved: 1, removed: 1, pendingNow: 1, bans: 1, warnings: 1 });
    expect(r.snapsGiven).toBe(5);
  });
});

describe('resolvePeriod', () => {
  it('calcula os períodos fixos e o mês passado', () => {
    expect(resolvePeriod('7', {}, NOW).end).toBe(NOW);
    expect(new Date(resolvePeriod('lastMonth', {}, NOW).start).getMonth()).toBe(10);
    expect(new Date(resolvePeriod('lastMonth', {}, NOW).end).getDate()).toBe(30);
    expect(new Date(resolvePeriod('year', {}, NOW).start).getMonth()).toBe(0);
  });

  it('aceita datas à escolha e volta aos 30 dias se forem inválidas', () => {
    const p = resolvePeriod('custom', { from: '2026-11-01', to: '2026-11-30' }, NOW);
    expect(new Date(p.start).getDate()).toBe(1);
    expect(new Date(p.end).getDate()).toBe(30);
    const bad = resolvePeriod('custom', { from: '2026-12-01', to: '2026-11-01' }, NOW);
    expect(Math.round((bad.end - bad.start) / DAY)).toBe(30);
  });
});
