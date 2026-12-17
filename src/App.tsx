import { CheckCircle2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection.tsx';
import { BlogSection } from './components/BlogSection.tsx';
import { ChatbotWidget } from './components/ChatbotWidget.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { FaqSection } from './components/FaqSection.tsx';
import { Footer } from './components/Footer.tsx';
import { Hero } from './components/Hero.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PortalView } from './components/PortalView.tsx';
import { PortfolioSection } from './components/PortfolioSection.tsx';
import { ServicesSection } from './components/ServicesSection.tsx';
import { onAuthStateChanged } from 'firebase/auth';
import { api } from './lib/api.ts';
import { auth } from './lib/firebase.ts';
import { DEFAULT_PUBLIC_CONTENT } from './data/lumaStatic.ts';
import type { PublicContentPayload, UserPublic } from './types.ts';

export default function App() {
  const [activeView, setActiveView] = useState<'home' | 'portal'>('home');
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [content, setContent] = useState<PublicContentPayload>(DEFAULT_PUBLIC_CONTENT);
  const [loadingContent, setLoadingContent] = useState(false);
  const [paymentBanner, setPaymentBanner] = useState<{
    status: string;
    message: string;
  } | null>(null);

  const [preselectedService, setPreselectedService] = useState('Tráfico pago');
  const [preselectedPlan, setPreselectedPlan] = useState<
    'Fee mensual' | 'Proyecto puntual' | 'Por definir'
  >('Fee mensual');

  const fetchPublicContent = useCallback(async () => {
    try {
      const payload = await api.getContent();
      setContent(payload);
    } catch {
      // Keep DEFAULT_PUBLIC_CONTENT when backend /api/content is unavailable (e.g., static hosting)
    } finally {
      setLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    void fetchPublicContent();
  }, [fetchPublicContent]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        return;
      }
      api
        .getMe()
        .then((res) => setCurrentUser(res.user))
        .catch(() => undefined);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pago = params.get('pago');
    const checkoutId = params.get('checkout_id');
    if (pago === 'exitoso' && checkoutId) {
      api
        .getPolarCheckoutStatus(checkoutId)
        .then((res) => {
          const amountText =
            res.amountCents && res.amountCents > 0
              ? ` (${res.currency ?? 'USD'} ${(res.amountCents / 100).toFixed(2)})`
              : '';
          setPaymentBanner({
            status: res.status,
            message:
              res.status === 'paid'
                ? `Pago confirmado en Polar${amountText}. Nuestro equipo te contactará en máximo 1 día hábil para iniciar tu onboarding.`
                : `Recibimos tu retorno desde Polar${amountText}. Estamos validando la confirmación final del cobro.`,
          });
        })
        .catch(() => {
          setPaymentBanner({
            status: 'pending',
            message:
              'Recibimos tu solicitud de pago en Polar. Nuestro equipo confirmará el estado en breve.',
          });
        });
    }
  }, []);

  const handleNavigateView = (view: 'home' | 'portal', sectionId?: string) => {
    setActiveView(view);
    if (view === 'home') {
      requestAnimationFrame(() => {
        if (sectionId) {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectServiceForContact = (
    service: string,
    planType: 'Fee mensual' | 'Proyecto puntual',
  ) => {
    setPreselectedService(service);
    setPreselectedPlan(planType);
    handleNavigateView('home', 'contacto');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F3EFE7] text-[#2B2B2B]">
      <Navbar
        currentUser={currentUser}
        activeView={activeView}
        onNavigateView={handleNavigateView}
      />

      {paymentBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 border-b border-[#17545E]/25 bg-white px-6 py-3 text-sm text-[#17545E]"
        >
          <div className="flex items-center gap-2.5 font-medium">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#E0812F]" aria-hidden="true" />
            <span>{paymentBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setPaymentBanner(null)}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg hover:bg-[#F3EFE7]"
            aria-label="Cerrar notificación de pago"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'portal' ? (
          <PortalView
            currentUser={currentUser}
            onAuthChange={setCurrentUser}
            onPublicContentChanged={() => void fetchPublicContent()}
            onGoToContact={() => handleNavigateView('home', 'contacto')}
          />
        ) : (
          <>
            <Hero
              analytics={content.analytics}
              onPrimaryAction={() => handleNavigateView('home', 'contacto')}
              onExploreServices={() => handleNavigateView('home', 'servicios')}
              onExplorePlans={() => handleNavigateView('home', 'productos')}
            />
            <AboutSection />
            <ServicesSection
              currentUser={currentUser}
              polarPackageReady={content.polarPackageReady}
              polarCheckoutLinks={content.settings.polarCheckoutLinks}
              onSelectServiceForContact={handleSelectServiceForContact}
            />
            <PortfolioSection cases={content.cases} loading={loadingContent} />
            <FaqSection />
            <BlogSection posts={content.posts} loading={loadingContent} />
            <ContactSection
              settings={content.settings}
              preselectedService={preselectedService}
              preselectedPlan={preselectedPlan}
            />
          </>
        )}
      </main>

      <Footer onNavigateView={handleNavigateView} />
      <ChatbotWidget
        whatsappNumber={content.settings.whatsappNumber}
        onGoToContact={() => handleNavigateView('home', 'contacto')}
      />
    </div>
  );
}
