import { describe, expect, it } from 'vitest';
import {
  accountEmails, buildAccountsCsv, canDeleteAccount, classifyAccounts, filterAccounts, sortAccounts,
} from './authAccounts';

const accounts = [
  { uid: 'g1', email: 'velho@gmail.com', name: 'Velho', providers: ['google.com'], createdAt: 100, lastSignInAt: 500 },
  { uid: 'g2', email: 'ana@gmail.com', providers: ['google.com'], createdAt: 200, lastSignInAt: 300 },
  { uid: 'p1', phone: '+258840000001', providers: ['phone'], createdAt: 300, lastSignInAt: 900 },
  { uid: 'adm', email: 'admin@votasnap.com', providers: ['password'], createdAt: 50, admin: true },
  { uid: 'off', email: 'off@gmail.com', providers: ['google.com'], createdAt: 10, disabled: true },
];
const users = {
  g2: { username: 'ana' },
  p1: { username: 'rui' },
  semConta: { username: 'perdido' },
  fake: { username: 'mock', isFake: true },
};

describe('classifyAccounts', () => {
  const { rows, orphanProfiles, counts } = classifyAccounts(accounts, users);

  it('liga cada conta ao perfil da app', () => {
    expect(rows.find((a) => a.uid === 'g2').hasProfile).toBe(true);
    expect(rows.find((a) => a.uid === 'g1').hasProfile).toBe(false);
  });

  it('conta as contas Google antigas e os perfis sem conta (sem fakes)', () => {
    expect(counts).toEqual({ total: 5, google: 3, googleNoProfile: 2, noProfile: 3, disabled: 1, orphanProfiles: 1 });
    expect(orphanProfiles.map((u) => u.uid)).toEqual(['semConta']);
  });

  it('filtra e pesquisa por email, telefone ou username', () => {
    expect(filterAccounts(rows, { filter: 'google' }).map((a) => a.uid)).toEqual(['g1', 'g2', 'off']);
    expect(filterAccounts(rows, { filter: 'noProfile' }).map((a) => a.uid)).toEqual(['g1', 'adm', 'off']);
    expect(filterAccounts(rows, { search: 'VELHO@' }).map((a) => a.uid)).toEqual(['g1']);
    expect(filterAccounts(rows, { search: '84000' }).map((a) => a.uid)).toEqual(['p1']);
    expect(filterAccounts(rows, { search: 'ana' }).map((a) => a.uid)).toEqual(['g2']);
  });

  it('ordena por data de criação e último login', () => {
    expect(sortAccounts(rows, 'oldest').map((a) => a.uid)).toEqual(['off', 'adm', 'g1', 'g2', 'p1']);
    expect(sortAccounts(rows, 'lastSignIn')[0].uid).toBe('p1');
  });

  it('só deixa apagar contas sem perfil, que não sejam admin nem a minha', () => {
    const byId = Object.fromEntries(rows.map((a) => [a.uid, a]));
    expect(canDeleteAccount(byId.g1, 'adm')).toBe(true);
    expect(canDeleteAccount(byId.g2, 'adm')).toBe(false);
    expect(canDeleteAccount(byId.adm, 'x')).toBe(false);
    expect(canDeleteAccount(byId.g1, 'g1')).toBe(false);
  });

  it('exporta emails únicos e CSV', () => {
    expect(accountEmails([...rows, rows[0]])).toHaveLength(4);
    const csv = buildAccountsCsv(rows);
    expect(csv).toContain('g1;Velho;velho@gmail.com;;Google;Não;');
    expect(csv.split('\r\n')).toHaveLength(6);
  });
});
