import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { UserPublic } from '../types.ts';
import { LumaLogo } from './LumaLogo.tsx';

interface NavbarProps {
  currentUser: UserPublic | null;
  activeView: 'home' | 'portal';
  onNavigateView: (view: 'home' | 'portal', sectionId?: string) => void;
}

const NAV_LINKS = [
  { id: 'nosotros', label: 'Nosotros' },
  { id: 'servicios', label: 'Servicios' },
  { id: 'productos', label: 'Planes' },
  { id: 'portafolio', label: 'Portafolio' },
  { id: 'blog', label: 'Blog' },
  { id: 'contacto', label: 'Contacto' },
];

export function Navbar({ currentUser, activeView, onNavigateView }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateView('home', sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#2B2B2B]/10 bg-[#F3EFE7]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigateView('home', 'inicio')}
          className="cursor-pointer whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17545E]"
          aria-label="Luma Marketing, ir al inicio"
        >
          <LumaLogo variant="primary" />
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="cursor-pointer whitespace-nowrap shrink-0 text-sm font-medium text-[#2B2B2B]/80 transition-colors duration-150 hover:text-[#17545E] hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17545E]"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigateView(activeView === 'portal' ? 'home' : 'portal');
            }}
            className="hidden sm:inline-flex cursor-pointer items-center justify-center rounded-lg bg-[#17545E] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#12424a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E0812F]"
          >
            {activeView === 'portal'
              ? 'Volver al sitio'
              : currentUser
                ? currentUser.role === 'admin'
                  ? 'Panel Admin'
                  : 'Mi Cuenta'
                : 'Acceso / Portal'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#2B2B2B]/15 text-[#17545E] md:hidden"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Menú móvil"
          className="border-t border-[#2B2B2B]/10 bg-[#F3EFE7] px-6 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className="min-h-[44px] text-left text-base font-medium text-[#2B2B2B] hover:text-[#17545E]"
              >
                {link.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateView(activeView === 'portal' ? 'home' : 'portal');
              }}
              className="mt-2 min-h-[44px] w-full rounded-lg bg-[#17545E] px-4 py-2.5 text-center text-sm font-medium text-white"
            >
              {activeView === 'portal'
                ? 'Volver al sitio'
                : currentUser
                  ? currentUser.role === 'admin'
                    ? 'Panel Admin'
                    : 'Mi Cuenta'
                  : 'Acceso / Portal'}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
