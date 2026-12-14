import { ArrowRight, Check } from 'lucide-react';
import { useState } from 'react';
import { LUMA_PACKAGES, LUMA_SERVICES } from '../data/lumaStatic.ts';

interface ServicesSectionProps {
  onSelectServiceForContact: (service: string, planType: 'Fee mensual' | 'Proyecto puntual') => void;
}

export function ServicesSection({ onSelectServiceForContact }: ServicesSectionProps) {
  const [selectedGoal, setSelectedGoal] = useState<'ventas' | 'presencia' | 'marca'>('ventas');

  const recommendation =
    selectedGoal === 'ventas'
      ? {
          service: 'Tráfico pago',
          plan: 'Fee mensual' as const,
          headline: 'Tráfico pago + plan de 90 días',
          summary:
            'Activamos campañas de búsqueda y video enfocadas en generar contactos y ventas medibles desde el primer mes, con reporte en dólares.',
        }
      : selectedGoal === 'presencia'
        ? {
            service: 'Redes sociales',
            plan: 'Fee mensual' as const,
            headline: 'Redes sociales + Contenido editorial',
            summary:
              'Construimos presencia constante con piezas cercanas y contenido útil para aumentar consultas locales en tu ciudad.',
          }
        : {
            service: 'Branding',
            plan: 'Proyecto puntual' as const,
            headline: 'Proyecto puntual de Branding',
            summary:
              'Renovamos tu logotipo, paleta, tipografía y guía de tono de voz en 4 a 6 semanas para dar coherencia a cada punto de contacto.',
          };

  return (
    <section id="servicios" className="border-b border-[#2B2B2B]/10 bg-[#F3EFE7] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Servicios y soluciones
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#17545E] sm:text-4xl">
              Cuatro disciplinas integradas para que cada dólar trabaje mejor
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#2B2B2B]/80">
            Trabajamos con fee mensual recurrente o por proyecto puntual, según la etapa y el ritmo
            de tu empresa.
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {LUMA_SERVICES.map((service) => (
            <article
              key={service.id}
              className={`flex flex-col justify-between rounded-2xl border border-[#2B2B2B]/10 bg-white p-7 ${
                service.featured ? 'lg:col-span-2' : 'lg:col-span-1'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-display text-xl font-bold text-[#E0812F] tabular-nums">
                    {service.number}.
                  </span>
                  <span className="text-xs font-medium text-[#2B2B2B]/60">{service.subtitle}</span>
                </div>
                <h3 className="mt-3 text-xl font-bold text-[#17545E] sm:text-2xl">
                  {service.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#2B2B2B]/85 sm:text-base">
                  {service.description}
                </p>

                <ul className="mt-5 space-y-2.5 border-t border-[#2B2B2B]/10 pt-4 text-sm text-[#2B2B2B]/85">
                  {service.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#17545E]"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onSelectServiceForContact(
                      service.id,
                      service.id === 'Branding' ? 'Proyecto puntual' : 'Fee mensual',
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#17545E] transition-colors duration-150 hover:text-[#E0812F]"
                >
                  Cotizar {service.id.toLowerCase()}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>

        {/* Interactive Focus Selector */}
        <div className="mt-12 rounded-2xl border border-[#2B2B2B]/12 bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
                Selector rápido de enfoque
              </p>
              <h3 className="mt-1.5 text-xl font-bold text-[#17545E] sm:text-2xl">
                ¿Qué necesita hoy tu negocio con mayor urgencia?
              </h3>
              <div
                className="mt-5 inline-flex flex-wrap gap-1.5 rounded-xl bg-[#F3EFE7] p-1.5"
                role="tablist"
                aria-label="Objetivo principal del negocio"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedGoal === 'ventas'}
                  onClick={() => setSelectedGoal('ventas')}
                  className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 sm:text-sm ${
                    selectedGoal === 'ventas'
                      ? 'bg-[#17545E] text-white'
                      : 'text-[#2B2B2B]/75 hover:text-[#17545E]'
                  }`}
                >
                  Generar ventas rápidas
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedGoal === 'presencia'}
                  onClick={() => setSelectedGoal('presencia')}
                  className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 sm:text-sm ${
                    selectedGoal === 'presencia'
                      ? 'bg-[#17545E] text-white'
                      : 'text-[#2B2B2B]/75 hover:text-[#17545E]'
                  }`}
                >
                  Consolidar comunidad local
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedGoal === 'marca'}
                  onClick={() => setSelectedGoal('marca')}
                  className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 sm:text-sm ${
                    selectedGoal === 'marca'
                      ? 'bg-[#17545E] text-white'
                      : 'text-[#2B2B2B]/75 hover:text-[#17545E]'
                  }`}
                >
                  Renovar identidad visual
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 border-t border-[#2B2B2B]/10 pt-6 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div>
                <p className="text-xs font-medium text-[#2B2B2B]/60">
                  Recomendación Luma · Modalidad {recommendation.plan}
                </p>
                <h4 className="mt-1 text-lg font-bold text-[#17545E]">{recommendation.headline}</h4>
                <p className="mt-2 text-sm leading-relaxed text-[#2B2B2B]/80">
                  {recommendation.summary}
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() =>
                    onSelectServiceForContact(recommendation.service, recommendation.plan)
                  }
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E0812F] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#c97024]"
                >
                  Solicitar este plan
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Products / Packages Catalog */}
        <div id="productos" className="mt-16 border-t border-[#2B2B2B]/10 pt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Planes y paquetes
            </p>
            <h3 className="mt-2 text-2xl font-bold text-[#17545E] sm:text-3xl">
              Formatos de contratación simples y sin sorpresas
            </h3>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {LUMA_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className={`flex flex-col justify-between rounded-2xl border p-7 ${
                  pkg.highlighted
                    ? 'border-[#17545E] bg-[#17545E] text-white'
                    : 'border-[#2B2B2B]/12 bg-white text-[#2B2B2B]'
                }`}
              >
                <div>
                  <p
                    className={`text-xs font-medium ${
                      pkg.highlighted ? 'text-white/75' : 'text-[#2B2B2B]/65'
                    }`}
                  >
                    {pkg.audience} · {pkg.modality}
                  </p>
                  <h4
                    className={`mt-2 text-xl font-bold ${
                      pkg.highlighted ? 'text-white' : 'text-[#17545E]'
                    }`}
                  >
                    {pkg.name}
                  </h4>
                  <p
                    className={`mt-1 text-xs font-medium ${
                      pkg.highlighted ? 'text-[#E0812F]' : 'text-[#E0812F]'
                    }`}
                  >
                    {pkg.cadence}
                  </p>
                  <p
                    className={`mt-3 text-sm leading-relaxed ${
                      pkg.highlighted ? 'text-white/85' : 'text-[#2B2B2B]/80'
                    }`}
                  >
                    {pkg.summary}
                  </p>

                  <ul
                    className={`mt-5 space-y-2.5 border-t pt-4 text-sm ${
                      pkg.highlighted
                        ? 'border-white/15 text-white/90'
                        : 'border-[#2B2B2B]/10 text-[#2B2B2B]/85'
                    }`}
                  >
                    {pkg.includes.map((line) => (
                      <li key={line} className="flex items-start gap-2.5">
                        <Check
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            pkg.highlighted ? 'text-[#E0812F]' : 'text-[#17545E]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  <button
                    type="button"
                    onClick={() => onSelectServiceForContact(pkg.recommendedService, pkg.modality)}
                    className={`w-full cursor-pointer rounded-lg px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150 ${
                      pkg.highlighted
                        ? 'bg-[#E0812F] text-white hover:bg-[#c97024]'
                        : 'bg-[#17545E] text-white hover:bg-[#12424a]'
                    }`}
                  >
                    Solicitar propuesta
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
