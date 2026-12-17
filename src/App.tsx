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
import { api } from './lib/api.ts';
import type { PublicContentPayload, UserPublic } from './types.ts';

const FALLBACK_CONTENT: PublicContentPayload = {
  posts: [],
  cases: [],
  analytics: {
    periodLabel: '1.er semestre 2026',
    totalRevenueLabel: 'US$ 1,36 mi',
    paidTrafficGrowthLabel: '+34 %',
    churnRatePercent: 9,
    activeAccounts: 140,
    teamMembers: 40,
    serviceMetrics: [],
  },
  settings: {
    whatsappNumber: '573106063653',
    contactEmail: 'contacto@lumamarketing.example',
    contactPhone: '+55 (11) 4000-0000',
    headquarters: 'São Paulo · Capital e interior',
    responseSla: 'Máximo 1 día hábil',
    polarCheckoutLinks: {
      'pkg-sprint-90': '',
      'pkg-fee-continuo': '',
      'pkg-branding-puntual': '',
    },
  },
  polarPackageReady: {
    'pkg-sprint-90': false,
    'pkg-fee-continuo': false,
    'pkg-branding-puntual': false,
  },
};

export default function App() {
  const [activeView, setActiveView] = useState<'home' | 'portal'>('home');
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [content, setContent] = useState<PublicContentPayload>(FALLBACK_CONTENT);
  const [loadingContent, setLoadingContent] = useState(true);
  const [contentError, setContentError] = useState('');
  const [paymentBanner, setPaymentBanner] = useState<{
    status: string;
    message: string;
  } | null>(null);

  const [preselectedService, setPreselectedService] = useState('Tráfico pago');
  const [preselectedPlan, setPreselectedPlan] = useState<
    'Fee mensual' | 'Proyecto puntual' | 'Por definir'
  >('Fee mensual');

  const fetchPublicContent = useCallback(async () => {
    setLoadingContent(true);
    setContentError('');
    try {
      const payload = await api.getContent();
      setContent(payload);
    } catch (err) {
      setContentError(
        err instanceof Error ? err.message : 'No pudimos cargar los contenidos recientes.',
      );
    } finally {
      setLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    void fetchPublicContent();
  }, [fetchPublicContent]);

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

      {contentError && activeView === 'home' && (
        <div
          role="alert"
          className="border-b border-[#C2553D]/25 bg-[#C2553D]/10 px-6 py-2.5 text-center text-xs font-medium text-[#C2553D]"
        >
          {contentError}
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
      <ChatbotWidget onGoToContact={() => handleNavigateView('home', 'contacto')} />
    </div>
  );
}
