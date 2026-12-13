import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, ExternalLink } from 'lucide-react';
import PublicLayout, { btnPrimary, btnSecondary } from './PublicLayout';
import { APP_DOWNLOAD_URL } from '../config';

// O api/share.js mete no HTML as tags og: do desafio ou da publicação.
// Lemos daí o título, a descrição e a imagem: nenhum pedido extra.
function readShareMeta() {
  const get = (p) => document.querySelector(`meta[property="og:${p}"]`)?.getAttribute('content') || '';
  const image = get('image');
  return {
    // open | ended | winner (ver api/share.js)
    status: document.querySelector('meta[name="votasnap:status"]')?.getAttribute('content') || 'open',
    title: get('title'),
    description: get('description'),
    // A imagem genérica do site não acrescenta nada aqui.
    image: image && !image.endsWith('/og-image.jpg') ? image : '',
  };
}

// Recebe links partilhados (/entry/:c/:e, /challenge/:c), tenta abrir a app
// pelo deep link e mostra o desafio com os botões para abrir ou baixar a app.
export default function SharePage() {
  const { pathname } = useLocation();
  const isEntry = pathname.startsWith('/entry/');
  const deepLink = `votasnap://${pathname.slice(1)}`;
  const meta = useMemo(readShareMeta, [pathname]);
  const [imageFailed, setImageFailed] = useState(false);
  // Se for o título genérico do site, a função não encontrou o desafio.
  const hasData = meta.title && !meta.title.startsWith('VotaSnap — ');

  useEffect(() => {
    window.location.href = deepLink;
  }, [deepLink]);

  return (
    <PublicLayout showDownload={false}>
      <section className="max-w-md mx-auto px-5 py-8 sm:py-14">
        {meta.image && !imageFailed && (
          <img
            src={meta.image}
            alt=""
            onError={() => setImageFailed(true)}
            className="w-full aspect-square object-contain rounded-3xl bg-neutral-900 mb-6"
          />
        )}

        <p className="text-primary-700 font-bold tracking-wider text-sm">
          {meta.status === 'winner' ? 'VENCEDOR DO DESAFIO'
            : meta.status === 'ended' ? (isEntry ? 'RESULTADO FINAL' : 'DESAFIO TERMINADO')
              : isEntry ? 'VOTA NESTA FOTO' : 'DESAFIO NO VOTASNAP'}
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-neutral-950 break-words">
          {hasData ? meta.title : (isEntry ? 'Esta foto está no VotaSnap' : 'Este desafio está no VotaSnap')}
        </h1>
        <p className="mt-3 text-neutral-700 leading-relaxed">
          {hasData && meta.description
            ? meta.description
            : meta.status === 'open' ? 'Abre na app para veres, votares e participares.' : 'Abre na app para veres o resultado final.'}
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <a href={deepLink} className={btnPrimary}>
            <ExternalLink className="w-5 h-5" aria-hidden="true" />
            Abrir na app
          </a>
          <a href={APP_DOWNLOAD_URL} className={btnSecondary}>
            <Download className="w-5 h-5" aria-hidden="true" />
            Ainda não tenho a app
          </a>
        </div>
        <p className="mt-4 text-sm text-neutral-600 text-center">
          Baixa grátis na Play Store e volta a abrir este link.
        </p>
      </section>
    </PublicLayout>
  );
}
