import { describe, expect, it } from 'vitest';
import { buildUserIndex, buildUsersCsv, filterUsers, summarizeUsers } from './users';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 2, 12);

const users = {
  ana: { name: 'Ana', createdAt: NOW - 3 * DAY },
  rui: { name: 'Rui', createdAt: NOW - 20 * DAY, banned: true },
  eva: { name: 'Eva', createdAt: NOW - 200 * DAY },
  bot: { name: 'Bot', createdAt: NOW - DAY, isFake: true },
};
const demographics = {
  ana: { birthDate: '2006-01-10', interests: { moda: true, musica: true } }, // 20 anos
  rui: { birthDate: '1990-05-01', interests: { desporto: true, moda: false } }, // 36 anos
};
const entries = { c1: { e1: { userId: 'eva', createdAt: NOW - 2 * DAY } } };
const list = Object.entries(users).map(([uid, u]) => ({ ...u, uid }));
const index = buildUserIndex({ users, entries });
const ids = (rows) => rows.map((u) => u.uid);
const filter = (f) => ids(filterUsers(list, f, index, NOW, demographics));

describe('filtros por idade, interesse e registo', () => {
  it('filtra por faixa etária e por quem não indicou idade', () => {
    expect(filter({ age: '18–24' })).toEqual(['ana']);
    expect(filter({ age: '35–44' })).toEqual(['rui']);
    expect(filter({ age: 'unknown' })).toEqual(['eva', 'bot']);
  });

  it('filtra por interesse (só os marcados a true)', () => {
    expect(filter({ interest: 'moda' })).toEqual(['ana']);
    expect(filter({ interest: 'none' })).toEqual(['eva', 'bot']);
  });

  it('filtra pela data de registo', () => {
    expect(filter({ signup: '7d' })).toEqual(['ana', 'bot']);
    expect(filter({ signup: '30d' })).toEqual(['ana', 'rui', 'bot']);
    expect(filter({ signup: 'older' })).toEqual(['eva']);
  });
});

describe('resumo e CSV', () => {
  it('resume sem contar contas fake', () => {
    expect(summarizeUsers(list, index, demographics, NOW)).toEqual({
      total: 3, new7: 1, new30: 2, active7: 2, banned: 1, withAge: 2,
    });
  });

  it('exporta idade, faixa e interesses', () => {
    const lines = buildUsersCsv(list, index, demographics, NOW).split('\r\n');
    expect(lines[0]).toContain('Idade;Faixa etária;Interesses');
    expect(lines[1].endsWith(';20;18–24;Moda, Música') || lines[1].endsWith(';20;18–24;Música, Moda')).toBe(true);
    expect(lines[3].endsWith(';;;')).toBe(true);
  });
});
