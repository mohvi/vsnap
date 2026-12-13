import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  Building2, Plus, Edit2, Globe, Phone, Mail, BarChart3, Upload, X, Power, Search, FileText, Download, MessageCircle,
} from 'lucide-react';
import { storage } from '../fb';
import { useAdminData } from '../data/AdminDataProvider';
import { newSponsorId, saveCompanySettings, saveSponsor, setSponsorActive } from '../data/actions';
import {
  SPONSOR_FILTERS, SPONSOR_SORTS, buildSponsorRows, buildSponsorsCsv, contactLinks, filterSponsors, sortSponsors, sponsorTotals,
} from '../data/sponsors';
import { ABOUT_MAX, PROMOS_MAX, brandPageFields, promosToForm } from '../data/brandPage';
import { runAction } from '../utils/runAction';
import { downloadCsv } from '../utils/csv';
import { formatNumber } from '../utils/format';
import { PageLoader } from './ui/Spinner';
import PageHeader from './ui/PageHeader';
import Modal, { ModalButton } from './ui/Modal';
import { selectClass } from './ui/fields';

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const inputClass = 'w-full bg-ink-800 border border-white/5 rounded-xl p-3 text-white outline-none focus:border-brand-500';

export function SponsorLogo({ sponsor, size = 'w-12 h-12' }) {
  if (sponsor?.logoUrl) {
    return <img src={sponsor.logoUrl} alt="" className={`${size} rounded-xl object-contain bg-white flex-shrink-0`} />;
  }
  return (
    <div className={`${size} rounded-xl bg-gradient-to-br from-accent-600 to-brand-600 flex items-center justify-center flex-shrink-0 text-white font-bold`}>
      {(sponsor?.name || '?').slice(0, 1).toUpperCase()}
    </div>
  );
}

export default function SponsorsPage() {
  const { loading, sponsors, sponsorPrivate, challenges, challengeDeals, company } = useAdminData();
  const [editing, setEditing] = useState(null); // null | { id?: string }
  const [editingCompany, setEditingCompany] = useState(false);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('name');

  const rows = useMemo(
    () => buildSponsorRows({ sponsors, sponsorPrivate, challenges, challengeDeals }),
    [sponsors, sponsorPrivate, challenges, challengeDeals],
  );
  const totals = useMemo(() => sponsorTotals(rows), [rows]);
  const list = useMemo(() => sortSponsors(filterSponsors(rows, { search, status }), sort), [rows, search, status, sort]);

  if (loading) return <PageLoader />;

  const exportCsv = () => downloadCsv(`marcas-${new Date().toISOString().slice(0, 10)}.csv`, buildSponsorsCsv(list));
  const toggleStatus = (key) => setStatus((s) => (s === key ? 'all' : key));
  const cards = [
    { key: 'active', label: 'Marcas activas', value: formatNumber(totals.active), hint: `${formatNumber(totals.total)} no total` },
    { key: 'all', label: 'Desafios patrocinados', value: formatNumber(totals.challenges) },
    { key: 'all', label: 'Recebido', value: `${formatNumber(totals.receivedMzn)} MZN`, tone: 'text-green-400' },
    { key: 'pending', label: 'Por receber', value: `${formatNumber(totals.pendingMzn)} MZN`, hint: `${formatNumber(totals.pendingSponsors)} marca(s)`, tone: 'text-amber-400' },
  ];

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6">
      <PageHeader
        icon={Building2}
        iconClass="text-accent-400"
        title="Marcas"
        subtitle="Patrocinadores dos desafios. Nome e logótipo aparecem na app; contactos e valores ficam só no painel."
        actions={(
          <>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-gray-200 font-medium text-sm"
            >
              <Download className="w-4 h-4" /> CSV ({formatNumber(list.length)})
            </button>
            <button
              onClick={() => setEditingCompany(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 rounded-xl text-gray-200 font-medium text-sm"
            >
              <FileText className="w-4 h-4" /> Dados da VotaSnap
            </button>
            <button
              onClick={() => setEditing({})}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-accent-600 to-brand-600 rounded-xl text-white font-medium text-sm"
            >
              <Plus className="w-4 h-4" /> Nova marca
            </button>
          </>
        )}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {cards.map((c) => {
          const active = c.key !== 'all' && status === c.key;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => toggleStatus(c.key)}
              aria-pressed={active}
              className={`text-left bg-ink-900 border rounded-2xl p-4 min-h-[44px] transition-colors ${active ? 'border-brand-500' : 'border-white/5 hover:border-brand-500/30'}`}
            >
              <p className="text-gray-400 text-xs">{c.label}</p>
              <p className={`text-lg sm:text-xl font-bold mt-1 tabular-nums break-words ${c.tone || 'text-white'}`}>{c.value}</p>
              {c.hint && <p className="text-[11px] text-gray-400 mt-1">{c.hint}</p>}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <label className="flex items-center gap-2 bg-ink-800 border border-white/5 rounded-xl px-3 sm:flex-1 focus-within:border-brand-500">
          <Search className="w-4 h-4 text-gray-400" />
          <span className="sr-only">Pesquisar marcas</span>
          <input
            type="search"
            className="w-full bg-transparent py-3 text-white outline-none text-sm"
            placeholder="Marca, contacto, sector ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="grid grid-cols-2 sm:flex gap-3">
          <select aria-label="Filtrar marcas" className={selectClass} value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(SPONSOR_FILTERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="Ordenar marcas" className={selectClass} value={sort} onChange={(e) => setSort(e.target.value)}>
            {Object.entries(SPONSOR_SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          {rows.length ? 'Nenhuma marca com estes filtros.' : 'Ainda não há marcas. Cria a primeira para lançar um desafio patrocinado.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {list.map((sponsor) => {
            const { summary, contact, inactive } = sponsor;
            const links = contactLinks(contact.contactPhone);
            return (
              <article
                key={sponsor.id}
                className={`bg-ink-900 border border-white/10 rounded-2xl p-4 sm:p-5 ${inactive ? 'opacity-60' : ''}`}
              >
                <div className="flex items-start gap-4">
                  <SponsorLogo sponsor={sponsor} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-white font-semibold break-words">{sponsor.name}</h2>
                      {inactive && <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-gray-400">Inactiva</span>}
                    </div>
                    <div className="mt-1 space-y-0.5 text-xs text-gray-400">
                      {sponsor.website && (
                        <a href={sponsor.website} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-gray-300 truncate">
                          <Globe className="w-3 h-3 flex-shrink-0" />{sponsor.website}
                        </a>
                      )}
                      {contact.contactName && <p className="truncate">{contact.contactName}</p>}
                      {contact.contactPhone && <p className="flex items-center gap-1"><Phone className="w-3 h-3" />{contact.contactPhone}</p>}
                      {contact.contactEmail && <p className="flex items-center gap-1 truncate"><Mail className="w-3 h-3" />{contact.contactEmail}</p>}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  {[
                    ['Desafios', `${summary.challengesCount}${summary.activeCount ? ` (${summary.activeCount} activos)` : ''}`],
                    ['Participantes', formatNumber(summary.participants)],
                    ['Votos', formatNumber(summary.votes)],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-white/5 rounded-xl p-2">
                      <p className="text-[11px] text-gray-400">{label}</p>
                      <p className="text-white text-sm font-semibold">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-gray-400">
                    Recebido <span className="text-green-400 font-medium">{formatNumber(summary.dealsReceivedMzn)} MZN</span>
                    {summary.dealsPendingMzn > 0 && (
                      <> · por receber <span className="text-amber-400 font-medium">{formatNumber(summary.dealsPendingMzn)} MZN</span></>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/5">
                  <Link
                    to={`/marcas/${sponsor.id}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-brand-600/20 text-brand-300 hover:bg-brand-600/30 text-sm"
                  >
                    <BarChart3 className="w-4 h-4" /> Relatórios
                  </Link>
                  {links && (
                    <>
                      <a href={links.tel} aria-label={`Ligar para ${sponsor.name}`} title="Ligar" className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white">
                        <Phone className="w-4 h-4" />
                      </a>
                      <a href={links.whatsapp} target="_blank" rel="noreferrer" aria-label={`WhatsApp de ${sponsor.name}`} title="WhatsApp" className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-green-400">
                        <MessageCircle className="w-4 h-4" />
                      </a>
                    </>
                  )}
                  {contact.contactEmail && (
                    <a href={`mailto:${contact.contactEmail}`} aria-label={`Enviar email a ${sponsor.name}`} title="Email" className="p-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white">
                      <Mail className="w-4 h-4" />
                    </a>
                  )}
                  <button
                    onClick={() => setEditing(sponsor)}
                    aria-label="Editar marca"
                    title="Editar marca"
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => runAction(() => setSponsorActive(sponsor.id, inactive), {
                      success: inactive ? 'Marca reactivada' : 'Marca desactivada',
                    })}
                    aria-label={inactive ? 'Reactivar marca' : 'Desactivar marca'}
                    title={inactive ? 'Reactivar marca' : 'Desactivar (deixa de aparecer ao criar desafios)'}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white"
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editingCompany && <CompanyModal company={company} onClose={() => setEditingCompany(false)} />}

      {editing && (
        <SponsorModal
          sponsor={editing}
          contact={editing.id ? sponsorPrivate[editing.id] : null}
          challenges={challenges}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function SponsorModal({ sponsor, contact, challenges, onClose }) {
  const isNew = !sponsor.id;
  const [form, setForm] = useState({
    name: sponsor.name || '',
    website: sponsor.website || '',
    about: sponsor.about || '',
    instagram: sponsor.instagram || '',
    facebook: sponsor.facebook || '',
    whatsapp: sponsor.whatsapp || '',
    contactName: contact?.contactName || '',
    contactPhone: contact?.contactPhone || '',
    contactEmail: contact?.contactEmail || '',
    notes: contact?.notes || '',
    legalName: contact?.legalName || '',
    nuit: contact?.nuit || '',
    address: contact?.address || '',
    sector: contact?.sector || '',
  });
  const [promos, setPromos] = useState(() => promosToForm(sponsor.promos));
  const [logoUrl, setLogoUrl] = useState(sponsor.logoUrl || '');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => () => logoPreview && URL.revokeObjectURL(logoPreview), [logoPreview]);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const pickLogo = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError('O logótipo tem de ser jpg, png ou webp.');
    if (file.size > MAX_LOGO_BYTES) return setError('O logótipo não pode passar 2MB.');
    setError('');
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    setLogoUrl('');
  };

  const handleSave = async () => {
    const website = form.website.trim();
    if (!form.name.trim()) return setError('Indica o nome da marca.');
    if (website && !/^https?:\/\//i.test(website)) return setError('O site tem de começar por http:// ou https://');
    if (form.contactEmail.trim() && !/^\S+@\S+\.\S+$/.test(form.contactEmail.trim())) return setError('Email inválido.');
    if (form.nuit.trim() && !/^\d{9}$/.test(form.nuit.trim())) return setError('O NUIT tem 9 dígitos.');
    const page = brandPageFields(form, promos);
    if (page.error) return setError(page.error);
    setError('');
    setSaving(true);
    const sponsorId = sponsor.id || newSponsorId();
    const ok = await runAction(async () => {
      let finalLogo = logoUrl;
      if (logoFile) {
        const ext = logoFile.type.split('/')[1];
        const fileRef = storageRef(storage, `sponsors/${sponsorId}/logo_${Date.now()}.${ext}`);
        await uploadBytes(fileRef, logoFile, { contentType: logoFile.type });
        finalLogo = await getDownloadURL(fileRef);
      }
      await saveSponsor(
        sponsorId,
        {
          name: form.name.trim(),
          logoUrl: finalLogo || null,
          website: website || null,
          ...page.fields,
          ...(isNew ? { active: true, createdAt: Date.now() } : {}),
        },
        {
          contactName: form.contactName.trim() || null,
          contactPhone: form.contactPhone.trim() || null,
          contactEmail: form.contactEmail.trim() || null,
          notes: form.notes.trim() || null,
          legalName: form.legalName.trim() || null,
          nuit: form.nuit.trim() || null,
          address: form.address.trim() || null,
          sector: form.sector.trim() || null,
        },
        challenges,
      );
    }, { success: isNew ? 'Marca criada' : 'Marca actualizada' });
    setSaving(false);
    if (ok) onClose();
  };

  const shownLogo = logoPreview || logoUrl;

  return (
    <Modal
      title={isNew ? 'Nova marca' : 'Editar marca'}
      size="md"
      onClose={onClose}
      footer={(
        <>
          <ModalButton onClick={onClose}>Cancelar</ModalButton>
          <ModalButton variant="primary" onClick={handleSave} disabled={saving}>
            {saving ? 'A guardar...' : 'Guardar'}
          </ModalButton>
        </>
      )}
    >
      <div className="space-y-4">
        {error && <p role="alert" className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg p-2">{error}</p>}

        <div className="flex items-center gap-4">
          {shownLogo ? (
            <div className="relative">
              <img src={shownLogo} alt="Logótipo" className="w-16 h-16 rounded-xl object-contain bg-white" />
              <button
                type="button"
                onClick={removeLogo}
                aria-label="Remover logótipo"
                className="absolute -top-2 -right-2 bg-black rounded-full p-1 text-white border border-white/20"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <SponsorLogo sponsor={{ name: form.name }} size="w-16 h-16" />
          )}
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm text-gray-300 cursor-pointer">
            <Upload className="w-4 h-4" /> {shownLogo ? 'Trocar logótipo' : 'Carregar logótipo'}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pickLogo} />
          </label>
        </div>

        <p className="text-xs text-gray-400 uppercase tracking-wide">Público (aparece na app)</p>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Nome da marca</span>
          <input className={inputClass} value={form.name} onChange={set('name')} maxLength={60} placeholder="Ex: Bar Praia do Wimbi" />
        </label>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Site ou página (opcional)</span>
          <input className={inputClass} value={form.website} onChange={set('website')} placeholder="https://..." />
        </label>

        <p className="text-xs text-gray-400 uppercase tracking-wide pt-2">Página da marca na app</p>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Sobre a marca (opcional)</span>
          <textarea
            className={`${inputClass} min-h-[70px]`}
            value={form.about}
            onChange={set('about')}
            maxLength={ABOUT_MAX}
            placeholder="Uma ou duas frases: o que fazem, onde estão."
          />
          <span className="text-xs text-gray-500">{form.about.length}/{ABOUT_MAX}</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">Instagram</span>
            <input className={inputClass} value={form.instagram} onChange={set('instagram')} placeholder="@marca" />
          </label>
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">Facebook</span>
            <input className={inputClass} value={form.facebook} onChange={set('facebook')} placeholder="https://facebook.com/..." />
          </label>
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">WhatsApp público</span>
            <input className={inputClass} value={form.whatsapp} onChange={set('whatsapp')} inputMode="tel" placeholder="84 000 0000" />
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-400">Promoções (até {PROMOS_MAX})</span>
            {promos.length < PROMOS_MAX && (
              <button
                type="button"
                onClick={() => setPromos(p => [...p, { title: '', text: '', link: '', until: '' }])}
                className="inline-flex items-center gap-1 text-sm text-brand-400 hover:text-brand-300"
              >
                <Plus className="w-4 h-4" /> Adicionar
              </button>
            )}
          </div>
          {!promos.length && <p className="text-xs text-gray-500">Sem promoções. Aparecem na página da marca, na app.</p>}
          {promos.map((promo, i) => {
            const setPromo = (field) => (e) => setPromos(list => list.map((p, j) => (j === i ? { ...p, [field]: e.target.value } : p)));
            return (
              <div key={i} className="rounded-xl border border-white/5 p-3 space-y-2">
                <div className="flex gap-2">
                  <input className={inputClass} value={promo.title} onChange={setPromo('title')} maxLength={60} placeholder="Título (ex: 2 por 1 às sextas)" />
                  <button
                    type="button"
                    onClick={() => setPromos(list => list.filter((_, j) => j !== i))}
                    aria-label="Remover promoção"
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <textarea className={`${inputClass} min-h-[56px]`} value={promo.text} onChange={setPromo('text')} maxLength={200} placeholder="Detalhes (opcional)" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input className={inputClass} value={promo.link} onChange={setPromo('link')} placeholder="Link (opcional) https://..." />
                  <label className="block">
                    <span className="text-xs text-gray-500 block mb-1">Válida até (opcional)</span>
                    <input className={inputClass} type="date" value={promo.until} onChange={setPromo('until')} />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-gray-400 uppercase tracking-wide pt-2">Dados fiscais (aparecem no relatório PDF)</p>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Razão social</span>
          <input className={inputClass} value={form.legalName} onChange={set('legalName')} maxLength={120} placeholder="Ex: Connection Mozambique, Lda" />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">NUIT</span>
            <input className={inputClass} value={form.nuit} onChange={set('nuit')} inputMode="numeric" maxLength={9} placeholder="9 dígitos" />
          </label>
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">Sector de actividade</span>
            <input className={inputClass} value={form.sector} onChange={set('sector')} maxLength={60} placeholder="Ex: Telecomunicações" />
          </label>
        </div>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Morada</span>
          <input className={inputClass} value={form.address} onChange={set('address')} maxLength={160} placeholder="Av., número, cidade" />
        </label>

        <p className="text-xs text-gray-400 uppercase tracking-wide pt-2">Interno (só no painel)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">Pessoa de contacto</span>
            <input className={inputClass} value={form.contactName} onChange={set('contactName')} />
          </label>
          <label className="block">
            <span className="text-sm text-gray-400 block mb-1">Telefone</span>
            <input className={inputClass} value={form.contactPhone} onChange={set('contactPhone')} inputMode="tel" />
          </label>
        </div>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Email</span>
          <input className={inputClass} value={form.contactEmail} onChange={set('contactEmail')} type="email" />
        </label>
        <label className="block">
          <span className="text-sm text-gray-400 block mb-1">Notas</span>
          <textarea className={`${inputClass} min-h-[80px]`} value={form.notes} onChange={set('notes')} placeholder="Condições combinadas, histórico..." />
        </label>
      </div>
    </Modal>
  );
}

// Dados da VotaSnap usados no cabeçalho e rodapé dos relatórios PDF.
const COMPANY_FIELDS = [
  ['name', 'Nome comercial', 'VotaSnap'],
  ['legalName', 'Razão social', 'Ex: VotaSnap, Lda'],
  ['nuit', 'NUIT', '9 dígitos'],
  ['address', 'Morada', 'Av., número, cidade'],
  ['email', 'Email', 'geral@votasnap.com'],
  ['phone', 'Telefone', '+258 84 000 0000'],
  ['website', 'Site', 'https://votasnap.com'],
  ['signatory', 'Responsável que assina os relatórios', 'Nome e cargo'],
];

function CompanyModal({ company, onClose }) {
  const [form, setForm] = useState(() => Object.fromEntries(COMPANY_FIELDS.map(([k]) => [k, company?.[k] || (k === 'name' ? 'VotaSnap' : '')])));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    if (!form.name.trim()) return setError('Indica o nome comercial.');
    if (form.nuit.trim() && !/^[0-9]{9}$/.test(form.nuit.trim())) return setError('O NUIT tem 9 dígitos.');
    setError('');
    setSaving(true);
    const ok = await runAction(
      () => saveCompanySettings(Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim() || null]))),
      { success: 'Dados da VotaSnap guardados' },
    );
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <Modal
      title="Dados da VotaSnap"
      onClose={saving ? () => {} : onClose}
      footer={(
        <>
          <ModalButton onClick={onClose} disabled={saving}>Cancelar</ModalButton>
          <ModalButton variant="primary" onClick={save} disabled={saving}>{saving ? 'A guardar...' : 'Guardar'}</ModalButton>
        </>
      )}
    >
      <p className="text-gray-400 text-sm mb-4">Aparecem na capa e no rodapé dos relatórios entregues às marcas.</p>
      {error && <p className="text-red-400 text-sm mb-3">{error}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {COMPANY_FIELDS.map(([k, label, placeholder]) => (
          <label key={k} className={`block ${k === 'address' || k === 'signatory' ? 'sm:col-span-2' : ''}`}>
            <span className="text-sm text-gray-400 block mb-1">{label}</span>
            <input className={inputClass} value={form[k]} onChange={set(k)} placeholder={placeholder} maxLength={160} />
          </label>
        ))}
      </div>
    </Modal>
  );
}
