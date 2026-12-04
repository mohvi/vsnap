import { Camera, Trophy, Users, Download, Megaphone } from 'lucide-react';
import PublicLayout, { btnPrimary, btnSecondary, CONTACT_EMAIL } from './PublicLayout';
import { APP_DOWNLOAD_URL } from '../config';

const STEPS = [
  { icon: Camera, title: 'ESCOLHE UM DESAFIO', text: 'Vê os desafios abertos na app e escolhe o tema que tem a tua cara.' },
  { icon: Users, title: 'PUBLICA E PARTILHA', text: 'Publica a tua foto e manda o link à malta para votarem em ti.' },
  { icon: Trophy, title: 'GANHA O PRÉMIO', text: 'Quando o desafio fecha, quem tiver mais votos leva o prémio.' },
];

export default function HomePage() {
  return (
    <PublicLayout title="VotaSnap — Posta. Vota. Ganha." showDownload={false}>
      {/* Topo */}
      <section className="max-w-5xl mx-auto px-5 pt-12 pb-14 sm:pt-20 sm:pb-20 grid gap-10 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="text-primary-700 font-bold tracking-wider text-sm mb-4">#VOTASNAP</p>
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[0.95] text-neutral-950">
            POSTA.<br />VOTA.<br />GANHA.
          </h1>
          <p className="mt-6 text-lg text-neutral-700 max-w-md leading-relaxed">
            Desafios de fotos para a malta de Moçambique. Publica a tua foto, pede votos aos amigos e
            quem tiver mais votos leva o prémio.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a href={APP_DOWNLOAD_URL} className={btnPrimary}>
              <Download className="w-5 h-5" aria-hidden="true" />
              Baixar na Play Store
            </a>
            <a href="#como-funciona" className={btnSecondary}>Como funciona</a>
          </div>
        </div>
        <img
          src="/logo512.png"
          alt=""
          width="512"
          height="512"
          loading="lazy"
          className="hidden md:block w-72 h-72 lg:w-80 lg:h-80"
        />
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="bg-neutral-50 border-y border-neutral-200 scroll-mt-4">
        <div className="max-w-5xl mx-auto px-5 py-14 sm:py-20">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-neutral-950">COMO FUNCIONA</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="bg-white border border-neutral-200 rounded-2xl p-6">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-full bg-primary-50 text-primary-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-bold text-neutral-600">PASSO {i + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-neutral-950">{title}</h3>
                <p className="mt-2 text-neutral-700 leading-relaxed">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Marcas */}
      <section className="max-w-5xl mx-auto px-5 py-14 sm:py-20">
        <div className="rounded-3xl bg-neutral-950 text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="max-w-lg">
            <Megaphone className="w-8 h-8 text-primary-200" aria-hidden="true" />
            <h2 className="mt-4 text-3xl font-black tracking-tight">TENS UMA MARCA?</h2>
            <p className="mt-3 text-neutral-300 leading-relaxed">
              Lança um desafio com o teu produto como prémio e põe a malta a criar, partilhar e votar.
            </p>
          </div>
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Desafio para a minha marca')}`}
            className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-full bg-white text-neutral-950 font-bold hover:bg-primary-50 transition-colors"
          >
            Fala connosco
          </a>
        </div>
      </section>
    </PublicLayout>
  );
}
