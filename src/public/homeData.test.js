import { describe, expect, it } from 'vitest';
import { firstPrize, shapeChallenges, timeLeftLabel } from './homeData';

const NOW = Date.UTC(2026, 11, 17, 10);
const H = 3_600_000;

describe('dados da página inicial', () => {
  it('separa abertos e em breve e ignora cancelados', () => {
    const { open, soon, covers } = shapeChallenges({
      a: { title: 'A', status: 'active', createdAt: NOW - H, endsAt: NOW + 48 * H, coverImage: 'https://x/a.jpg' },
      b: { title: 'B', status: 'active', createdAt: NOW - H, endsAt: NOW + 5 * H },
      c: { title: 'C', status: 'active', startsAt: NOW + 24 * H, endsAt: NOW + 72 * H },
      d: { title: 'D', status: 'cancelled', createdAt: NOW - H, endsAt: NOW + H, coverImage: 'https://x/d.jpg' },
      e: { title: 'E', status: 'completed', endsAt: NOW - H, coverImage: 'http://inseguro/e.jpg' },
    }, NOW);
    expect(open.map(c => c.id)).toEqual(['b', 'a']);
    expect(soon.map(c => c.id)).toEqual(['c']);
    expect(covers.map(c => c.id)).toEqual(['a']);
  });

  it('mostra o tempo que falta', () => {
    expect(timeLeftLabel(NOW + 30 * 60_000, NOW)).toBe('Termina já');
    expect(timeLeftLabel(NOW + 5 * H, NOW)).toBe('Faltam 5 horas');
    expect(timeLeftLabel(NOW + 25 * H, NOW)).toBe('Faltam 2 dias');
    expect(timeLeftLabel(NOW - H, NOW)).toBe('Terminado');
  });

  it('usa o prémio do 1.º lugar', () => {
    expect(firstPrize({ prizes: ['', 'Telemóvel'], prize: 'x' })).toBe('Telemóvel');
    expect(firstPrize({ prize: 'Jantar' })).toBe('Jantar');
  });
});
