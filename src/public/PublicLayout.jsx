import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import Logo from '../components/ui/Logo';
import { APP_DOWNLOAD_URL } from '../config';

export const CONTACT_EMAIL = 'geral@votasnap.com';

const focus = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// Botões das páginas públicas: pílulas com altura mínima de 48 px.
export const btnPrimary =
  `inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-primary-600 hover:bg-primary-700 text-white font-display font-semibold text-[15px] transition-[background-color,transform] active:scale-[.98] ${focus}`;
export const btnSecondary =
  `inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-white border border-paper-line text-night hover:border-night font-display font-semibold text-[15px] transition-[border-color,transform] active:scale-[.98] ${focus}`;
export const btnDark =
  `inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-night hover:bg-night-soft text-white font-display font-semibold text-[15px] transition-[background-color,transform] active:scale-[.98] ${focus}`;

// Título do separador e da pesquisa. O share.js já mete o título certo no HTML
// das páginas de partilha; aqui só se muda quando a página indica um.
export function usePageTitle(title) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

// Etiqueta pequena por cima dos títulos ("COMO FUNCIONA").
export function Eyebrow({ children, light = false, className = '' }) {
  return (
    <p className={`font-display text-[11px] font-semibold uppercase tracking-[0.18em] ${light ? 'text-night-mute' : 'text-neutral-500'} ${className}`}>
      {children}
    </p>
  );
}

// Cabeçalho e rodapé comuns a todas as páginas públicas.
// `nav` mostra os atalhos da página inicial (Desafios, Como funciona, Marcas).
export default function PublicLayout({ children, title, showDownload = true, nav = false }) {
  usePageTitle(title);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('public-page');
    return () => root.classList.remove('public-page');
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-paper text-night">
      <header
        className={`sticky top-0 z-40 transition-[background-color,box-shadow] duration-300 ${
          scrolled ? 'bg-paper/85 backdrop-blur-md shadow-[0_1px_0_rgba(22,20,29,0.06)]' : 'bg-paper'
        }`}
      >
        <div className="max-w-6xl mx-auto px-5 h-16 md:h-[72px] flex items-center justify-between gap-4">
          <Link to="/" className={`inline-flex items-center min-h-[44px] rounded-lg ${focus}`} aria-label="VotaSnap — início">
            <Logo size={30} />
          </Link>
          {nav && (
            <nav aria-label="Secções" className="hidden md:flex items-center gap-8 font-display text-[15px] text-night/80">
              <a href="#desafios" className="hover:text-night transition-colors">Desafios</a>
              <a href="#como-funciona" className="hover:text-night transition-colors">Como funciona</a>
              <a href="#marcas" className="hover:text-night transition-colors">Para marcas</a>
            </nav>
          )}
          {showDownload && (
            <a href={APP_DOWNLOAD_URL} className={`${btnDark} !min-h-[44px] !px-5 !text-sm`}>
              Baixar a app
            </a>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-night text-white">
        <div className="max-w-6xl mx-auto px-5 pt-12 pb-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
            <div className="max-w-xs">
              <Logo size={30} tone="light" />
              <p className="mt-4 text-sm text-night-mute leading-relaxed">
                Desafios de fotos para a malta de Moçambique. Posta, pede votos e ganha prémios das marcas.
              </p>
            </div>
            <nav aria-label="Ligações do rodapé" className="grid grid-cols-2 gap-x-12 gap-y-1 text-sm">
              <p className="col-span-2 font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-night-mute mb-2">VotaSnap</p>
              <a href={APP_DOWNLOAD_URL} className="inline-flex items-center gap-1 min-h-[40px] text-white/85 hover:text-white">Baixar a app <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" /></a>
              <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center min-h-[40px] text-white/85 hover:text-white">{CONTACT_EMAIL}</a>
              <Link to="/policy" className="inline-flex items-center min-h-[40px] text-white/85 hover:text-white">Privacidade</Link>
              <Link to="/eliminar-conta" className="inline-flex items-center min-h-[40px] text-white/85 hover:text-white">Eliminar conta</Link>
            </nav>
          </div>
          <div className="mt-10 pt-6 border-t border-night-line flex flex-col sm:flex-row sm:justify-between gap-2 text-xs text-night-mute">
            <p>© {new Date().getFullYear()} VotaSnap · Feito em Moçambique</p>
            <p>Posta. Vota. Ganha.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
