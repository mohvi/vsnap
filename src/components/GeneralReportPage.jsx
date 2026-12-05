import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAdminData } from '../data/AdminDataProvider';
import { REPORT_PERIODS, buildGeneralReport, resolvePeriod } from '../data/generalReport';
import { formatNumber } from '../utils/format';
import { PageLoader } from './ui/Spinner';
import { Kpi, SectionTitle, Sheet } from './ui/ReportSheet';

// Relatório geral da VotaSnap num período, em folhas A4. "Imprimir" abre a
// impressão do navegador, onde também se pode escolher "Guardar como PDF".

const money = (n) => `${Number(n || 0).toLocaleString('pt-MZ', { maximumFractionDigits: 2 })} MZN`;
const pct = (x) => `${Math.round((x || 0) * 100)}%`;
const fullDate = (t) => new Date(t).toLocaleDateString('pt-MZ', { day: 'numeric', month: 'long', year: 'numeric' });
const STATUS = { active: 'Em curso', pending_confirmation: 'A validar vencedor', completed: 'Concluído', cancelled: 'Cancelado', scheduled: 'Agendado' };
const isoDay = (t) => new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function Table({ head, rows, empty = 'Sem dados no período.', align = [] }) {
  if (!rows.length) return <p className="text-[9.5pt] text-gray-500">{empty}</p>;
  return (
    <table className="w-full text-[9pt] border-collapse">
      <thead>
        <tr className="border-b border-gray-300 text-left text-gray-500">
          {head.map((h, i) => <th key={h} className={`py-1.5 pr-2 font-semibold ${align[i] === 'r' ? 'text-right' : ''}`}>{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, ri) => (
          <tr key={ri} className="border-b border-gray-100">
            {r.map((cell, i) => <td key={i} className={`py-1.5 pr-2 ${align[i] === 'r' ? 'text-right tabular-nums' : ''}`}>{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Bars({ items }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-1.5 text-[9pt]">
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[5rem_1fr_4rem] items-center gap-2 break-inside-avoid">
          <span className="text-gray-700">{i.label}</span>
          <span className="h-3 bg-gray-100 rounded">
            <span className="block h-3 rounded bg-brand-600" style={{ width: `${(i.value / max) * 100}%` }} />
          </span>
          <span className="text-right tabular-nums text-gray-700">{i.note ?? formatNumber(i.value)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function GeneralReportPage() {
  const data = useAdminData();
  const [params, setParams] = useSearchParams();
  const choice = REPORT_PERIODS[params.get('periodo')] ? params.get('periodo') : '30';
  const from = params.get('de') || '';
  const to = params.get('ate') || '';

  const issuedAt = useMemo(() => Date.now(), []);
  const period = useMemo(() => resolvePeriod(choice, { from, to }, issuedAt), [choice, from, to, issuedAt]);
  const report = useMemo(() => (data.loading ? null : buildGeneralReport(data, period, issuedAt)), [data, period, issuedAt]);

  if (!report) return <PageLoader fullScreen label="A preparar o relatório..." />;

  const setParam = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };
  const company = data.company || {};
  const { users: u, content: c, business: b, prizes: p, moderation: m } = report;
  const label = choice === 'custom' ? 'Período escolhido' : REPORT_PERIODS[choice];
  const field = 'bg-ink-800 border border-white/10 rounded-lg px-3 min-h-[44px] text-sm text-white';

  return (
    <div className="min-h-screen bg-ink-950 print:bg-white py-6 print:py-0 px-3 print:px-0">
      {/* Barra de acções (não sai na impressão) */}
      <div className="max-w-[210mm] mx-auto mb-5 flex flex-wrap items-end gap-2 print:hidden">
        <Link to="/dashboard" className="inline-flex items-center gap-1 min-h-[44px] text-sm text-gray-400 hover:text-white mr-auto">
          <ArrowLeft className="w-4 h-4" /> Dashboard
        </Link>
        <label className="text-xs text-gray-400">
          <span className="block mb-1">Período</span>
          <select
            className={field}
            value={choice}
            onChange={(e) => setParam({
              periodo: e.target.value,
              ...(e.target.value === 'custom' && !from ? { de: isoDay(period.start), ate: isoDay(period.end) } : {}),
            })}
          >
            {Object.entries(REPORT_PERIODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        {choice === 'custom' && (
          <>
            <label className="text-xs text-gray-400"><span className="block mb-1">De</span>
              <input type="date" className={field} value={from} max={to || undefined} onChange={(e) => setParam({ de: e.target.value })} />
            </label>
            <label className="text-xs text-gray-400"><span className="block mb-1">Até</span>
              <input type="date" className={field} value={to} min={from || undefined} onChange={(e) => setParam({ ate: e.target.value })} />
            </label>
          </>
        )}
        <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-gradient-to-r from-brand-600 to-accent-600 text-sm font-semibold text-white">
          <Printer className="w-4 h-4" /> Imprimir / PDF
        </button>
        <p className="basis-full text-xs text-gray-400">Na janela de impressão escolhe a impressora ou “Guardar como PDF”, papel A4, e activa “Gráficos de fundo”.</p>
      </div>

      {/* ── Resumo ── */}
      <Sheet>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/logo-mark.png" alt="" className="h-11 w-11" />
            <div>
              <p className="text-[16pt] font-extrabold tracking-tight">{company.name || 'VotaSnap'}</p>
              <p className="text-[8pt] text-gray-500">Relatório geral da plataforma</p>
            </div>
          </div>
          <div className="text-right text-[8pt] text-gray-500">
            <p>Emitido a {fullDate(issuedAt)}</p>
            <p>Uso interno</p>
          </div>
        </div>
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-600 to-accent-600 rounded-full mt-5" />

        <p className="text-[9pt] font-semibold uppercase tracking-[0.2em] text-brand-600 mt-8">{label}</p>
        <h1 className="text-[24pt] font-extrabold leading-tight mt-1">
          {fullDate(period.start)} — {fullDate(period.end)}
        </h1>
        <p className="text-[10.5pt] text-gray-700 leading-relaxed mt-4">
          No período entraram {formatNumber(u.new)} pessoas novas e {formatNumber(u.active)} estiveram activas
          ({pct(u.activeRate)} da base de {formatNumber(u.total)} utilizadores). Foram feitas {formatNumber(c.entries)} publicações
          e {formatNumber(c.votes)} votos em {formatNumber(c.topChallenges.length)} desafio(s) com actividade.
          As marcas pagaram {money(b.receivedMzn)}{b.pendingMzn > 0 ? ` e há ${money(b.pendingMzn)} por receber` : ''}.
        </p>

        <div className="grid grid-cols-4 gap-3 mt-6">
          <Kpi label="Novos utilizadores" value={formatNumber(u.new)} />
          <Kpi label="Utilizadores activos" value={formatNumber(u.active)} note={`${pct(u.activeRate)} da base`} />
          <Kpi label="Publicações" value={formatNumber(c.entries)} note={`${formatNumber(c.participants)} pessoas`} />
          <Kpi label="Votos" value={formatNumber(c.votes)} note={`${formatNumber(c.voters)} pessoas`} />
          <Kpi label="Desafios criados" value={formatNumber(c.challengesCreated)} note={`${formatNumber(c.challengesActive)} em curso hoje`} />
          <Kpi label="Receita recebida" value={money(b.receivedMzn)} />
          <Kpi label="Prémios entregues" value={formatNumber(p.delivered)} note={`${formatNumber(p.pending)} por entregar hoje`} />
          <Kpi label="Denúncias" value={formatNumber(m.reports)} note={`${formatNumber(m.pendingNow)} por rever hoje`} />
        </div>

        <div className="mt-8">
          <SectionTitle n={1}>Utilizadores</SectionTitle>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-[8pt] uppercase tracking-wide text-gray-500 mb-2">Por província</p>
              <Table
                head={['Província', 'Total', 'Novos']}
                align={['l', 'r', 'r']}
                rows={u.provinces.slice(0, 11).map((x) => [x.name, formatNumber(x.total), formatNumber(x.new)])}
              />
            </div>
            <div className="break-inside-avoid">
              <p className="text-[8pt] uppercase tracking-wide text-gray-500 mb-2">Idade de quem esteve activo</p>
              {u.ages.known ? (
                <Bars items={u.ages.bands.map((x) => ({ label: x.label, value: x.count, note: pct(x.share) }))} />
              ) : <p className="text-[9.5pt] text-gray-500">Ninguém activo indicou a idade.</p>}
              <p className="text-[8pt] text-gray-500 mt-2">
                {formatNumber(u.ages.unknown)} sem idade indicada · {formatNumber(u.banned)} conta(s) banida(s) no total
              </p>
            </div>
          </div>
        </div>
      </Sheet>

      {/* ── Desafios, marcas, prémios e moderação ── */}
      <Sheet>
        <SectionTitle n={2} hint="Ordenados por publicações + votos no período">Desafios</SectionTitle>
        <Table
          head={['Desafio', 'Marca', 'Estado', 'Publicações', 'Votos']}
          align={['l', 'l', 'l', 'r', 'r']}
          rows={c.topChallenges.map((x) => [x.title, x.sponsor, STATUS[x.status] || x.status || '—', formatNumber(x.entries), formatNumber(x.votes)])}
        />

        <div className="mt-8">
          <SectionTitle n={3}>Marcas e receitas</SectionTitle>
          <div className="grid grid-cols-4 gap-3 mb-4">
            <Kpi label="Marcas activas" value={formatNumber(b.activeSponsors)} />
            <Kpi label="Desafios patrocinados" value={formatNumber(b.sponsoredChallenges)} note="com actividade no período" />
            <Kpi label="Recebido" value={money(b.receivedMzn)} />
            <Kpi label="Por receber" value={money(b.pendingMzn)} note={`${formatNumber(b.pendingCount)} acordo(s), hoje`} />
          </div>
          <Table
            head={['Marca', 'Desafios pagos', 'Valor recebido']}
            align={['l', 'r', 'r']}
            rows={b.bySponsor.map((x) => [x.name, formatNumber(x.challenges), money(x.amount)])}
            empty="Nenhum pagamento recebido no período."
          />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-6 break-inside-avoid">
          <div>
            <SectionTitle n={4}>Prémios</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Kpi label="Vencedores confirmados" value={formatNumber(p.winnersConfirmed)} />
              <Kpi label="Prémios entregues" value={formatNumber(p.delivered)} />
              <Kpi label="Por entregar (hoje)" value={formatNumber(p.pending)} />
              <Kpi label="Snaps dados" value={formatNumber(report.snapsGiven)} note="moeda interna" />
            </div>
          </div>
          <div>
            <SectionTitle n={5}>Moderação</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              <Kpi label="Denúncias recebidas" value={formatNumber(m.reports)} />
              <Kpi label="Denúncias tratadas" value={formatNumber(m.resolved)} note={`${formatNumber(m.removed)} publicação(ões) removida(s)`} />
              <Kpi label="Avisos" value={formatNumber(m.warnings)} />
              <Kpi label="Banimentos" value={formatNumber(m.bans)} />
            </div>
          </div>
        </div>

        <div className="mt-10 pt-4 text-[8pt] text-gray-500 border-t border-gray-200">
          <p className="font-semibold text-gray-800">{company.legalName || company.name || 'VotaSnap'}</p>
          <p>{[company.nuit && `NUIT ${company.nuit}`, company.address].filter(Boolean).join(' · ')}</p>
          <p>{[company.email, company.phone, company.website].filter(Boolean).join(' · ')}</p>
          <p className="mt-2">Contas de teste (mock) não entram nas contagens. Valores “hoje” referem-se à data de emissão.</p>
        </div>
      </Sheet>
    </div>
  );
}
