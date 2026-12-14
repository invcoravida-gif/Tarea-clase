import { ArrowUpRight, X } from 'lucide-react';
import { useState } from 'react';
import { CLIENT_TESTIMONIALS } from '../data/lumaStatic.ts';
import type { PortfolioCase } from '../types.ts';

interface PortfolioSectionProps {
  cases: PortfolioCase[];
  loading: boolean;
}

const SERVICE_FILTERS = ['Todos', 'Tráfico pago', 'Redes sociales', 'Contenido', 'Branding'] as const;

export function PortfolioSection({ cases, loading }: PortfolioSectionProps) {
  const [filter, setFilter] = useState<(typeof SERVICE_FILTERS)[number]>('Todos');
  const [selectedCase, setSelectedCase] = useState<PortfolioCase | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const visibleCases =
    filter === 'Todos' ? cases : cases.filter((item) => item.service === filter);

  return (
    <section id="portafolio" className="border-b border-[#2B2B2B]/10 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Portafolio · Casos reales
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#17545E] sm:text-4xl">
              Resultados concretos en pequeñas y medianas empresas
            </h2>
          </div>

          <div
            className="inline-flex flex-wrap gap-1 rounded-xl bg-[#F3EFE7] p-1"
            role="group"
            aria-label="Filtrar casos por servicio"
          >
            {SERVICE_FILTERS.map((srv) => (
              <button
                key={srv}
                type="button"
                onClick={() => setFilter(srv)}
                className={`cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  filter === srv
                    ? 'bg-[#17545E] text-white'
                    : 'text-[#2B2B2B]/75 hover:text-[#17545E]'
                }`}
              >
                {srv}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-80 animate-pulse rounded-2xl border border-[#2B2B2B]/10 bg-[#F3EFE7]"
              />
            ))}
          </div>
        ) : visibleCases.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-[#2B2B2B]/10 bg-[#F3EFE7] p-8 text-center">
            <p className="text-sm text-[#2B2B2B]/80">
              Aún no hay casos publicados en la categoría seleccionada.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {visibleCases.map((item) => {
              const showFallback = !item.imageUrl || failedImages[item.id];
              return (
                <article
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#2B2B2B]/12 bg-[#F3EFE7]"
                >
                  {showFallback ? (
                    <div className="flex h-52 flex-col justify-between bg-[#17545E] p-6 text-white">
                      <span className="text-xs font-medium text-white/75">
                        {item.service} · {item.city}
                      </span>
                      <p className="font-display text-2xl font-bold text-[#E0812F] tabular-nums">
                        {item.headlineMetric}
                      </p>
                    </div>
                  ) : (
                    <div className="relative h-60 overflow-hidden bg-[#17545E]">
                      <img
                        src={item.imageUrl}
                        alt={`Proyecto realizado para ${item.clientName} en ${item.city}`}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                        }
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                    </div>
                  )}

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="text-xs font-medium text-[#2B2B2B]/65">
                        {item.segment} · {item.city} · {item.service} · {item.timeframe}
                      </p>
                      <h3 className="mt-2 text-xl font-bold text-[#17545E]">
                        {item.clientName}
                      </h3>
                      <p className="mt-1 font-display text-lg font-bold text-[#E0812F] tabular-nums">
                        {item.headlineMetric}
                      </p>
                      <p className="mt-2.5 text-sm leading-relaxed text-[#2B2B2B]/85">
                        {item.summary}
                      </p>
                    </div>

                    <div className="mt-5 pt-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCase(item)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-[#17545E] hover:text-[#E0812F]"
                      >
                        Ver detalle del proyecto
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Adjacent Testimonials (Claim-to-Proof Adjacency) */}
        <div id="testimonios" className="mt-16 border-t border-[#2B2B2B]/10 pt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Testimonios
            </p>
            <h3 className="mt-2 text-2xl font-bold text-[#17545E] sm:text-3xl">
              Lo que cuentan quienes trabajan con Luma cada mes
            </h3>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {CLIENT_TESTIMONIALS.map((t) => (
              <blockquote
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-[#2B2B2B]/10 bg-[#F3EFE7] p-6"
              >
                <div>
                  <p className="font-display text-sm font-bold text-[#E0812F] tabular-nums">
                    {t.outcome}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-[#2B2B2B]/85 sm:text-base">
                    “{t.quote}”
                  </p>
                </div>
                <footer className="mt-5 border-t border-[#2B2B2B]/10 pt-4">
                  <p className="text-sm font-bold text-[#17545E]">{t.name}</p>
                  <p className="text-xs text-[#2B2B2B]/70">
                    {t.role} · {t.company} · {t.city}
                  </p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </div>

      {/* Case Detail Modal */}
      {selectedCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-modal-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#2B2B2B]/65">
                  {selectedCase.segment} · {selectedCase.city} · {selectedCase.service}
                </p>
                <h3 id="case-modal-title" className="mt-1 text-2xl font-bold text-[#17545E]">
                  {selectedCase.clientName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCase(null)}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#2B2B2B]/15 text-[#2B2B2B] hover:bg-[#F3EFE7]"
                aria-label="Cerrar detalle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 font-display text-xl font-bold text-[#E0812F] tabular-nums">
              {selectedCase.headlineMetric} ({selectedCase.timeframe})
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#2B2B2B]/85">
              {selectedCase.summary}
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#2B2B2B]/10 pt-5 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F3EFE7] p-4">
                <h4 className="text-sm font-bold text-[#17545E]">El desafío</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2B2B2B]/85">
                  {selectedCase.challenge}
                </p>
              </div>
              <div className="rounded-xl bg-[#F3EFE7] p-4">
                <h4 className="text-sm font-bold text-[#17545E]">Qué implementamos</h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#2B2B2B]/85">
                  {selectedCase.solution}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
