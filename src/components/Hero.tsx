import { ArrowRight, CreditCard } from 'lucide-react';
import { HERO_STUDIO_IMAGE } from '../data/lumaStatic.ts';
import type { AgencyAnalytics } from '../types.ts';

interface HeroProps {
  analytics: AgencyAnalytics;
  onPrimaryAction: () => void;
  onExploreServices: () => void;
  onExplorePlans: () => void;
}

export function Hero({
  analytics,
  onPrimaryAction,
  onExploreServices,
  onExplorePlans,
}: HeroProps) {
  return (
    <section id="inicio" className="border-b border-[#2B2B2B]/10 bg-[#F3EFE7] pt-10 pb-14 lg:pt-14 lg:pb-16">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Agencia de marketing digital · São Paulo desde 2018
            </p>
            <h1
              className="mt-3 font-bold tracking-tight text-[#17545E]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: 1.12 }}
            >
              Marketing claro y medible para hacer crecer tu pyme
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#2B2B2B]/85 sm:text-lg">
              Ayudamos a pequeñas y medianas empresas a vender más con tráfico pago, redes sociales,
              contenido y branding. Sin glosarios complejos: cada mes te mostramos qué hicimos,
              cuánto retornó en dólares y qué sigue.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onPrimaryAction}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E0812F] px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#c97024] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17545E]"
              >
                Solicitar diagnóstico
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onExplorePlans}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#17545E]/30 bg-white px-5 py-3.5 text-sm font-semibold text-[#17545E] whitespace-nowrap shrink-0 transition-colors duration-150 hover:border-[#17545E] hover:bg-[#17545E]/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17545E]"
              >
                <CreditCard className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
                Planes y pago Polar
              </button>
              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-3 text-sm font-semibold text-[#17545E] whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#17545E]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17545E]"
              >
                Explorar servicios
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 overflow-hidden rounded-2xl border border-[#2B2B2B]/10 bg-[#17545E] sm:h-96 lg:h-full lg:min-h-[420px]">
              <img
                src={HERO_STUDIO_IMAGE}
                alt="Equipo de Luma Marketing reunido alrededor de una mesa de madera en su estudio de São Paulo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17545E]/65 via-transparent to-transparent" />
              <div className="absolute right-6 bottom-5 left-6 flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-white/95">
                <span>Capital e interior de São Paulo</span>
                <span>Respuesta garantizada en máx. 1 día hábil</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column KPI proof strip below the split */}
        <div className="mt-12 grid grid-cols-2 gap-6 border-t border-[#2B2B2B]/10 pt-8 md:grid-cols-4">
          <div>
            <p className="font-display text-2xl font-bold text-[#17545E] tabular-nums sm:text-3xl">
              +{analytics.activeAccounts}
            </p>
            <p className="mt-1 text-sm text-[#2B2B2B]/75">
              Cuentas pymes activas atendidas en 9 segmentos
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-[#E0812F] tabular-nums sm:text-3xl">
              {analytics.paidTrafficGrowthLabel}
            </p>
            <p className="mt-1 text-sm text-[#2B2B2B]/75">
              Crecimiento en tráfico pago ({analytics.periodLabel})
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-[#17545E] tabular-nums sm:text-3xl">
              {analytics.teamMembers}
            </p>
            <p className="mt-1 text-sm text-[#2B2B2B]/75">
              Especialistas en estrategia, creatividad y datos
            </p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-[#17545E] tabular-nums sm:text-3xl">
              90 días
            </p>
            <p className="mt-1 text-sm text-[#2B2B2B]/75">
              Ciclo inicial estructurado con 3 objetivos claros
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
