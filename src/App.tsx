import React, { useState, useEffect } from 'react';
import type { NavSection, PlanItem, ExperienceItem } from './types';
import { useScrollSpy } from './hooks/useScrollSpy';
import { useReducedMotion } from './hooks/useReducedMotion';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { CelebrityAthletes } from './components/CelebrityAthletes';
import { Transformations } from './components/Transformations';
import { Experience } from './components/Experience';
import { MembershipPlans } from './components/MembershipPlans';
import { ContactCTA } from './components/ContactCTA';
import { Footer } from './components/Footer';
import { Toaster } from '@/components/ui/sonner';
import { TransformationsPage } from './pages/TransformationsPage';
import { ExperiencePage } from './pages/ExperiencePage';

// Modals
import { PlanDetailModal } from './components/PlanDetailModal';
import { ComparePlansModal } from './components/ComparePlansModal';
import { VideoModal } from './components/VideoModal';
import { TransformationsModal } from './components/TransformationsModal';
import { LegalModal } from './components/LegalModal';

const SECTIONS: NavSection[] = ['home', 'transformations', 'experience', 'plans'];

export const App: React.FC = () => {
  const activeSection = useScrollSpy(SECTIONS, 140);
  const prefersReducedMotion = useReducedMotion();

  // Page routing state
  const [currentPage, setCurrentPage] = useState<'home' | 'transformations' | 'experience'>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (path === '/transformations' || hash === '#/transformations') {
        return 'transformations';
      }
      if (path === '/experience' || hash === '#/experience') {
        return 'experience';
      }
    }
    return 'home';
  });

  // Pending section scroll when switching back to home
  const [pendingSection, setPendingSection] = useState<NavSection | 'contact' | null>(null);

  // Modal states
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<ExperienceItem | null>(null);
  const [isTransformationsModalOpen, setIsTransformationsModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  // Sync with browser history and popstate
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (path === '/transformations' || hash === '#/transformations') {
        setCurrentPage('transformations');
      } else if (path === '/experience' || hash === '#/experience') {
        setCurrentPage('experience');
      } else {
        setCurrentPage('home');
        if (hash) {
          const rawId = hash.replace(/^#\/?/, '');
          if (rawId === 'contact' || SECTIONS.includes(rawId as NavSection)) {
            setPendingSection(rawId as NavSection | 'contact');
          }
        }
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Handle pending section scroll once home page DOM is mounted
  useEffect(() => {
    if (currentPage === 'home' && pendingSection) {
      const timer = setTimeout(() => {
        const element = document.getElementById(pendingSection);
        if (element) {
          element.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        }
        setPendingSection(null);
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [currentPage, pendingSection, prefersReducedMotion]);

  const goToTransformationsPage = () => {
    setCurrentPage('transformations');
    setPendingSection(null);
    window.history.pushState(null, '', '/transformations');
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const goToExperiencePage = () => {
    setCurrentPage('experience');
    setPendingSection(null);
    window.history.pushState(null, '', '/experience');
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const goToHomePage = (targetSection?: NavSection | 'contact') => {
    setCurrentPage('home');
    if (targetSection) {
      window.history.pushState(null, '', `/#${targetSection}`);
      setPendingSection(targetSection);
    } else {
      window.history.pushState(null, '', '/');
      setPendingSection(null);
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  // Smooth scroll handler targeting approved sections with header offset
  const handleNavigate = (sectionId: NavSection) => {
    if (currentPage !== 'home') {
      goToHomePage(sectionId);
      return;
    }
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      window.history.pushState(null, '', `/#${sectionId}`);
    }
  };

  const scrollToContact = () => {
    if (currentPage !== 'home') {
      goToHomePage('contact');
      return;
    }
    const element = document.getElementById('contact');
    if (element) {
      element.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      window.history.pushState(null, '', '/#contact');
    }
  };

  const handlePlanSelection = (planName: string) => {
    scrollToContact();
    const planSelect = document.getElementById('plan') as HTMLSelectElement | null;
    if (planSelect) {
      if (planName.includes('Basic')) planSelect.value = 'Basic Plan';
      else if (planName.includes('Premium')) planSelect.value = 'Premium Plan (Most Popular)';
      else if (planName.includes('Elite')) planSelect.value = 'Elite Plan';
      else if (planName.includes('Prenatal') || planName.includes('Postnatal')) planSelect.value = 'Prenatal & Postnatal Coaching';
      else if (planName.includes('Calisthenics')) planSelect.value = 'Calisthenics & Bodyweight Mastery';
      else if (planName.includes('Aging') || planName.includes('Longevity')) planSelect.value = 'Active Aging & Longevity (50+)';
      else if (planName.includes('Competition') || planName.includes('Peaking')) planSelect.value = 'Competition & Athlete Peaking';
      else planSelect.value = planName;
      planSelect.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col font-sans selection:bg-[#f97316] selection:text-black">
      
      {currentPage === 'transformations' ? (
        <TransformationsPage
          onBackToHome={() => goToHomePage('transformations')}
          onOpenContact={() => goToHomePage('contact')}
        />
      ) : currentPage === 'experience' ? (
        <ExperiencePage
          onBackToHome={() => goToHomePage('experience')}
          onOpenContact={() => goToHomePage('contact')}
        />
      ) : (
        <>
          {/* 1. Header — with exactly 4 primary navigation tabs */}
          <Header
            activeSection={activeSection}
            onNavigate={handleNavigate}
            onOpenContact={scrollToContact}
          />

          <main className="flex-1">
            {/* 2. Hero */}
            <Hero
              onContactClick={scrollToContact}
              onExplorePlans={() => handleNavigate('plans')}
            />

            {/* 3. Notable Athletes & Celebrities */}
            <CelebrityAthletes />

            {/* 4. Transformations */}
            <Transformations
              onExploreAll={goToTransformationsPage}
            />

            {/* 5. Experience */}
            <Experience
              onSelectMedia={(item) => setSelectedMedia(item)}
              onExploreAll={goToExperiencePage}
            />

            {/* 6. Membership Plans — Single approved plans section */}
            <MembershipPlans
              onViewPlan={(plan) => setSelectedPlan(plan)}
              onComparePlans={() => setIsCompareModalOpen(true)}
            />

            {/* 7. Contact / Ready to Start CTA */}
            <ContactCTA />
          </main>

          {/* 8. Footer */}
          <Footer
            onNavigate={handleNavigate}
            onOpenPrivacy={() => setLegalModalType('privacy')}
            onOpenTerms={() => setLegalModalType('terms')}
            onOpenContact={scrollToContact}
          />
        </>
      )}

      {/* Interactive Modals */}
      <PlanDetailModal
        plan={selectedPlan}
        isOpen={!!selectedPlan}
        onClose={() => setSelectedPlan(null)}
        onSelectPlan={handlePlanSelection}
      />

      <ComparePlansModal
        isOpen={isCompareModalOpen}
        onClose={() => setIsCompareModalOpen(false)}
        onSelectPlan={handlePlanSelection}
      />

      <VideoModal
        item={selectedMedia}
        isOpen={!!selectedMedia}
        onClose={() => setSelectedMedia(null)}
      />

      <TransformationsModal
        isOpen={isTransformationsModalOpen}
        onClose={() => setIsTransformationsModalOpen(false)}
        onContactClick={scrollToContact}
      />

      <LegalModal
        type={legalModalType}
        isOpen={!!legalModalType}
        onClose={() => setLegalModalType(null)}
      />

      {/* Sonner toast notifications */}
      <Toaster richColors theme="dark" position="bottom-right" />

    </div>
  );
};

export default App;
