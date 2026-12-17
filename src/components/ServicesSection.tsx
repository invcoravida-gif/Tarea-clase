import { ArrowRight, Check, CreditCard, ExternalLink, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { LUMA_PACKAGES, LUMA_SERVICES, type PlanPackage } from '../data/lumaStatic.ts';
import { api } from '../lib/api.ts';
import type { PolarCheckoutLinks, PolarPackageId, UserPublic } from '../types.ts';

interface ServicesSectionProps {
  currentUser: UserPublic | null;
  polarPackageReady: Record<PolarPackageId, boolean>;
  polarCheckoutLinks: PolarCheckoutLinks;
  onSelectServiceForContact: (service: string, planType: 'Fee mensual' | 'Proyecto puntual') => void;
}

export function ServicesSection({
  currentUser,
  polarPackageReady,
  polarCheckoutLinks,
  onSelectServiceForContact,
}: ServicesSectionProps) {
  const [selectedGoal, setSelectedGoal] = useState<'ventas' | 'presencia' | 'marca'>('ventas');
  const [checkoutPkg, setCheckoutPkg] = useState<PlanPackage | null>(null);
  const [payerName, setPayerName] = useState('');
  const [payerEmail, setPayerEmail] = useState('');
  const [creatingCheckout, setCreatingCheckout] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [generatedUrl, setGeneratedUrl] = useState('');

  const openPolarModal = (pkg: PlanPackage) => {
    setCheckoutPkg(pkg);
    setPayerName(currentUser?.name || '');
    setPayerEmail(currentUser?.email || '');
    setCheckoutError('');
    setGeneratedUrl('');
  };

  const handleGeneratePolarCheckout = async (e: FormEvent) => {
    e.preventDefault();
    if (!checkoutPkg) return;
    setCreatingCheckout(true);
    setCheckoutError('');
    setGeneratedUrl('');
    try {
      const res = await api.createPolarCheckout({
        packageId: checkoutPkg.id,
        customerName: payerName.trim() || undefined,
        customerEmail: payerEmail.trim() || undefined,
      });
      setGeneratedUrl(res.checkoutUrl);
    } catch (err) {
      const directLink = polarCheckoutLinks[checkoutPkg.id as PolarPackageId];
      if (directLink) {
        setGeneratedUrl(directLink);
      } else {
        setCheckoutError(
          err instanceof Error ? err.message : 'No pudimos generar el enlace de pago en Polar.',
        );
      }
    } finally {
      setCreatingCheckout(false);
    }
  };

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
          <div className="max-w-md space-y-2">
            <p className="text-sm leading-relaxed text-[#2B2B2B]/80">
              Trabajamos con fee mensual recurrente o por proyecto puntual, según la etapa y el ritmo
              de tu empresa.
            </p>
            <a
              href="#productos"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17545E] underline underline-offset-4 hover:text-[#E0812F]"
            >
              <CreditCard className="h-3.5 w-3.5 text-[#E0812F]" aria-hidden="true" />
              Ir directo a planes y pago con Polar
            </a>
          </div>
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

        {/* Products / Packages Catalog with Polar Payment Buttons */}
        <div id="productos" className="mt-16 border-t border-[#2B2B2B]/10 pt-14">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
                Planes y paquetes
              </p>
              <h3 className="mt-2 text-2xl font-bold text-[#17545E] sm:text-3xl">
                Formatos de contratación simples y pago seguro con Polar
              </h3>
            </div>
            <p className="text-xs text-[#2B2B2B]/70">
              Puedes solicitar una propuesta personalizada o pagar directamente en línea vía Polar.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {LUMA_PACKAGES.map((pkg) => {
              const isReady = polarPackageReady[pkg.id as PolarPackageId];
              return (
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
                    <p className="mt-1 text-xs font-medium text-[#E0812F]">{pkg.cadence}</p>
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

                  <div className="mt-7 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => openPolarModal(pkg)}
                      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150 ${
                        pkg.highlighted
                          ? 'bg-[#E0812F] text-white hover:bg-[#c97024]'
                          : 'bg-[#17545E] text-white hover:bg-[#12424a]'
                      }`}
                    >
                      <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {isReady ? 'Contratar y pagar con Polar' : 'Pagar con Polar'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onSelectServiceForContact(pkg.recommendedService, pkg.modality)
                      }
                      className={`w-full cursor-pointer rounded-lg border px-5 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                        pkg.highlighted
                          ? 'border-white/25 text-white hover:bg-white/10'
                          : 'border-[#2B2B2B]/15 text-[#17545E] hover:bg-[#F3EFE7]'
                      }`}
                    >
                      Solicitar propuesta primero
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Polar Checkout Modal */}
      {checkoutPkg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="polar-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#E0812F] uppercase">
                  Checkout seguro · Polar
                </p>
                <h3 id="polar-modal-title" className="mt-1 text-xl font-bold text-[#17545E]">
                  {checkoutPkg.name}
                </h3>
                <p className="mt-0.5 text-xs text-[#2B2B2B]/70">
                  {checkoutPkg.modality} · {checkoutPkg.cadence}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutPkg(null)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#2B2B2B]/15 text-[#2B2B2B] hover:bg-[#F3EFE7]"
                aria-label="Cerrar checkout de Polar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!generatedUrl ? (
              <form onSubmit={handleGeneratePolarCheckout} className="mt-5 space-y-4">
                <p className="text-sm text-[#2B2B2B]/80">
                  Ingresa tus datos para asociar tu comprobante y generar tu enlace de pago seguro
                  en Polar.
                </p>

                {checkoutError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#C2553D]/30 bg-[#C2553D]/10 px-3.5 py-2.5 text-xs font-medium text-[#C2553D]"
                  >
                    {checkoutError}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="polar-payer-name"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    Tu nombre o empresa
                  </label>
                  <input
                    id="polar-payer-name"
                    type="text"
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Ej. Café Serrano"
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="polar-payer-email"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    Correo para recibo de pago
                  </label>
                  <input
                    id="polar-payer-email"
                    type="email"
                    value={payerEmail}
                    onChange={(e) => setPayerEmail(e.target.value)}
                    placeholder="tu@empresa.com"
                    className="mt-1 w-full rounded-lg border border-[#2B2B2B]/20 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={creatingCheckout}
                  className="w-full cursor-pointer rounded-lg bg-[#E0812F] px-5 py-3 text-sm font-semibold text-white hover:bg-[#c97024] disabled:opacity-60"
                >
                  {creatingCheckout ? 'Generando sesión en Polar...' : 'Preparar pago en Polar'}
                </button>
              </form>
            ) : (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl bg-[#F3EFE7] p-4 text-sm text-[#2B2B2B]">
                  Tu sesión segura de Polar está lista. Haz clic abajo para completar el pago en la
                  pasarela oficial de Polar.
                </div>
                <a
                  href={generatedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#17545E] px-5 py-3 text-sm font-semibold text-white hover:bg-[#12424a]"
                >
                  Ir a pagar en Polar
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
