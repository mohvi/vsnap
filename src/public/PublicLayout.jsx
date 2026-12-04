import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Logo from '../components/ui/Logo';
import { APP_DOWNLOAD_URL } from '../config';

export const CONTACT_EMAIL = 'geral@votasnap.com';

// Botões das páginas públicas: altura mínima de 48 px e contraste ≥ 7:1.
export const btnPrimary =
  'inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full bg-primary-600 hover:bg-primary-700 text-white font-bold text-base transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';
export const btnSecondary =
  'inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-full border-2 border-neutral-900 text-neutral-900 hover:bg-neutral-100 font-bold text-base transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600';

// Título do separador e da pesquisa. O share.js já mete o título certo no HTML
// das páginas de partilha; aqui só se muda quando a página indica um.
export function usePageTitle(title) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
}

// Cabeçalho e rodapé comuns a todas as páginas públicas (fundo branco).
export default function PublicLayout({ children, title, showDownload = true }) {
  usePageTitle(title);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('public-page');
    return () => root.classList.remove('public-page');
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white text-neutral-900">
      <header className="border-b border-neutral-200">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="inline-flex items-center min-h-[44px] rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600" aria-label="VotaSnap — início">
            <Logo size={32} />
          </Link>
          {showDownload && (
            <a href={APP_DOWNLOAD_URL} className="inline-flex items-center min-h-[44px] px-4 rounded-full bg-primary-600 hover:bg-primary-700 text-white text-sm font-bold transition-colors">
              Baixar a app
            </a>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-neutral-200 bg-neutral-50">
        <div className="max-w-5xl mx-auto px-5 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-neutral-700">
          <p>© {new Date().getFullYear()} VotaSnap · Feito em Moçambique</p>
          <nav aria-label="Ligações do rodapé" className="flex flex-wrap gap-x-5 gap-y-1">
            <Link to="/policy" className="inline-flex items-center min-h-[44px] hover:text-primary-700 underline-offset-4 hover:underline">Privacidade</Link>
            <Link to="/eliminar-conta" className="inline-flex items-center min-h-[44px] hover:text-primary-700 underline-offset-4 hover:underline">Eliminar conta</Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="inline-flex items-center min-h-[44px] hover:text-primary-700 underline-offset-4 hover:underline">{CONTACT_EMAIL}</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
