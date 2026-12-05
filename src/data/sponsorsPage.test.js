import { describe, expect, it } from 'vitest';
import {
  buildSponsorRows, buildSponsorsCsv, contactLinks, filterSponsors, sortSponsors, sponsorTotals,
} from './sponsors';

const data = {
  sponsors: {
    s1: { name: 'Bar Praia', active: true },
    s2: { name: 'Água Viva', active: true },
    s3: { name: 'Zeta Lda', active: false },
  },
  sponsorPrivate: {
    s1: { contactName: 'Rosa', contactPhone: '84 123 4567', sector: 'Bebidas' },
    s2: { contactEmail: 'geral@agua.co.mz' },
  },
  challenges: {
    c1: { sponsorId: 's1', status: 'active', totalParticipants: 10, totalVotes: 40 },
    c2: { sponsorId: 's1', status: 'completed', totalParticipants: 5, totalVotes: 9 },
    c3: { sponsorId: 's2', status: 'completed', totalParticipants: 30, totalVotes: 90 },
  },
  challengeDeals: {
    c1: { amountMzn: 5000, paymentStatus: 'pending' },
    c2: { amountMzn: 3000, paymentStatus: 'paid' },
    c3: { amountMzn: 8000, paymentStatus: 'paid' },
  },
};
const rows = buildSponsorRows(data);
const ids = (list) => list.map((r) => r.id);

describe('página de marcas', () => {
  it('filtra por estado, pagamentos e pesquisa nos contactos', () => {
    expect(ids(filterSponsors(rows, { status: 'active' }))).toEqual(['s1', 's2']);
    expect(ids(filterSponsors(rows, { status: 'inactive' }))).toEqual(['s3']);
    expect(ids(filterSponsors(rows, { status: 'pending' }))).toEqual(['s1']);
    expect(ids(filterSponsors(rows, { status: 'noChallenges' }))).toEqual(['s3']);
    expect(ids(filterSponsors(rows, { search: 'rosa' }))).toEqual(['s1']);
    expect(ids(filterSponsors(rows, { search: 'bebidas' }))).toEqual(['s1']);
  });

  it('ordena com as inactivas no fim', () => {
    expect(ids(sortSponsors(rows, 'name'))).toEqual(['s2', 's1', 's3']);
    expect(ids(sortSponsors(rows, 'received'))).toEqual(['s2', 's1', 's3']);
    expect(ids(sortSponsors(rows, 'pending'))).toEqual(['s1', 's2', 's3']);
    expect(ids(sortSponsors(rows, 'challenges'))).toEqual(['s1', 's2', 's3']);
  });

  it('soma os totais', () => {
    expect(sponsorTotals(rows)).toEqual({
      total: 3, active: 2, receivedMzn: 11000, pendingMzn: 5000, pendingSponsors: 1, challenges: 3,
    });
  });

  it('cria ligações de telefone e WhatsApp', () => {
    expect(contactLinks('84 123 4567')).toEqual({ tel: 'tel:+258841234567', whatsapp: 'https://wa.me/258841234567' });
    expect(contactLinks('+258 87 000 1111').whatsapp).toBe('https://wa.me/258870001111');
    expect(contactLinks('00351912345678').whatsapp).toBe('https://wa.me/351912345678');
    expect(contactLinks('')).toBeNull();
  });

  it('exporta CSV com contactos e valores', () => {
    const lines = buildSponsorsCsv(rows).split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[1]).toContain('s1;Bar Praia;Activa;;;Bebidas;;Rosa;84 123 4567;;;2;1;15;49;3000;5000;');
  });
});
