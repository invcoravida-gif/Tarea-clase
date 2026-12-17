import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { BUSINESS_SEGMENTS } from '../data/lumaStatic.ts';
import { api } from '../lib/api.ts';
import type { AgencySettings } from '../types.ts';

interface ContactSectionProps {
  settings: AgencySettings;
  preselectedService: string;
  preselectedPlan: 'Fee mensual' | 'Proyecto puntual' | 'Por definir';
}

export function ContactSection({
  settings,
  preselectedService,
  preselectedPlan,
}: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [segment, setSegment] = useState(BUSINESS_SEGMENTS[0]);
  const [serviceInterest, setServiceInterest] = useState(preselectedService || 'Tráfico pago');
  const [planType, setPlanType] = useState<'Fee mensual' | 'Proyecto puntual' | 'Por definir'>(
    preselectedPlan || 'Fee mensual',
  );
  const [message, setMessage] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fallbackLinks, setFallbackLinks] = useState<{ whatsapp?: string; mailto: string } | null>(
    null,
  );

  useEffect(() => {
    if (preselectedService) setServiceInterest(preselectedService);
    if (preselectedPlan) setPlanType(preselectedPlan);
  }, [preselectedService, preselectedPlan]);

  const cleanWhatsapp = (
    settings.whatsappNumber ||
    import.meta.env.VITE_WHATSAPP_NUMBER ||
    ''
  ).replace(/[^\d]/g, '');

  const whatsappText = encodeURIComponent(
    `Hola Luma Marketing, me interesa conversar sobre ${serviceInterest} (${planType}) para mi empresa${company ? ` ${company}` : ''}.`,
  );

  const whatsappUrl = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${whatsappText}`
    : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setFallbackLinks(null);

    if (name.trim().length < 2) {
      setErrorMsg('Por favor ingresa tu nombre completo.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErrorMsg('Ingresa un correo electrónico válido.');
      return;
    }
    if (message.trim().length < 10) {
      setErrorMsg('Cuéntanos en al menos 10 caracteres qué meta quieres lograr.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitLead({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim(),
        segment,
        serviceInterest,
        planType,
        message: message.trim(),
      });
      setSuccessMsg(res.message);
      setName('');
      setEmail('');
      setPhone('');
      setCompany('');
      setMessage('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No pudimos enviar tu solicitud.';
      if (msg.includes('404') || msg.toLowerCase().includes('failed to fetch')) {
        const summaryBody = [
          `Solicitud de diagnóstico inicial - Luma Marketing`,
          `Nombre: ${name.trim()}`,
          `Correo: ${email.trim()}`,
          `Empresa: ${company.trim() || 'Pyme independiente'}`,
          `Teléfono/WhatsApp: ${phone.trim() || 'No indicado'}`,
          `Segmento: ${segment}`,
          `Servicio: ${serviceInterest} (${planType})`,
          `Objetivo 90 días: ${message.trim()}`,
        ].join('\n');
        setFallbackLinks({
          whatsapp: cleanWhatsapp
            ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(summaryBody)}`
            : undefined,
          mailto: `mailto:${settings.contactEmail}?subject=${encodeURIComponent(
            `Diagnóstico inicial - ${company.trim() || name.trim()}`,
          )}&body=${encodeURIComponent(summaryBody)}`,
        });
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contacto" className="bg-[#F3EFE7] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider text-[#E0812F] uppercase">
              Contacto directo
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#17545E] sm:text-4xl">
              Conversemos sobre el crecimiento de tu empresa
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#2B2B2B]/85">
              Cuéntanos tu momento actual y tus metas. Un punto de contacto fijo de Luma revisará
              tu caso y te responderá en {settings.responseSla.toLowerCase()}.
            </p>

            <div className="mt-8 space-y-4 border-t border-[#2B2B2B]/10 pt-6 text-sm text-[#2B2B2B]">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#17545E]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#17545E]">Correo electrónico</p>
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="text-[#2B2B2B]/80 hover:text-[#E0812F]"
                  >
                    {settings.contactEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#17545E]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#17545E]">Teléfono comercial</p>
                  <p className="text-[#2B2B2B]/80 tabular-nums">{settings.contactPhone}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#17545E]" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-[#17545E]">Cobertura</p>
                  <p className="text-[#2B2B2B]/80">{settings.headquarters}</p>
                </div>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-[#17545E]/15 bg-white p-6">
              <div className="flex items-center gap-3">
                <MessageCircle className="h-5 w-5 text-[#17545E]" aria-hidden="true" />
                <h3 className="text-base font-bold text-[#17545E]">Atención por WhatsApp Business</h3>
              </div>
              <p className="mt-2 text-sm text-[#2B2B2B]/80">
                Abre una conversación directa con nuestro equipo de atención llevando ya seleccionado
                tu servicio de interés.
              </p>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#17545E] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#12424a]"
                >
                  <MessageCircle className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
                  Escribir por WhatsApp
                </a>
              ) : (
                <p className="mt-3 text-xs text-[#2B2B2B]/70">
                  Configura el número oficial de WhatsApp en el Panel Administrativo (o en{' '}
                  <span className="font-mono">VITE_WHATSAPP_NUMBER</span>) para activar el enlace
                  directo.
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-2xl border border-[#2B2B2B]/12 bg-white p-6 sm:p-8"
            >
              <h3 className="text-xl font-bold text-[#17545E]">Solicita tu diagnóstico inicial</h3>
              <p className="mt-1 text-sm text-[#2B2B2B]/75">
                Completa los datos para agendar tu reunión de Semana 1 sin costo.
              </p>

              {errorMsg && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-[#C2553D]/30 bg-[#C2553D]/10 px-4 py-3 text-sm font-medium text-[#C2553D]"
                >
                  Error: {errorMsg}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#17545E]/25 bg-[#17545E]/10 px-4 py-3 text-sm font-medium text-[#17545E]"
                >
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              {fallbackLinks && (
                <div
                  role="status"
                  className="mt-5 space-y-3 rounded-lg border border-[#E0812F]/35 bg-[#F3EFE7] p-4 text-sm text-[#2B2B2B]"
                >
                  <p className="font-semibold text-[#17545E]">
                    Tu resumen está listo. Envíalo directamente por WhatsApp o correo con un clic:
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {fallbackLinks.whatsapp && (
                      <a
                        href={fallbackLinks.whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg bg-[#17545E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#12424a]"
                      >
                        <MessageCircle className="h-4 w-4 text-[#E0812F]" aria-hidden="true" />
                        Enviar solicitud por WhatsApp
                      </a>
                    )}
                    <a
                      href={fallbackLinks.mailto}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#17545E]/25 bg-white px-4 py-2 text-xs font-semibold text-[#17545E] hover:bg-[#17545E]/5"
                    >
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      Enviar por correo
                    </a>
                  </div>
                </div>
              )}

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="lead-name" className="block text-xs font-semibold text-[#17545E]">
                    Nombre completo *
                  </label>
                  <input
                    id="lead-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Ana Paula Costa"
                    className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-email"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    Correo corporativo o personal *
                  </label>
                  <input
                    id="lead-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@empresa.com"
                    className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-company"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    Empresa
                  </label>
                  <input
                    id="lead-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Nombre de tu pyme"
                    className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-phone"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    WhatsApp / Teléfono
                  </label>
                  <input
                    id="lead-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+55 11 9..."
                    className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="lead-segment"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    Segmento de negocio
                  </label>
                  <select
                    id="lead-segment"
                    value={segment}
                    onChange={(e) => setSegment(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                  >
                    {BUSINESS_SEGMENTS.map((seg) => (
                      <option key={seg} value={seg}>
                        {seg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="lead-service"
                    className="block text-xs font-semibold text-[#17545E]"
                  >
                    Servicio principal
                  </label>
                  <select
                    id="lead-service"
                    value={serviceInterest}
                    onChange={(e) => setServiceInterest(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                  >
                    <option value="Tráfico pago">Tráfico pago</option>
                    <option value="Redes sociales">Redes sociales</option>
                    <option value="Contenido">Contenido</option>
                    <option value="Branding">Branding</option>
                    <option value="Estrategia integral">Estrategia integral</option>
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <span className="block text-xs font-semibold text-[#17545E]">
                  Modalidad preferida
                </span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {(['Fee mensual', 'Proyecto puntual', 'Por definir'] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setPlanType(opt)}
                      className={`cursor-pointer rounded-lg border px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors duration-150 ${
                        planType === opt
                          ? 'border-[#17545E] bg-[#17545E] text-white'
                          : 'border-[#2B2B2B]/20 bg-white text-[#2B2B2B]/80 hover:border-[#17545E]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <label
                  htmlFor="lead-message"
                  className="block text-xs font-semibold text-[#17545E]"
                >
                  ¿Qué objetivo comercial quieres alcanzar en los próximos 90 días? *
                </label>
                <textarea
                  id="lead-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Cuéntanos qué vendes, en qué ciudad operas y cuál es tu principal desafío hoy."
                  className="mt-1.5 w-full rounded-lg border border-[#2B2B2B]/20 bg-[#F3EFE7]/40 px-3.5 py-2.5 text-sm text-[#2B2B2B] focus:border-[#17545E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <p className="text-xs text-[#2B2B2B]/65">
                  Tus datos se protegen conforme a nuestra Política de Privacidad.
                </p>
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-lg bg-[#E0812F] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors duration-150 hover:bg-[#c97024] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? 'Enviando solicitud...' : 'Enviar solicitud'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
