export function Spinner({ className = 'w-8 h-8' }) {
  return (
    <div
      role="status"
      aria-label="A carregar"
      className={`${className} border-2 border-brand-500 border-t-transparent rounded-full animate-spin`}
    />
  );
}

// `light`: fundo branco, para não piscar a escuro antes das páginas públicas.
export function PageLoader({ fullScreen = false, light = false, label }) {
  if (light) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div role="status" aria-label="A carregar" className="w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  return (
    <div className={`flex flex-col items-center justify-center gap-3 ${fullScreen ? 'min-h-screen bg-ink-950' : 'h-96'}`}>
      <Spinner />
      {label && <p className="text-gray-400 text-sm">{label}</p>}
    </div>
  );
}
