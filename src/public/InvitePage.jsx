import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Download, ExternalLink, UserPlus } from 'lucide-react';
import PublicLayout, { btnPrimary, btnSecondary } from './PublicLayout';
import { APP_DOWNLOAD_URL } from '../config';

const CLIPBOARD_PREFIX = 'VOTASNAP-CONVITE:';
const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;

// Na Play Store o código segue no `referrer` e a app lê-o na primeira abertura.
function downloadUrl(code) {
  if (!APP_DOWNLOAD_URL.includes('play.google.com')) return APP_DOWNLOAD_URL;
  const sep = APP_DOWNLOAD_URL.includes('?') ? '&' : '?';
  return `${APP_DOWNLOAD_URL}${sep}referrer=${encodeURIComponent(`invite=${code}`)}`;
}

async function copyCode(code) {
  const text = `${CLIPBOARD_PREFIX}${code}`;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Navegadores antigos: textarea temporária.
    const el = document.createElement('textarea');
    el.value = text;
    document.body.appendChild(el);
    el.select();
    try { document.execCommand('copy'); } catch { /* sem área de transferência */ }
    el.remove();
  }
}

// /invite/{username}: abre a app se estiver instalada; senão, ao descarregar,
// deixa o código na área de transferência (APK e iPhone) e no referrer da
// Play Store, para a app atribuir o convite sozinha na primeira abertura.
export default function InvitePage() {
  const { code: raw = '' } = useParams();
  const code = raw.toLowerCase();
  const valid = USERNAME_RE.test(code);
  const deepLink = `votasnap://invite/${encodeURIComponent(code)}`;

  useEffect(() => {
    if (valid) window.location.href = deepLink;
  }, [deepLink, valid]);

  const download = async () => {
    if (valid) await copyCode(code);
    window.location.href = downloadUrl(code);
  };

  return (
    <PublicLayout showDownload={false}>
      <section className="max-w-md mx-auto px-5 py-10 sm:py-16">
        <span className="w-14 h-14 rounded-full bg-primary-50 text-primary-700 flex items-center justify-center">
          <UserPlus className="w-7 h-7" aria-hidden="true" />
        </span>
        <p className="mt-6 text-primary-700 font-bold tracking-wider text-sm">CONVITE</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-neutral-950 break-words">
          {valid ? `@${code} convidou-te para o VotaSnap` : 'Junta-te ao VotaSnap'}
        </h1>
        <p className="mt-3 text-neutral-700 leading-relaxed">
          Publica fotos em desafios, vota nas melhores e ganha prémios.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <button type="button" onClick={download} className={btnPrimary}>
            <Download className="w-5 h-5" aria-hidden="true" />
            Baixar a app
          </button>
          {valid && (
            <a href={deepLink} className={btnSecondary}>
              <ExternalLink className="w-5 h-5" aria-hidden="true" />
              Já tenho a app
            </a>
          )}
        </div>
        {valid && (
          <p className="mt-4 text-sm text-neutral-600">
            O convite fica guardado: quando criares a conta na app, conta logo para @{code}.
          </p>
        )}
      </section>
    </PublicLayout>
  );
}
