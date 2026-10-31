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
import { Toaster, toast } from 'sonner';

// Public Sub-pages
import { TransformationsPage } from './pages/TransformationsPage';
import { ExperiencePage } from './pages/ExperiencePage';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

// Portal Components & Pages
import { PortalShell, type PortalTab } from './components/portal/PortalShell';
import { ClientHomePage } from './pages/portal/ClientHomePage';
import { MyFitnessPage } from './pages/portal/MyFitnessPage';
import { WorkoutDetailPage } from './pages/portal/WorkoutDetailPage';
import { SchedulePage } from './pages/portal/SchedulePage';
import { MembershipPage } from './pages/portal/MembershipPage';
import { MemberServicesPage } from './pages/portal/MemberServicesPage';

// Auth & Portal Services
import { authService } from './services/authService';
import type { User as AuthUser } from './types/auth';

// Public Modals
import { PlanDetailModal } from './components/PlanDetailModal';
import { ComparePlansModal } from './components/ComparePlansModal';
import { VideoModal } from './components/VideoModal';
import { TransformationsModal } from './components/TransformationsModal';
import { LegalModal } from './components/LegalModal';

const SECTIONS: NavSection[] = ['home', 'transformations', 'experience', 'plans'];

export const App: React.FC = () => {
  const activeSection = useScrollSpy(SECTIONS, 140);
  const prefersReducedMotion = useReducedMotion();

  // Reactive Auth State
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => authService.getCurrentUser());

  useEffect(() => {
    const unsubscribe = authService.subscribe((user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  // Route state
  const [returnUrl, setReturnUrl] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const user = authService.getCurrentUser();
      if (path.startsWith('/portal') && (!user || user.role !== 'CLIENT')) {
        window.history.replaceState(null, '', '/login');
        return path;
      }
    }
    return '';
  });

  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const hash = window.location.hash;
      const user = authService.getCurrentUser();
      if (path.startsWith('/portal') && (!user || user.role !== 'CLIENT')) {
        return '/login';
      }
      if (path && path !== '/') return path;
      if (hash && hash.startsWith('#/')) return hash.substring(1);
    }
    return '/';
  });

  const [registeredPlanInterest, setRegisteredPlanInterest] = useState<string>('');
  const [activeWorkoutId, setActiveWorkoutId] = useState<string>('wkt-today-01');

  // Pending section scroll when switching back to home
  const [pendingSection, setPendingSection] = useState<NavSection | 'contact' | null>(null);

  // Modal states for public site
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<ExperienceItem | null>(null);
  const [isTransformationsModalOpen, setIsTransformationsModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  // Parse path and sync
  const parseAndSetRoute = (pathname: string) => {
    let cleanPath = pathname || '/';
    if (cleanPath.startsWith('#/')) {
      cleanPath = cleanPath.substring(1);
    }

    const user = authService.getCurrentUser();
    if (cleanPath.startsWith('/portal') && (!user || user.role !== 'CLIENT')) {
      setReturnUrl(cleanPath);
      window.history.replaceState(null, '', '/login');
      setCurrentRoute('/login');
      return;
    }

    // Workout detail subroute regex
    const workoutMatch = cleanPath.match(/^\/portal\/client\/fitness\/workouts\/([a-zA-Z0-9_-]+)/);
    if (workoutMatch) {
      setActiveWorkoutId(workoutMatch[1]);
    }

    setCurrentRoute(cleanPath);
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (hash && hash.startsWith('#/')) {
        parseAndSetRoute(hash.substring(1));
      } else if (path && path !== '/') {
        parseAndSetRoute(path);
      } else {
        parseAndSetRoute('/');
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
    if (currentRoute === '/' && pendingSection) {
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
  }, [currentRoute, pendingSection, prefersReducedMotion]);

  // Navigate helper
  const navigateTo = (path: string) => {
    parseAndSetRoute(path);
    window.history.pushState(null, '', path);
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const goToHomePage = (targetSection?: NavSection | 'contact') => {
    parseAndSetRoute('/');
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
    if (currentRoute !== '/') {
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
    if (currentRoute !== '/') {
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

  // =========================================================================
  // ROUTE GUARDS: Protected Portal Paths
  // =========================================================================
  const isPortalRoute = currentRoute.startsWith('/portal');
  if (isPortalRoute && (!currentUser || currentUser.role !== 'CLIENT')) {
    // Unauthenticated user trying to access portal -> redirect to login with returnUrl
    return (
      <LoginPage
        returnUrl={currentRoute}
        onSuccess={() => {
          toast.success(`Welcome back, ${authService.getCurrentUser()?.name || 'Athlete'}!`);
          navigateTo(currentRoute || '/portal/client/home');
        }}
        onNavigateRegister={() => navigateTo('/register')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  // =========================================================================
  // AUTH ROUTES
  // =========================================================================
  if (currentRoute === '/login') {
    return (
      <LoginPage
        returnUrl={returnUrl}
        onSuccess={() => {
          toast.success(`Signed in as ${authService.getCurrentUser()?.name || 'Member'}`);
          navigateTo(returnUrl || '/portal/client/home');
          setReturnUrl('');
        }}
        onNavigateRegister={() => navigateTo('/register')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  if (currentRoute === '/register' || currentRoute === '/join') {
    return (
      <RegisterPage
        initialPlanInterest={registeredPlanInterest}
        onSuccess={() => {
          toast.success('Registration successful! Directing to your client workspace.');
          navigateTo('/portal/client/home');
        }}
        onNavigateLogin={() => navigateTo('/login')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  if (currentRoute === '/forgot-password') {
    return (
      <ForgotPasswordPage
        onNavigateLogin={() => navigateTo('/login')}
        onNavigateResetPassword={() => navigateTo('/reset-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  if (currentRoute === '/reset-password') {
    return (
      <ResetPasswordPage
        onNavigateLogin={() => navigateTo('/login')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  // =========================================================================
  // AUTHENTICATED PORTAL ROUTES (Client Role Only)
  // =========================================================================
  if (isPortalRoute && currentUser) {
    let activeTab: PortalTab = 'home';
    if (currentRoute.startsWith('/portal/client/fitness')) {
      activeTab = 'fitness';
    } else if (currentRoute.startsWith('/portal/client/schedule')) {
      activeTab = 'schedule';
    } else if (currentRoute.startsWith('/portal/client/membership')) {
      activeTab = 'membership';
    } else if (currentRoute.startsWith('/portal/client/member-services')) {
      activeTab = 'services';
    }

    const isWorkoutDetail = currentRoute.startsWith('/portal/client/fitness/workouts/');

    return (
      <PortalShell
        currentUser={currentUser}
        activeTab={activeTab}
        onNavigateTab={(tab) => {
          if (tab === 'home') navigateTo('/portal/client/home');
          else if (tab === 'fitness') navigateTo('/portal/client/fitness');
          else if (tab === 'schedule') navigateTo('/portal/client/schedule');
          else if (tab === 'membership') navigateTo('/portal/client/membership');
          else if (tab === 'services') navigateTo('/portal/client/member-services');
        }}
        onNavigatePublic={() => goToHomePage()}
      >
        {isWorkoutDetail ? (
          <WorkoutDetailPage
            workoutId={activeWorkoutId}
            onBackToFitness={() => navigateTo('/portal/client/fitness')}
            onCompleteSuccess={() => {
              toast.success('Workout logged and metrics saved to your performance record!');
              navigateTo('/portal/client/fitness');
            }}
          />
        ) : activeTab === 'fitness' ? (
          <MyFitnessPage
            onOpenWorkout={(id) => {
              setActiveWorkoutId(id);
              navigateTo(`/portal/client/fitness/workouts/${id}`);
            }}
          />
        ) : activeTab === 'schedule' ? (
          <SchedulePage />
        ) : activeTab === 'membership' ? (
          <MembershipPage
            currentUser={currentUser}
            onNavigateTab={(tab) => {
              if (tab === 'services') navigateTo('/portal/client/member-services');
              else if (tab === 'home') navigateTo('/portal/client/home');
            }}
          />
        ) : activeTab === 'services' ? (
          <MemberServicesPage currentUser={currentUser} />
        ) : (
          <ClientHomePage
            currentUser={currentUser}
            onNavigateTab={(tab) => {
              if (tab === 'fitness') navigateTo('/portal/client/fitness');
              else if (tab === 'schedule') navigateTo('/portal/client/schedule');
              else if (tab === 'membership') navigateTo('/portal/client/membership');
              else if (tab === 'services') navigateTo('/portal/client/member-services');
            }}
            onOpenWorkout={(id) => {
              setActiveWorkoutId(id);
              navigateTo(`/portal/client/fitness/workouts/${id}`);
            }}
          />
        )}
      </PortalShell>
    );
  }

  // =========================================================================
  // PUBLIC MARKETING PAGES
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col font-sans selection:bg-[#f97316] selection:text-black">
      {currentRoute === '/transformations' ? (
        <TransformationsPage
          onBackToHome={() => goToHomePage('transformations')}
          onOpenContact={() => goToHomePage('contact')}
        />
      ) : currentRoute === '/experience' ? (
        <ExperiencePage
          onBackToHome={() => goToHomePage('experience')}
          onOpenContact={() => goToHomePage('contact')}
        />
      ) : (
        <>
          {/* 1. Header — with exactly 4 primary navigation tabs + Member Login action button */}
          <Header
            activeSection={activeSection}
            onNavigate={handleNavigate}
            onOpenContact={scrollToContact}
            isLoggedIn={!!currentUser}
            onOpenLogin={() => {
              if (currentUser) {
                navigateTo('/portal/client/home');
              } else {
                navigateTo('/login');
              }
            }}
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
              onExploreAll={() => navigateTo('/transformations')}
            />

            {/* 5. Experience */}
            <Experience
              onSelectMedia={(item) => setSelectedMedia(item)}
              onExploreAll={() => navigateTo('/experience')}
            />

            {/* 6. Membership Plans — Single approved plans section with Join FitClub CTA */}
            <MembershipPlans
              onViewPlan={(plan) => setSelectedPlan(plan)}
              onComparePlans={() => setIsCompareModalOpen(true)}
              onJoinFitClub={(planName) => {
                setRegisteredPlanInterest(planName || 'Elite Athletic All-Access');
                navigateTo('/register');
              }}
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