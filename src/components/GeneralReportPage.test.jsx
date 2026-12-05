import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import GeneralReportPage from './GeneralReportPage';

const now = Date.now();
const data = {
  loading: false,
  company: { name: 'VotaSnap' },
  users: {
    u1: { createdAt: now - 86400000, province: 'MPM' },
    u2: { createdAt: now - 400 * 86400000 },
    fake: { createdAt: now, isFake: true },
  },
  challenges: { c1: { title: 'Melhor sorriso', createdAt: now - 2 * 86400000, status: 'active' } },
  entries: { c1: { e1: { userId: 'u1', createdAt: now - 86400000 } } },
  votes: {},
};

vi.mock('../data/AdminDataProvider', () => ({ useAdminData: () => data }));

describe('GeneralReportPage', () => {
  it('mostra o período, os indicadores e as secções', () => {
    render(
      <MemoryRouter initialEntries={['/relatorio-geral?periodo=7']}>
        <GeneralReportPage />
      </MemoryRouter>,
    );
    expect(screen.getByText('Últimos 7 dias', { selector: 'p' })).toBeTruthy();
    expect(screen.getByText('Novos utilizadores')).toBeTruthy();
    expect(screen.getByText('Melhor sorriso')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Moderação/ })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Imprimir/ })).toBeTruthy();
  });
});
