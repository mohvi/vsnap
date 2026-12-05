// Peças dos relatórios em folhas A4 (marcas e relatório geral).
// Na impressão do navegador ("Guardar como PDF") cada Sheet começa numa página nova.

export function Sheet({ children, className = '' }) {
  return (
    <section className={`report-sheet bg-white text-gray-900 mx-auto w-full max-w-[210mm] shadow-xl print:shadow-none px-[14mm] py-[14mm] print:px-0 print:py-0 mb-8 print:mb-0 ${className}`}>
      {children}
    </section>
  );
}

export function SectionTitle({ n, children, hint }) {
  return (
    <div className="mb-4 border-b-2 border-brand-600 pb-1.5 flex items-end justify-between gap-3">
      <h2 className="text-[15pt] font-bold text-gray-900">
        <span className="text-brand-600 mr-2">{n}.</span>{children}
      </h2>
      {hint && <span className="text-[8pt] text-gray-500 text-right">{hint}</span>}
    </div>
  );
}

export function Kpi({ label, value, note }) {
  return (
    <div className="border border-gray-200 rounded-lg p-3 break-inside-avoid">
      <p className="text-[7.5pt] uppercase tracking-wide text-gray-500">{label}</p>
      <p className="text-[17pt] font-bold text-gray-900 leading-tight mt-0.5 tabular-nums">{value}</p>
      {note && <p className="text-[7.5pt] text-gray-500 mt-0.5">{note}</p>}
    </div>
  );
}
