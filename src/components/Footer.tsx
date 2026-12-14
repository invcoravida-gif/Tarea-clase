import { X } from 'lucide-react';
import { useState } from 'react';
import { LumaLogo } from './LumaLogo.tsx';

interface FooterProps {
  onNavigateView: (view: 'home' | 'portal', sectionId?: string) => void;
}

export function Footer({ onNavigateView }: FooterProps) {
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  return (
    <footer className="bg-[#17545E] py-14 text-white">
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 gap-10 border-b border-white/15 pb-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <LumaLogo variant="light" showSubtext />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
              Agencia de marketing digital de São Paulo dedicada a impulsar pequeñas y medianas
              empresas con estrategia, creatividad, claridad y calidez desde 2018.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-bold text-white">Mapa del sitio</h3>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('home', 'nosotros')}
                  className="cursor-pointer hover:text-[#E0812F]"
                >
                  Nosotros y cultura
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('home', 'servicios')}
                  className="cursor-pointer hover:text-[#E0812F]"
                >
                  Servicios y planes
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('home', 'portafolio')}
                  className="cursor-pointer hover:text-[#E0812F]"
                >
                  Portafolio y testimonios
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('home', 'blog')}
                  className="cursor-pointer hover:text-[#E0812F]"
                >
                  Blog
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateView('portal')}
                  className="cursor-pointer hover:text-[#E0812F]"
                >
                  Portal y Panel Admin
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-bold text-white">Redes y documentación legal</h3>
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-white/80">
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#E0812F]"
              >
                Instagram
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#E0812F]"
              >
                LinkedIn
              </a>
              <a
                href="https://www.youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#E0812F]"
              >
                YouTube
              </a>
            </div>
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-white/75">
              <button
                type="button"
                onClick={() => setLegalModal('privacy')}
                className="cursor-pointer underline underline-offset-4 hover:text-white"
              >
                Política de Privacidad
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('terms')}
                className="cursor-pointer underline underline-offset-4 hover:text-white"
              >
                Términos y Condiciones
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-3 text-xs text-white/70 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Luma Marketing. Todos los derechos reservados.</p>
          <p>Empresa ficticia · Identidad y cultura basadas en manuales oficiales 2026.</p>
        </div>
      </div>

      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 text-[#2B2B2B]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
        >
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <h3 id="legal-modal-title" className="text-xl font-bold text-[#17545E]">
                {legalModal === 'privacy'
                  ? 'Política de Privacidad · Luma Marketing'
                  : 'Términos y Condiciones · Luma Marketing'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#2B2B2B]/15 text-[#2B2B2B] hover:bg-[#F3EFE7]"
                aria-label="Cerrar ventana legal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {legalModal === 'privacy' ? (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#2B2B2B]/85">
                <p>
                  En Luma Marketing recopilamos únicamente los datos que compartes de forma
                  voluntaria en nuestro formulario de contacto o registro de cuenta (nombre,
                  correo electrónico, empresa, teléfono y objetivos comerciales).
                </p>
                <p>
                  Utilizamos esta información exclusivamente para responder tu solicitud en máximo
                  1 día hábil, preparar propuestas de servicio y gestionar tu acceso al portal de
                  clientes. Nunca vendemos ni cedemos datos a terceros.
                </p>
                <p>
                  Las contraseñas de usuario se almacenan cifradas mediante algoritmos de hash
                  seguros en el servidor y puedes solicitar la eliminación de tu registro en
                  cualquier momento escribiendo a nuestro correo de contacto.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#2B2B2B]/85">
                <p>
                  Los servicios de Luma Marketing (Tráfico pago, Redes sociales, Contenido y
                  Branding) se prestan bajo acuerdos formales de Fee mensual o Proyecto puntual,
                  con objetivos definidos durante los primeros 15 días de trabajo.
                </p>
                <p>
                  El reporte mensual de una página refleja la inversión ejecutada y resultados
                  verificables de las plataformas publicitarias y canales digitales del cliente.
                </p>
                <p>
                  El uso del asistente virtual informativo no sustituye una propuesta comercial
                  formal emitida por nuestro equipo de operaciones y estrategia.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </footer>
  );
}
