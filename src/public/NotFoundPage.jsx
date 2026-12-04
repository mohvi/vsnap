import { Link } from 'react-router-dom';
import PublicLayout, { btnPrimary } from './PublicLayout';

export default function NotFoundPage() {
  return (
    <PublicLayout title="Página não encontrada · VotaSnap">
      <section className="max-w-xl mx-auto px-5 py-20 text-center">
        <p className="text-primary-700 font-bold tracking-wider text-sm">ERRO 404</p>
        <h1 className="mt-3 text-4xl font-black tracking-tight text-neutral-950">ESTA PÁGINA NÃO EXISTE</h1>
        <p className="mt-4 text-neutral-700">O link pode estar errado ou a página já saiu do ar.</p>
        <Link to="/" className={`${btnPrimary} mt-8`}>Voltar ao início</Link>
      </section>
    </PublicLayout>
  );
}
