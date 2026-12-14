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
    whatsappNumber: '',
    contactEmail: 'contacto@lumamarketing.example',
    contactPhone: '+55 (11) 4000-0000',
    headquarters: 'São Paulo · Capital e interior',
    responseSla: 'Máximo 1 día hábil',
  },
};

export default function App() {
  const [activeView, setActiveView] = useState<'home' | 'portal'>('home');
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [content, setContent] = useState<PublicContentPayload>(FALLBACK_CONTENT);
  const [loadingContent, setLoadingContent] = useState(true);
  const [contentError, setContentError] = useState('');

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
            />
            <AboutSection />
            <ServicesSection onSelectServiceForContact={handleSelectServiceForContact} />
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
