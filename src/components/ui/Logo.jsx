// Logótipo único do VotaSnap (o visto roxo/azul) com o nome ao lado.
// `tone` muda só a cor do texto: "light" em fundos escuros, "dark" em fundos claros.
export default function Logo({ size = 32, tone = 'dark', showName = true, subtitle, className = '' }) {
  const nameColor = tone === 'light' ? 'text-white' : 'text-neutral-950';
  return (
    <span className={`inline-flex items-center gap-2 min-w-0 ${className}`}>
      <img src="/logo-mark.png" alt={showName ? '' : 'VotaSnap'} width={size} height={size} className="flex-shrink-0" style={{ width: size, height: size }} />
      {showName && (
        <span className="min-w-0 leading-tight">
          <span className={`block font-extrabold tracking-tight ${nameColor}`} style={{ fontSize: Math.round(size * 0.56) }}>
            VotaSnap
          </span>
          {subtitle && <span className="block text-[11px] font-medium uppercase tracking-wider text-gray-400">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}
