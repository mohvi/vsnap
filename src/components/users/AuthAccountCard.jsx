import { useEffect, useState } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { fetchAuthAccount, revokeAuthSessions } from '../../data/actions';
import { providerLabel } from '../../data/authAccounts';
import { runAction } from '../../utils/runAction';
import { formatDate, timeAgo } from '../../utils/format';
import { useAuth } from '../../auth/AuthProvider';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import ConfirmDialog from '../ui/ConfirmDialog';

// Conta do Firebase Auth deste perfil: como entra, quando entrou pela última vez.
export default function AuthAccountCard({ uid }) {
  const { user: me } = useAuth();
  const [state, setState] = useState({ loading: true, account: null, error: '' });
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    let alive = true;
    setState({ loading: true, account: null, error: '' });
    fetchAuthAccount(uid)
      .then((account) => alive && setState({ loading: false, account, error: '' }))
      .catch((err) => alive && setState({ loading: false, account: null, error: err.message }));
    return () => { alive = false; };
  }, [uid]);

  const { loading, account, error } = state;

  return (
    <Card
      title="Conta de acesso"
      icon={KeyRound}
      actions={account && uid !== me?.uid && (
        <button
          onClick={() => setConfirming(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 text-sm"
        >
          <LogOut className="w-4 h-4" /> Terminar sessões
        </button>
      )}
    >
      {loading && <p className="text-gray-400 text-sm">A ler o Firebase Auth...</p>}
      {error && <p className="text-red-300 text-sm">{error}</p>}
      {!loading && !error && !account && (
        <p className="text-amber-300 text-sm">Este perfil não tem conta no Firebase Auth: a pessoa não consegue entrar na app com ele.</p>
      )}
      {account && (
        <div className="space-y-3 text-sm text-gray-300">
          <div className="flex flex-wrap gap-1.5">
            {account.providers.map((p) => <Badge key={p} tone={p === 'google.com' ? 'blue' : 'gray'}>{providerLabel(p)}</Badge>)}
            {account.disabled && <Badge tone="red">Desactivada</Badge>}
            {account.admin && <Badge tone="brand">Admin</Badge>}
          </div>
          <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5">
            {account.email && <div><dt className="inline text-gray-400">Email: </dt><dd className="inline break-all">{account.email}</dd></div>}
            {account.phone && <div><dt className="inline text-gray-400">Telefone: </dt><dd className="inline">{account.phone}</dd></div>}
            <div><dt className="inline text-gray-400">Conta criada: </dt><dd className="inline">{formatDate(account.createdAt)}</dd></div>
            <div><dt className="inline text-gray-400">Último login: </dt><dd className="inline">{account.lastSignInAt ? `há ${timeAgo(account.lastSignInAt)}` : 'nunca'}</dd></div>
          </dl>
          {account.providers.includes('google.com') && !account.providers.includes('phone') && (
            <p className="text-gray-400 text-xs">Conta antiga com Google. Para entrar na app actual, a pessoa tem de usar o número de telefone.</p>
          )}
        </div>
      )}

      {confirming && (
        <ConfirmDialog
          title="Terminar sessões"
          variant="primary"
          confirmLabel="Terminar sessões"
          message="A pessoa vai ter de entrar de novo em todos os aparelhos (pode demorar até 1 hora a fazer efeito)."
          onConfirm={() => runAction(() => revokeAuthSessions(account), { success: 'Sessões terminadas' })}
          onClose={() => setConfirming(false)}
        />
      )}
    </Card>
  );
}
