import { Link } from 'react-router-dom';
import { ArrowLeft, Trash2, Smartphone, Mail, ShieldCheck } from 'lucide-react';
import PublicLayout, { CONTACT_EMAIL, btnPrimary } from './PublicLayout';

const MAILTO_LINK = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(
  'Pedido de eliminação de conta — VotaSnap'
)}&body=${encodeURIComponent(
  'Olá,\n\nGostaria de pedir a eliminação da minha conta VotaSnap.\n\nNúmero de telefone registado na conta: \n\nObrigado.'
)}`;

export default function AccountDeletion() {
  return (
    <PublicLayout title="Eliminar conta · VotaSnap">
      <div className="max-w-2xl mx-auto px-5 md:px-8 pt-6 pb-20">

        <Link
          to="/policy"
          className="inline-flex items-center gap-2 min-h-[44px] mb-6 text-neutral-700 hover:text-primary-700 text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Política de privacidade
        </Link>

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 mb-4">
          <Trash2 className="w-3.5 h-3.5 text-red-700" />
          <span className="text-xs font-semibold uppercase tracking-wider text-red-700">
            Eliminação de conta
          </span>
        </div>

        <h1 className="text-3xl md:text-4xl font-bold text-neutral-950 tracking-tight mb-3">
          Eliminar a tua conta VotaSnap
        </h1>
        <p className="text-neutral-700 text-sm md:text-base leading-relaxed mb-10 max-w-xl">
          Podes eliminar a tua conta e todos os dados associados a qualquer momento. Isto remove
          permanentemente o teu perfil, participações, votos e avatar, e não pode ser revertido.
        </p>

        <div className="space-y-4">

          {/* Opção 1 — dentro da app */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-primary-600 to-azul-600 bg-opacity-10">
                <Smartphone className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-neutral-950 text-lg font-semibold">Pela app (recomendado)</h2>
            </div>
            <p className="text-neutral-700 text-sm leading-relaxed mb-3">
              Se ainda tens a app VotaSnap instalada, a forma mais rápida é eliminar a conta
              diretamente por lá — a eliminação é imediata.
            </p>
            <ol className="text-neutral-700 text-sm space-y-1.5 list-none">
              <li className="flex gap-2"><span className="text-primary-700 font-semibold">1.</span><span>Abre a app VotaSnap e entra na tua conta</span></li>
              <li className="flex gap-2"><span className="text-primary-700 font-semibold">2.</span><span>Vai a <strong className="text-neutral-950">Perfil</strong></span></li>
              <li className="flex gap-2"><span className="text-primary-700 font-semibold">3.</span><span>Desce até <strong className="text-neutral-950">Zona de risco</strong> → <strong className="text-neutral-950">Eliminar a minha conta</strong></span></li>
              <li className="flex gap-2"><span className="text-primary-700 font-semibold">4.</span><span>Confirma escrevendo <strong className="text-neutral-950">ELIMINAR</strong></span></li>
            </ol>
          </div>

          {/* Opção 2 — sem acesso à app */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 bg-opacity-10">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-neutral-950 text-lg font-semibold">Sem acesso à app</h2>
            </div>
            <p className="text-neutral-700 text-sm leading-relaxed mb-4">
              Se já não tens a app instalada ou não consegues entrar na tua conta, envia-nos um
              pedido por email com o número de telefone associado à conta. Processamos a eliminação
              manualmente em até <strong className="text-neutral-950">7 dias úteis</strong>.
            </p>
            <a
              href={MAILTO_LINK}
              className={btnPrimary}
            >
              <Mail className="w-5 h-5" aria-hidden="true" />
              Pedir eliminação por email
            </a>
          </div>

          {/* O que é apagado */}
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="w-4 h-4 text-green-700" />
              <h3 className="text-neutral-950 text-sm font-semibold">O que é eliminado</h3>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                'Perfil (nome, username, bio, avatar)',
                'Fotos e vídeos submetidos aos desafios',
                'Votos dados e recebidos',
                'Conta de acesso (número de telefone)',
              ].map((item) => (
                <div key={item} className="flex items-start gap-2 text-neutral-700 text-xs">
                  <span className="w-1 h-1 rounded-full bg-primary-600 mt-1.5 flex-shrink-0" />
                  {item}
                </div>
              ))}
            </div>
            <p className="text-neutral-600 text-xs mt-4 leading-relaxed">
              Alguns registos podem ser retidos por período adicional quando exigido por lei ou
              para prevenção de fraude, conforme descrito na nossa{' '}
              <Link to="/policy" className="text-primary-700 hover:text-primary-800">Política de Privacidade</Link>.
            </p>
          </div>

        </div>
      </div>
    </PublicLayout>
  );
}