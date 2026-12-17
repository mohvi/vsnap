import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Camera, Download, Share2, Trophy } from 'lucide-react';
import PublicLayout, { CONTACT_EMAIL, Eyebrow, btnDark, btnPrimary, btnSecondary } from './PublicLayout';
import { APP_DOWNLOAD_URL } from '../config';
import { fetchHomeChallenges, firstPrize, timeLeftLabel } from './homeData';

const BRAND_MAIL = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Desafio para a minha marca')}`;

// Quadrados de cor com temas, para encher as faixas quando há poucas capas.
const TAGS = [
  { tag: '#PRAIA', emoji: '🏖️' }, { tag: '#ESTILO', emoji: '🕶️' }, { tag: '#COMIDA', emoji: '🍛' },
  { tag: '#MÚSICA', emoji: '🎧' }, { tag: '#SELFIE', emoji: '🤳' }, { tag: '#FUTEBOL', emoji: '⚽' },
  { tag: '#AMIGOS', emoji: '🙌' }, { tag: '#MAPUTO', emoji: '🌆' }, { tag: '#DANÇA', emoji: '💃' },
];
// Roxo, azul, escuro e claro alternados, como cartazes diferentes lado a lado.
const TILE_GRADIENTS = [
  'bg-gradient-to-br from-primary-600 to-azul-600 text-white',
  'bg-night text-white',
  'bg-white text-night border border-paper-line',
  'bg-gradient-to-br from-azul-600 to-primary-800 text-white',
  'bg-primary-100 text-primary-800',
];

const STEPS = [
  { icon: Camera, title: 'Escolhe um desafio', text: 'Vê os desafios abertos na app e escolhe o tema que tem a tua cara.' },
  { icon: Share2, title: 'Publica e partilha', text: 'Publica a tua foto ou vídeo e manda o link à malta para votarem em ti.' },
  { icon: Trophy, title: 'Ganha o prémio', text: 'Quando o desafio fecha, quem tiver mais votos leva o prémio da marca.' },
];
const STEP_MS = 5000;

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(m.matches);
    const on = (e) => setReduced(e.matches);
    m.addEventListener?.('change', on);
    return () => m.removeEventListener?.('change', on);
  }, []);
  return reduced;
}

// Aparece a subir quando entra no ecrã (uma só vez).
function Reveal({ children, className = '', delay = 0, as: Tag = 'div' }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) { setShown(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref} className={`${shown ? 'animate-rise' : 'opacity-0'} ${className}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </Tag>
  );
}

// Uma faixa de imagens a deslizar sem fim (a lista vai duplicada).
function MarqueeRow({ items, reverse = false }) {
  const doubled = [...items, ...items];
  return (
    <div className="group/row overflow-hidden">
      <div
        className={`flex w-max gap-3 ${reverse ? 'animate-marquee-reverse' : 'animate-marquee'} group-hover/row:[animation-play-state:paused]`}
      >
        {doubled.map((item, i) => (
          <div key={`${item.key}-${i}`} aria-hidden={i >= items.length} className="h-32 sm:h-52 md:h-60 flex-shrink-0">
            {item.src ? (
              <a href={`/challenge/${item.id}`} tabIndex={i >= items.length ? -1 : 0} className="block h-full aspect-video rounded-2xl overflow-hidden bg-night-soft">
                <img src={item.src} alt={item.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.04]" />
              </a>
            ) : (
              <div className={`h-full aspect-[4/5] rounded-2xl ${item.gradient} p-4 flex flex-col justify-between`}>
                <span className="text-3xl sm:text-4xl" aria-hidden="true">{item.emoji}</span>
                <span className="display-tight text-xl sm:text-2xl">{item.tag}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// Cada capa aparece uma só vez (são imagens pesadas); os quadrados de tema
// enchem o resto e separam as capas umas das outras.
function buildRows(covers) {
  const tiles = TAGS.map((t, i) => ({ ...t, key: t.tag, gradient: TILE_GRADIENTS[i % TILE_GRADIENTS.length] }));
  const pics = covers.slice(0, 6).map(c => ({ ...c, key: c.id }));
  const rowPics = [pics.filter((_, i) => i % 2 === 0), pics.filter((_, i) => i % 2 === 1)];
  return rowPics.map((mine, r) => {
    const own = r === 0 ? tiles : [...tiles].reverse();
    const row = [];
    let t = r * 2;
    mine.forEach(p => { row.push(own[t++ % own.length], p, own[t++ % own.length]); });
    while (row.length < 8) row.push(own[t++ % own.length]);
    return row.map((item, i) => ({ ...item, key: `${item.key}-${i}` }));
  });
}

function ChallengeCard({ c }) {
  const prize = firstPrize(c);
  const sponsored = c.type === 'sponsored' && c.sponsor;
  return (
    <a
      href={`/challenge/${c.id}`}
      className="group snap-start flex-shrink-0 w-[78%] sm:w-[46%] lg:w-[31.5%] rounded-2xl bg-night-soft border border-night-line overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-200"
    >
      <div className="relative aspect-video bg-night">
        {c.coverImage ? (
          <img src={c.coverImage} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary-600 to-azul-600" />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 font-display text-[11px] font-semibold text-night">
          {sponsored ? c.sponsor : 'Comunidade'}
        </span>
      </div>
      <div className="p-4">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-200">{timeLeftLabel(c.endsAt)}</p>
        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-white line-clamp-2">{c.title}</h3>
        {!!prize && <p className="mt-1 text-sm text-night-mute line-clamp-1">🎁 {prize}</p>}
        <p className="mt-4 inline-flex items-center gap-1 font-display text-sm font-semibold text-white">
          Ver desafio <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </p>
      </div>
    </a>
  );
}

function ChallengesStrip({ open, soon, loading }) {
  const scroller = useRef(null);
  const list = open.length ? open : soon;
  const scrollBy = (dir) => {
    const el = scroller.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' });
  };
  return (
    <section id="desafios" className="max-w-6xl mx-auto px-5 pt-16 md:pt-20">
      <Reveal className="rounded-[28px] bg-night text-white p-5 sm:p-7 md:p-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="display-tight text-3xl sm:text-4xl">{open.length ? 'A decorrer' : 'Em breve'}<span className="text-primary-200">.</span></h2>
            <p className="mt-2 text-sm text-night-mute">
              {open.length ? 'Desafios abertos agora. Entra pela app e publica a tua.' : 'Os próximos desafios. Ativa as notificações na app.'}
            </p>
          </div>
          {list.length > 1 && (
            <div className="hidden sm:flex gap-2">
              <button type="button" onClick={() => scrollBy(-1)} aria-label="Anteriores" className="w-10 h-10 rounded-full border border-night-line hover:bg-night-soft flex items-center justify-center">
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => scrollBy(1)} aria-label="Seguintes" className="w-10 h-10 rounded-full bg-white text-night hover:bg-primary-50 flex items-center justify-center">
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="mt-6 flex gap-4 overflow-hidden" aria-hidden="true">
            {[0, 1, 2].map(i => <div key={i} className="flex-shrink-0 w-[78%] sm:w-[46%] lg:w-[31.5%] aspect-[4/3] rounded-2xl bg-night-soft animate-pulse" />)}
          </div>
        ) : list.length ? (
          <div ref={scroller} className="mt-6 flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {list.map(c => <ChallengeCard key={c.id} c={c} />)}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-night-line p-8 text-center">
            <p className="font-display text-lg font-semibold">Novos desafios a caminho.</p>
            <p className="mt-1 text-sm text-night-mute">Baixa a app e recebe um aviso quando abrir o próximo.</p>
          </div>
        )}
      </Reveal>
    </section>
  );
}

function HowItWorks() {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (reduced || paused) return undefined;
    const t = setTimeout(() => setStep(s => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(t);
  }, [step, reduced, paused]);
  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <section id="como-funciona" className="mt-16 md:mt-20 bg-night text-white">
      <div className="max-w-6xl mx-auto px-5 py-16 md:py-24 grid gap-10 md:grid-cols-2 md:items-center">
        <Reveal>
          <Eyebrow light>Como funciona</Eyebrow>
          <h2 className="mt-4 display-tight text-4xl sm:text-5xl md:text-6xl">
            Do teu telemóvel ao prémio em três passos<span className="text-primary-200">.</span>
          </h2>
          <p className="mt-5 max-w-md text-night-mute leading-relaxed">
            Sem complicações: publicas, a malta vota e quem tiver mais votos quando o desafio fecha ganha.
          </p>
          <a href={APP_DOWNLOAD_URL} className="mt-8 inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-white text-night hover:bg-primary-50 font-display font-semibold text-[15px] transition-colors">
            Baixar a app <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </Reveal>

        <Reveal delay={120} className="rounded-[28px] bg-night-soft border border-night-line p-6 sm:p-8">
          <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <div className="flex items-start justify-between gap-6 min-h-[190px]" aria-live="polite">
              <div key={step} className="animate-rise">
                <span className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-extrabold tracking-tight">{current.title}</h3>
                <p className="mt-2 text-night-mute leading-relaxed max-w-sm">{current.text}</p>
              </div>
              <span
                className="display-tight text-7xl sm:text-8xl text-transparent select-none"
                style={{ WebkitTextStroke: '1.5px rgba(255,255,255,0.28)' }}
                aria-hidden="true"
              >
                0{step + 1}
              </span>
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3" role="tablist" aria-label="Passos">
              {STEPS.map((s, i) => (
                <button
                  key={s.title}
                  type="button"
                  role="tab"
                  aria-selected={i === step}
                  onClick={() => setStep(i)}
                  className="text-left group"
                >
                  <span className="block h-1 rounded-full bg-night-line overflow-hidden">
                    <span
                      key={`${step}-${i}`}
                      className={`block h-full rounded-full bg-white ${i < step ? 'w-full' : i === step ? (reduced || paused ? 'w-full' : 'animate-fill-step') : 'w-0'}`}
                    />
                  </span>
                  <span className={`mt-2 block font-display text-xs ${i === step ? 'text-white' : 'text-night-mute group-hover:text-white/80'}`}>
                    0{i + 1} · {s.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function ForBrands() {
  const perks = ['O teu produto como prémio', 'Relatório no fim do desafio', 'Contactos de quem aceitar', 'Público por província e idade'];
  return (
    <section id="marcas" className="max-w-6xl mx-auto px-5 pt-20 md:pt-28">
      <Reveal className="border-t border-paper-line pt-10">
        <Eyebrow>Para marcas</Eyebrow>
        <div className="mt-5 grid gap-8 md:grid-cols-[1.6fr_1fr] md:items-end">
          <h2 className="display-tight text-[44px] leading-[0.98] sm:text-6xl md:text-7xl">
            Lança um desafio<span className="text-primary-600">.</span> Põe a malta a criar<span className="text-primary-600">.</span> Nós tratamos do resto<span className="text-primary-600">.</span>
          </h2>
          <div className="md:pb-2">
            <p className="text-neutral-600 leading-relaxed">
              A tua marca no centro de um desafio: as pessoas publicam, partilham com os amigos e votam. Tu ficas com a atenção e os resultados.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={BRAND_MAIL} className={btnDark}>Fala connosco <ArrowRight className="w-4 h-4" aria-hidden="true" /></a>
              <a href="#como-funciona" className={btnSecondary}>Como funciona</a>
            </div>
          </div>
        </div>
        <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-paper-line pt-5 text-sm text-neutral-600">
          {perks.map(p => (
            <li key={p} className="inline-flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-600" aria-hidden="true" />{p}
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}

function SpinningBadge() {
  return (
    <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex-shrink-0" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="absolute inset-0 animate-spin-slow">
        <defs>
          <path id="badge-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
        </defs>
        <text className="fill-white/70" style={{ fontFamily: '"Plus Jakarta Sans", system-ui', fontSize: 11, fontWeight: 600, letterSpacing: '0.22em' }}>
          <textPath href="#badge-circle">POSTA · VOTA · GANHA · #VOTASNAP ·</textPath>
        </text>
      </svg>
      <img src="/logo-mark.png" alt="" className="absolute inset-0 m-auto w-12 h-12" />
    </div>
  );
}

function FinalCta() {
  const rows = [
    { n: '01', label: 'Baixar a app', href: APP_DOWNLOAD_URL },
    { n: '02', label: 'Ver desafios abertos', href: '#desafios' },
    { n: '03', label: 'Lançar um desafio', href: BRAND_MAIL },
  ];
  return (
    <section className="mt-20 md:mt-28 bg-night text-white">
      <div className="max-w-6xl mx-auto px-5 pt-16 md:pt-24 pb-6">
        <div className="flex items-end justify-between gap-6">
          <Reveal>
            <Eyebrow light>VotaSnap</Eyebrow>
            <h2 className="mt-4 display-tight text-5xl sm:text-6xl md:text-8xl">
              Pronto para<br />entrar<span className="text-primary-200">?</span>
            </h2>
          </Reveal>
          <SpinningBadge />
        </div>
        <ul className="mt-12 border-t border-night-line">
          {rows.map(r => (
            <li key={r.n} className="border-b border-night-line">
              <a href={r.href} className="group flex items-center gap-5 py-6 sm:py-8">
                <span className="font-display text-xs text-night-mute w-6">{r.n}</span>
                <span className="flex-1 display-tight text-2xl sm:text-4xl md:text-5xl text-white/45 group-hover:text-white transition-colors">
                  {r.label}
                </span>
                <ArrowUpRight className="w-6 h-6 sm:w-8 sm:h-8 text-white/45 group-hover:text-white group-hover:-translate-y-1 group-hover:translate-x-1 transition-all" aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [data, setData] = useState({ open: [], soon: [], covers: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetchHomeChallenges(controller.signal)
      .then(setData)
      .catch(() => undefined)
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const [rowA, rowB] = buildRows(data.covers);
  const openCount = data.open.length;

  return (
    <PublicLayout title="VotaSnap — Posta. Vota. Ganha." showDownload nav>
      {/* Topo: faixas de capas a deslizar, depois o título grande */}
      <section className="pt-2 md:pt-4">
        <div className="space-y-3 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
          <MarqueeRow items={rowA} />
          <MarqueeRow items={rowB} reverse />
        </div>

        <div className="max-w-6xl mx-auto px-5 pt-10 md:pt-14 grid gap-8 md:grid-cols-[1.5fr_1fr] md:items-end">
          <Reveal>
            <p className="inline-flex items-center gap-2 font-display text-sm text-neutral-600">
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-emerald-500 animate-pulse-dot" />
              </span>
              {loading ? 'Desafios todas as semanas' : openCount ? `${openCount} ${openCount === 1 ? 'desafio a decorrer' : 'desafios a decorrer'}` : 'Novos desafios a caminho'}
            </p>
            <h1 className="mt-4 display-tight text-[64px] sm:text-8xl lg:text-[124px]">
              Posta<span className="text-primary-600">.</span> Vota<span className="text-azul-600">.</span><br />Ganha<span className="text-primary-600">.</span>
            </h1>
          </Reveal>
          <Reveal delay={120} className="md:pb-4">
            <p className="text-lg text-neutral-600 leading-relaxed">
              Desafios de fotos para a malta de Moçambique. Publica a tua, pede votos aos amigos e quem tiver mais votos leva o prémio.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <a href={APP_DOWNLOAD_URL} className={btnPrimary}>
                <Download className="w-5 h-5" aria-hidden="true" />
                Baixar na Play Store
              </a>
              <a href="#desafios" className={btnSecondary}>Ver desafios</a>
            </div>
          </Reveal>
        </div>
      </section>

      <ChallengesStrip open={data.open} soon={data.soon} loading={loading} />
      <HowItWorks />
      <ForBrands />
      <FinalCta />
    </PublicLayout>
  );
}
