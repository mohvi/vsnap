import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AuthAccountsPage from './AuthAccountsPage';

vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ user: { uid: 'adm' } }) }));
vi.mock('../data/AdminDataProvider', () => ({
  useAdminData: () => ({ loading: false, users: { p1: { username: 'rui', name: 'Rui' }, semConta: { username: 'perdido' } } }),
}));
const deleteAuthAccount = vi.fn(async () => {});
vi.mock('../data/actions', () => ({
  fetchAuthAccounts: async () => ({
    truncated: false,
    accounts: [
      { uid: 'g1', email: 'velho@gmail.com', providers: ['google.com'], createdAt: 1, lastSignInAt: 2 },
      { uid: 'p1', phone: '+258840000001', providers: ['phone'], createdAt: 3 },
      { uid: 'adm', email: 'a@v.com', providers: ['password'], createdAt: 0, admin: true },
    ],
  }),
  revokeAuthSessions: vi.fn(async () => {}),
  deleteAuthAccount: (...args) => deleteAuthAccount(...args),
}));

const renderPage = () => render(<MemoryRouter><AuthAccountsPage /></MemoryRouter>);

describe('AuthAccountsPage', () => {
  it('mostra as contas, os totais e liga ao perfil', async () => {
    renderPage();
    expect(await screen.findByText('velho@gmail.com')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Google \(antigas\)/ })).toHaveTextContent('Google (antigas)11 sem perfil');
    expect(screen.getByRole('button', { name: /^Perfis sem conta/ })).toHaveTextContent('Perfis sem conta1');
    expect(screen.getByRole('link', { name: /@rui/ })).toHaveAttribute('href', '/ul/p1');
  });

  it('só deixa apagar a conta Google sem perfil, depois de escrever APAGAR', async () => {
    renderPage();
    await screen.findByText('velho@gmail.com');
    const deleteButtons = screen.getAllByRole('button', { name: 'Apagar conta de acesso' });
    expect(deleteButtons).toHaveLength(1);
    fireEvent.click(deleteButtons[0]);
    const confirm = screen.getByRole('button', { name: 'Apagar para sempre' });
    expect(confirm).toBeDisabled();
    fireEvent.change(screen.getByLabelText('Escreve APAGAR para confirmar'), { target: { value: 'APAGAR' } });
    fireEvent.click(confirm);
    await waitFor(() => expect(deleteAuthAccount).toHaveBeenCalledWith(expect.objectContaining({ uid: 'g1' })));
    await waitFor(() => expect(screen.queryByText('velho@gmail.com')).not.toBeInTheDocument());
  });

  it('filtra pelas contas Google e explica o que fazer', async () => {
    renderPage();
    await screen.findByText('velho@gmail.com');
    fireEvent.change(screen.getByLabelText('Filtrar contas'), { target: { value: 'google' } });
    expect(screen.getByText(/Estas contas entravam com Google/)).toBeInTheDocument();
    expect(screen.queryByText('+258840000001')).not.toBeInTheDocument();
  });
});
