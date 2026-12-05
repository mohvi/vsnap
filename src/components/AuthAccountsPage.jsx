import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  KeyRound, Search, Download, Copy, RefreshCw, LogOut, Trash2, AlertTriangle, UserX, Mail, Phone,
} from 'lucide-react';
import { useAdminData } from '../data/AdminDataProvider';
import { useAuth } from '../auth/AuthProvider';
import { deleteAuthAccount, fetchAuthAccounts, revokeAuthSessions } from '../data/actions';
import {
  ACCOUNT_FILTERS, ACCOUNT_SORTS, accountEmails, buildAccountsCsv, canDeleteAccount, classifyAccounts,
  filterAccounts, isGoogle, providerLabel, sortAccounts,
} from '../data/authAccounts';
import { runAction } from '../utils/runAction';
import { downloadCsv } from '../utils/csv';
import { formatDate, formatNumber, timeAgo } from '../utils/format';
import { PageLoader } from './ui/Spinner';
import PageHeader from './ui/PageHeader';
import Badge from './ui/Badge';
import EmptyState from './ui/EmptyState';
import ConfirmDialog from './ui/ConfirmDialog';
import Modal, { ModalButton } from './ui/Modal';
import { inputClass, selectClass } from './ui/fields';

const PAGE_SIZE = 50;
const btn = 'inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-white/5 hover:bg-white/10 text-gray-200 text-sm font-medium';

function Summary({ label, value, hint, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-left bg-ink-900 border rounded-2xl p-4 transition-colors ${active ? 'border-brand-500' : 'border-white/5 hover:border-white/20'}`}
    >
      <p className="text-gray-400 text-xs">{label}</p>
      <p className="text-white text-2xl font-bold tabular-nums mt-1">{formatNumber(value)}</p>
      {hint && <p className="text-gray-400 text-xs mt-1">{hint}</p>}
    </button>
  );
}

function AccountBadges({ account }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {(account.providers?.length ? account.providers : ['—']).map((p) => (
        <Badge key={p} tone={p === 'google.com' ? 'blue' : 'gray'}>{providerLabel(p)}</Badge>
      ))}
      {account.hasProfile ? <Badge tone="green">Com perfil</Badge> : <Badge tone="amber">Sem perfil</Badge>}
      {account.admin && <Badge tone="brand">Admin</Badge>}
      {account.disabled && <Badge tone="red">Desactivada</Badge>}
    </div>
  );
}

function DeleteAccountModal({ account, onClose, onDeleted }) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const label = account.email || account.phone || account.uid;
  const confirm = async () => {
    setBusy(true);
    const ok = await runAction(() => deleteAuthAccount(account), { success: 'Conta de acesso apagada' });
    setBusy(false);
    if (ok) { onDeleted(account.uid); onClose(); }
  };
  return (
    <Modal
      title="Apagar conta de acesso"
      onClose={busy ? () => {} : onClose}
      footer={(
        <>
          <ModalButton onClick={onClose} disabled={busy}>Cancelar</ModalButton>
          <ModalButton variant="danger" onClick={confirm} disabled={busy || typed.trim() !== 'APAGAR'}>
            {busy ? 'A apagar...' : 'Apagar para sempre'}
          </ModalButton>
        </>
      )}
    >
      <div className="space-y-3 text-sm text-gray-300">
        <p>Vais apagar a conta <strong className="text-white break-all">{label}</strong> do Firebase Auth.</p>
        <p className="text-gray-400">
          Esta conta não tem perfil na app. Depois de apagada, a pessoa deixa de conseguir entrar com ela e
          <strong className="text-white"> não é possível desfazer</strong>.
        </p>
        <label className="block">
          <span className="text-gray-400 block mb-1">Escreve APAGAR para confirmar</span>
          <input className={inputClass} value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </label>
      </div>
    </Modal>
  );
}

export default function AuthAccountsPage() {
  const { loading: dataLoading, users } = useAdminData();
  const { user: me } = useAuth();
  const [state, setState] = useState({ loading: true, error: '', accounts: [], truncated: false });
  const [filters, setFilters] = useState({ search: '', filter: 'all' });
  const [sort, setSort] = useState('recent');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [confirm, setConfirm] = useState(null); // { type: 'revoke' | 'delete', account }
  const [showOrphans, setShowOrphans] = useState(false);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const { accounts, truncated } = await fetchAuthAccounts();
      setState({ loading: false, error: '', accounts, truncated });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const { rows, orphanProfiles, counts } = useMemo(() => classifyAccounts(state.accounts, users), [state.accounts, users]);
  const filtered = useMemo(() => sortAccounts(filterAccounts(rows, filters), sort), [rows, filters, sort]);

  if (dataLoading || (state.loading && !state.accounts.length)) return <PageLoader label="A ler as contas do Firebase Auth..." />;

  const setFilter = (key, value) => {
    setFilters((f) => ({ ...f, [key]: value }));
    setVisibleCount(PAGE_SIZE);
  };
  const visible = filtered.slice(0, visibleCount);

  const copyEmails = async () => {
    const emails = accountEmails(filtered);
    if (!emails.length) return toast.info('Nenhum email nesta lista.');
    try {
      await navigator.clipboard.writeText(emails.join(', '));
      toast.success(`${emails.length} email(s) copiado(s)`);
    } catch {
      toast.error('Não foi possível copiar. Usa o CSV.');
    }
  };

  const removeFromList = (uid) => setState((s) => ({ ...s, accounts: s.accounts.filter((a) => a.uid !== uid) }));

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      <PageHeader
        icon={KeyRound}
        title="Contas de acesso"
        subtitle="Todas as contas do Firebase Auth, incluindo as antigas criadas com Google, cruzadas com os perfis da app."
        actions={(
          <>
            <button onClick={load} disabled={state.loading} className={btn}>
              <RefreshCw className={`w-4 h-4 ${state.loading ? 'animate-spin' : ''}`} /> Actualizar
            </button>
            <button onClick={() => downloadCsv(`contas-auth-${new Date().toISOString().slice(0, 10)}.csv`, buildAccountsCsv(filtered))} className={btn}>
              <Download className="w-4 h-4" /> CSV ({formatNumber(filtered.length)})
            </button>
          </>
        )}
      />

      {state.error && (
        <div role="alert" className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-300 text-sm flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.truncated && (
        <p className="mb-4 text-amber-300 text-sm">A lista foi cortada nas primeiras 50 000 contas.</p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <Summary label="Contas no Auth" value={counts.total} active={filters.filter === 'all'} onClick={() => setFilter('filter', 'all')} />
        <Summary label="Google (antigas)" value={counts.google} hint={`${formatNumber(counts.googleNoProfile)} sem perfil`} active={filters.filter === 'google'} onClick={() => setFilter('filter', 'google')} />
        <Summary label="Sem perfil na app" value={counts.noProfile} hint="Registos incompletos ou antigos" active={filters.filter === 'noProfile'} onClick={() => setFilter('filter', 'noProfile')} />
        <Summary label="Perfis sem conta" value={counts.orphanProfiles} hint="Perfil na app, conta apagada" active={showOrphans} onClick={() => setShowOrphans((v) => !v)} />
      </div>

      {showOrphans && (
        <section className="mb-6 bg-ink-900 border border-white/5 rounded-2xl p-4">
          <h2 className="text-white font-semibold mb-1">Perfis sem conta de acesso</h2>
          <p className="text-gray-400 text-sm mb-3">Estas pessoas têm perfil na app, mas a conta do Auth já não existe: não conseguem entrar com ela.</p>
          {orphanProfiles.length === 0 ? <p className="text-gray-400 text-sm">Nenhum.</p> : (
            <ul className="divide-y divide-white/5">
              {orphanProfiles.slice(0, 200).map((u) => (
                <li key={u.uid}>
                  <Link to={`/ul/${u.uid}`} className="flex items-center justify-between gap-3 min-h-[44px] text-sm hover:text-white text-gray-300">
                    <span className="truncate">{u.name || 'Sem nome'} · @{u.username || 'sem-username'}</span>
                    <span className="text-gray-400 text-xs whitespace-nowrap">{formatDate(u.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <label className="flex items-center gap-2 bg-ink-800 border border-white/5 rounded-xl px-3 lg:flex-1 focus-within:border-brand-500">
          <Search className="w-4 h-4 text-gray-400" />
          <span className="sr-only">Pesquisar contas</span>
          <input
            type="search"
            className="w-full bg-transparent py-3 text-white outline-none text-sm"
            placeholder="Email, telefone, nome, username ou ID..."
            value={filters.search}
            onChange={(e) => setFilter('search', e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 lg:flex gap-3">
          <select aria-label="Filtrar contas" className={selectClass} value={filters.filter} onChange={(e) => setFilter('filter', e.target.value)}>
            {Object.entries(ACCOUNT_FILTERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="Ordenar contas" className={selectClass} value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(ACCOUNT_SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button onClick={copyEmails} className={btn}><Copy className="w-4 h-4" /> Copiar emails</button>
      </div>

      {filters.filter === 'google' && (
        <p className="mb-4 text-sm text-gray-300 bg-blue-500/10 border border-blue-500/30 rounded-xl p-3">
          Estas contas entravam com Google. A app agora usa o número de telefone, por isso quem não tem perfil
          precisa de criar a conta de novo com o telefone. Copia os emails para os avisares.
        </p>
      )}

      <ul className="space-y-3">
        {visible.map((a) => (
          <li key={a.uid} className="bg-ink-900 border border-white/5 rounded-2xl p-4">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {a.photo
                  ? <img src={a.photo} alt="" referrerPolicy="no-referrer" loading="lazy" className="w-11 h-11 rounded-full object-cover flex-shrink-0 bg-white/5" />
                  : <span className="w-11 h-11 rounded-full bg-white/5 flex items-center justify-center flex-shrink-0"><UserX className="w-5 h-5 text-gray-400" /></span>}
                <div className="min-w-0">
                  <p className="text-white text-sm font-medium truncate">
                    {a.hasProfile
                      ? <Link to={`/ul/${a.uid}`} className="hover:underline">{a.profile.name || a.name || 'Sem nome'} · @{a.profile.username || '—'}</Link>
                      : (a.name || 'Sem nome')}
                  </p>
                  <p className="text-gray-400 text-xs flex flex-wrap gap-x-3 gap-y-0.5">
                    {a.email && <span className="inline-flex items-center gap-1 break-all"><Mail className="w-3 h-3" />{a.email}</span>}
                    {a.phone && <span className="inline-flex items-center gap-1"><Phone className="w-3 h-3" />{a.phone}</span>}
                  </p>
                  <p className="text-gray-400 text-xs mt-0.5">
                    Criada {formatDate(a.createdAt)} · último login {a.lastSignInAt ? `há ${timeAgo(a.lastSignInAt)}` : 'nunca'}
                  </p>
                </div>
              </div>
              <AccountBadges account={a} />
              <div className="flex gap-2 md:ml-2">
                {a.email && isGoogle(a) && (
                  <a href={`mailto:${a.email}`} className={btn} aria-label={`Enviar email a ${a.email}`}><Mail className="w-4 h-4" /></a>
                )}
                <button
                  onClick={() => setConfirm({ type: 'revoke', account: a })}
                  disabled={a.uid === me?.uid}
                  className={`${btn} disabled:opacity-40`}
                  title="Obriga a entrar de novo em todos os aparelhos"
                >
                  <LogOut className="w-4 h-4" /><span className="hidden xl:inline">Terminar sessões</span>
                </button>
                {canDeleteAccount(a, me?.uid) && (
                  <button
                    onClick={() => setConfirm({ type: 'delete', account: a })}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 text-sm font-medium"
                    aria-label="Apagar conta de acesso"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>

      {filtered.length === 0 && !state.error && <EmptyState icon={KeyRound} title="Nenhuma conta encontrada" hint="Experimenta mudar os filtros." />}

      {filtered.length > visibleCount && (
        <button onClick={() => setVisibleCount((n) => n + PAGE_SIZE)} className={`${btn} w-full mt-4`}>
          Mostrar mais ({formatNumber(filtered.length - visibleCount)} restantes)
        </button>
      )}

      {confirm?.type === 'revoke' && (
        <ConfirmDialog
          title="Terminar sessões"
          variant="primary"
          confirmLabel="Terminar sessões"
          message={`A conta ${confirm.account.email || confirm.account.phone || confirm.account.uid} vai ter de entrar de novo em todos os aparelhos (pode demorar até 1 hora a fazer efeito).`}
          onConfirm={() => runAction(() => revokeAuthSessions(confirm.account), { success: 'Sessões terminadas' })}
          onClose={() => setConfirm(null)}
        />
      )}
      {confirm?.type === 'delete' && (
        <DeleteAccountModal account={confirm.account} onClose={() => setConfirm(null)} onDeleted={removeFromList} />
      )}
    </div>
  );
}
