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
import { RoleSelectionPage } from './pages/auth/RoleSelectionPage';
import { LoginPage } from './pages/auth/LoginPage';
import { TrainerLoginPage } from './pages/auth/TrainerLoginPage';
import { OwnerLoginPage } from './pages/auth/OwnerLoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

// Portal Components & Pages (Client)
import { PortalShell, type PortalTab } from './components/portal/PortalShell';
import { ClientHomePage } from './pages/portal/ClientHomePage';
import { MyFitnessPage } from './pages/portal/MyFitnessPage';
import { WorkoutDetailPage } from './pages/portal/WorkoutDetailPage';
import { SchedulePage } from './pages/portal/SchedulePage';
import { MembershipPage } from './pages/portal/MembershipPage';
import { MemberServicesPage } from './pages/portal/MemberServicesPage';
import { AskChatbotPage } from './pages/portal/AskChatbotPage';

// Portal Components & Pages (Trainer)
import { TrainerShell } from './components/portal/TrainerShell';
import type { TrainerTab } from './types/portal';
import { TrainerDashboardPage } from './pages/portal/trainer/TrainerDashboardPage';
import { TrainerSchedulePage } from './pages/portal/trainer/TrainerSchedulePage';
import { TrainerClientsPage } from './pages/portal/trainer/TrainerClientsPage';
import { TrainerWorkoutPlansPage } from './pages/portal/trainer/TrainerWorkoutPlansPage';
import { TrainerAssessmentsPage } from './pages/portal/trainer/TrainerAssessmentsPage';

// Portal Components & Pages (Owner)
import { OwnerShell } from './components/portal/owner/OwnerShell';
import type { OwnerTab } from './types/owner';
import { OwnerDashboardPage } from './pages/portal/owner/OwnerDashboardPage';
import { OwnerMembersPage } from './pages/portal/owner/OwnerMembersPage';
import { OwnerStaffPage } from './pages/portal/owner/OwnerStaffPage';
import { OwnerSchedulePage } from './pages/portal/owner/OwnerSchedulePage';
import { OwnerFinancePage } from './pages/portal/owner/OwnerFinancePage';
import { OwnerLeadsPage } from './pages/portal/owner/OwnerLeadsPage';
import { OwnerMaintenancePage } from './pages/portal/owner/OwnerMaintenancePage';
import { OwnerReportsPage } from './pages/portal/owner/OwnerReportsPage';

// Auth & Portal Services
import { authService } from './services/authService';
import type { User as AuthUser } from './types/auth';

// Public Modals
import { PlanDetailModal } from './components/PlanDetailModal';
import { ComparePlansModal } from './components/ComparePlansModal';
import { VideoModal } from './components/VideoModal';
import { TransformationsModal } from './components/TransformationsModal';
import { LegalModal } from './components/LegalModal';
import { PlanChatbot } from './components/PlanChatbot';
import { PLANS_DATA, SPECIALIZED_PLANS_DATA } from './data/gymData';

const SECTIONS: NavSection[] = ['home', 'transformations', 'experience', 'plans'];

export const App: React.FC = () => {
  return (
    <>
      <AppContent />
      <Toaster richColors theme="dark" position="bottom-right" />
    </>
  );
};

const AppContent: React.FC = () => {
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
      if (path.startsWith('/portal') && !user) {
        let targetLogin = '/login';
        if (path.startsWith('/portal/trainer')) targetLogin = '/login/trainer';
        else if (path.startsWith('/portal/owner')) targetLogin = '/login/owner';
        else if (path.startsWith('/portal/client')) targetLogin = '/login/client';
        window.history.replaceState(null, '', targetLogin);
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

      if (path === '/portal' || path === '/portal/') {
        if (!user) return '/login';
        return user.role === 'TRAINER'
          ? '/portal/trainer/dashboard'
          : user.role === 'OWNER'
          ? '/portal/owner/dashboard'
          : '/portal/client/dashboard';
      }
      if (path.startsWith('/portal/client')) {
        if (!user) return '/login/client';
        if (user.role === 'TRAINER') return '/portal/trainer/dashboard';
        if (user.role === 'OWNER') return '/portal/owner/dashboard';
        if (path === '/portal/client' || path === '/portal/client/') return '/portal/client/dashboard';
      }
      if (path.startsWith('/portal/trainer')) {
        if (!user) return '/login/trainer';
        if (user.role === 'CLIENT') return '/portal/client/dashboard';
        if (user.role === 'OWNER') return '/portal/owner/dashboard';
        if (path === '/portal/trainer' || path === '/portal/trainer/' || path.startsWith('/portal/trainer/messages')) return '/portal/trainer/dashboard';
      }
      if (path.startsWith('/portal/owner')) {
        if (!user) return '/login/owner';
        if (user.role === 'CLIENT') return '/portal/client/dashboard';
        if (user.role === 'TRAINER') return '/portal/trainer/dashboard';
        if (path === '/portal/owner' || path === '/portal/owner/') return '/portal/owner/dashboard';
      }

      if (path && path !== '/') return path;
      if (hash && hash.startsWith('#/')) return hash.substring(1);
    }
    return '/';
  });

  const [registeredPlanInterest, setRegisteredPlanInterest] = useState<string>('');
  const [activeWorkoutId, setActiveWorkoutId] = useState<string>('wkt-today-01');
  const [selectedBranchId, setSelectedBranchId] = useState<string>(() => {
    try {
      return localStorage.getItem('fitclub_owner_branch') || 'all';
    } catch {
      return 'all';
    }
  });

  // Pending section scroll when switching back to home
  const [pendingSection, setPendingSection] = useState<NavSection | 'contact' | null>(null);

  // Modal states for public site
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<ExperienceItem | null>(null);
  const [isTransformationsModalOpen, setIsTransformationsModalOpen] = useState(false);
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);

  // Trainer portal context state
  const [trainerParam, setTrainerParam] = useState<string | undefined>(undefined);
  const [openWorkoutCreateModal, setOpenWorkoutCreateModal] = useState(false);
  const [openNewAssessmentModal, setOpenNewAssessmentModal] = useState(false);

  // Parse path and sync
  const parseAndSetRoute = (pathname: string) => {
    let cleanPath = pathname || '/';
    if (cleanPath.startsWith('#/')) {
      cleanPath = cleanPath.substring(1);
    }

    const user = authService.getCurrentUser();

    // Generic portal redirect
    if (cleanPath === '/portal' || cleanPath === '/portal/') {
      if (!user) {
        setReturnUrl(cleanPath);
        window.history.replaceState(null, '', '/login');
        setCurrentRoute('/login');
        return;
      }
      const target = user.role === 'TRAINER'
        ? '/portal/trainer/dashboard'
        : user.role === 'OWNER'
        ? '/portal/owner/dashboard'
        : '/portal/client/dashboard';
      window.history.replaceState(null, '', target);
      setCurrentRoute(target);
      return;
    }

    // Client portal guarding
    if (cleanPath.startsWith('/portal/client')) {
      if (!user) {
        setReturnUrl(cleanPath);
        window.history.replaceState(null, '', '/login/client');
        setCurrentRoute('/login/client');
        return;
      }
      if (user.role === 'TRAINER') {
        toast.info('Redirected to Trainer Workspace.');
        window.history.replaceState(null, '', '/portal/trainer/dashboard');
        setCurrentRoute('/portal/trainer/dashboard');
        return;
      }
      if (user.role === 'OWNER') {
        toast.info('Redirected to Owner Workspace.');
        window.history.replaceState(null, '', '/portal/owner/dashboard');
        setCurrentRoute('/portal/owner/dashboard');
        return;
      }
      if (cleanPath === '/portal/client' || cleanPath === '/portal/client/') {
        cleanPath = '/portal/client/dashboard';
      }
    }

    // Trainer portal guarding
    if (cleanPath.startsWith('/portal/trainer')) {
      if (!user) {
        setReturnUrl(cleanPath);
        window.history.replaceState(null, '', '/login/trainer');
        setCurrentRoute('/login/trainer');
        return;
      }
      if (user.role === 'CLIENT') {
        toast.error('Access denied. Certified coach credentials required.');
        window.history.replaceState(null, '', '/portal/client/dashboard');
        setCurrentRoute('/portal/client/dashboard');
        return;
      }
      if (user.role === 'OWNER') {
        toast.info('Redirected to Owner Workspace.');
        window.history.replaceState(null, '', '/portal/owner/dashboard');
        setCurrentRoute('/portal/owner/dashboard');
        return;
      }
      if (cleanPath === '/portal/trainer' || cleanPath === '/portal/trainer/' || cleanPath.startsWith('/portal/trainer/messages')) {
        cleanPath = '/portal/trainer/dashboard';
      }
    }

    // Owner portal guarding
    if (cleanPath.startsWith('/portal/owner')) {
      if (!user) {
        setReturnUrl(cleanPath);
        window.history.replaceState(null, '', '/login/owner');
        setCurrentRoute('/login/owner');
        return;
      }
      if (user.role === 'CLIENT') {
        toast.error('Access denied. Executive owner credentials required.');
        window.history.replaceState(null, '', '/portal/client/dashboard');
        setCurrentRoute('/portal/client/dashboard');
        return;
      }
      if (user.role === 'TRAINER') {
        toast.error('Access denied. Executive owner credentials required.');
        window.history.replaceState(null, '', '/portal/trainer/dashboard');
        setCurrentRoute('/portal/trainer/dashboard');
        return;
      }
      if (cleanPath === '/portal/owner' || cleanPath === '/portal/owner/') {
        cleanPath = '/portal/owner/dashboard';
      }
    }

    // Workout detail subroute regex
    const workoutMatch = cleanPath.match(/^\/portal\/client\/fitness\/workouts\/([a-zA-Z0-9_-]+)/);
    if (workoutMatch) {
      setActiveWorkoutId(workoutMatch[1]);
    }

    setCurrentRoute(cleanPath);
  };

  // Sync browser URL bar with currentRoute if redirected on initial mount or route guard
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname !== currentRoute && !currentRoute.startsWith('/#')) {
      window.history.replaceState(null, '', currentRoute);
    }
  }, [currentRoute]);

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
  // ROUTE GUARDS: Protected Portal Paths (Client, Trainer & Owner Separation)
  // =========================================================================
  const isClientPortalRoute = currentRoute.startsWith('/portal/client');
  const isTrainerPortalRoute = currentRoute.startsWith('/portal/trainer');
  const isOwnerPortalRoute = currentRoute.startsWith('/portal/owner');
  const isGenericPortalRoute = currentRoute === '/portal' || currentRoute === '/portal/';

  if (isGenericPortalRoute) {
    if (!currentUser) {
      return (
        <LoginPage
          returnUrl="/portal"
          onSuccess={() => {
            const user = authService.getCurrentUser();
            if (user?.role === 'TRAINER') {
              navigateTo('/portal/trainer/dashboard');
            } else if (user?.role === 'OWNER') {
              navigateTo('/portal/owner/dashboard');
            } else {
              navigateTo('/portal/client/dashboard');
            }
          }}
          onNavigateRegister={() => navigateTo('/register')}
          onNavigateForgotPassword={() => navigateTo('/forgot-password')}
          onBackToHome={() => goToHomePage()}
        />
      );
    }
    if (currentUser.role === 'TRAINER') {
      navigateTo('/portal/trainer/dashboard');
    } else if (currentUser.role === 'OWNER') {
      navigateTo('/portal/owner/dashboard');
    } else {
      navigateTo('/portal/client/dashboard');
    }
  }

  // Client Route Guard
  if (isClientPortalRoute && (!currentUser || currentUser.role !== 'CLIENT')) {
    if (currentUser && currentUser.role === 'TRAINER') {
      window.history.replaceState(null, '', '/portal/trainer/dashboard');
      setCurrentRoute('/portal/trainer/dashboard');
      return null;
    }
    if (currentUser && currentUser.role === 'OWNER') {
      window.history.replaceState(null, '', '/portal/owner/dashboard');
      setCurrentRoute('/portal/owner/dashboard');
      return null;
    }
    return (
      <LoginPage
        returnUrl={currentRoute}
        onSuccess={() => {
          const user = authService.getCurrentUser();
          if (user?.role === 'TRAINER') {
            navigateTo('/portal/trainer/dashboard');
          } else if (user?.role === 'OWNER') {
            navigateTo('/portal/owner/dashboard');
          } else {
            navigateTo(currentRoute || '/portal/client/dashboard');
          }
        }}
        onBackToRoles={() => navigateTo('/login')}
        onSwitchToTrainerLogin={() => navigateTo('/login/trainer')}
        onNavigateRegister={() => navigateTo('/register')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  // Trainer Route Guard
  if (isTrainerPortalRoute && (!currentUser || currentUser.role !== 'TRAINER')) {
    if (currentUser && currentUser.role === 'CLIENT') {
      window.history.replaceState(null, '', '/portal/client/dashboard');
      setCurrentRoute('/portal/client/dashboard');
      return null;
    }
    if (currentUser && currentUser.role === 'OWNER') {
      window.history.replaceState(null, '', '/portal/owner/dashboard');
      setCurrentRoute('/portal/owner/dashboard');
      return null;
    }
    return (
      <TrainerLoginPage
        returnUrl={currentRoute}
        onSuccess={() => {
          const user = authService.getCurrentUser();
          if (user?.role === 'TRAINER') {
            navigateTo(currentRoute || '/portal/trainer/dashboard');
          } else if (user?.role === 'OWNER') {
            navigateTo('/portal/owner/dashboard');
          } else {
            navigateTo('/portal/client/dashboard');
          }
        }}
        onBackToRoles={() => navigateTo('/login')}
        onSwitchToClientLogin={() => navigateTo('/login/client')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  // Owner Route Guard
  if (isOwnerPortalRoute) {
    if (!currentUser) {
      return (
        <OwnerLoginPage
          returnUrl={currentRoute}
          onSuccess={() => {
            const user = authService.getCurrentUser();
            const target = currentRoute && currentRoute.startsWith('/portal/owner') ? currentRoute : '/portal/owner/dashboard';
            toast.success(`Welcome to Executive Workspace, ${user?.name || 'Owner'}`);
            navigateTo(target);
          }}
          onBackToRoles={() => navigateTo('/login')}
          onBackToHome={() => goToHomePage()}
          onSwitchToClientLogin={() => navigateTo('/login/client')}
          onSwitchToTrainerLogin={() => navigateTo('/login/trainer')}
          onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        />
      );
    }
    if (currentUser.role === 'CLIENT') {
      toast.error('Access denied. Executive owner credentials required.');
      window.history.replaceState(null, '', '/portal/client/dashboard');
      setCurrentRoute('/portal/client/dashboard');
      return null;
    }
    if (currentUser.role === 'TRAINER') {
      toast.error('Access denied. Executive owner credentials required.');
      window.history.replaceState(null, '', '/portal/trainer/dashboard');
      setCurrentRoute('/portal/trainer/dashboard');
      return null;
    }
  }

  // =========================================================================
  // AUTH ROUTES: Centralized Role Selection & Dedicated Portals
  // =========================================================================
  if (currentRoute === '/login' || currentRoute === '/login/') {
    return (
      <RoleSelectionPage
        onSelectClient={() => navigateTo('/login/client')}
        onSelectTrainer={() => navigateTo('/login/trainer')}
        onSelectOwner={() => navigateTo('/login/owner')}
        onBackToHome={() => goToHomePage()}
        onNavigateDirectWorkspace={(path) => navigateTo(path)}
        onOpenContact={() => {
          goToHomePage();
          setTimeout(() => {
            const el = document.getElementById('contact');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 150);
        }}
      />
    );
  }

  if (currentRoute === '/login/client' || currentRoute.startsWith('/login?role=client')) {
    return (
      <LoginPage
        returnUrl={returnUrl}
        onSuccess={() => {
          const user = authService.getCurrentUser();
          const target = user?.role === 'TRAINER'
            ? '/portal/trainer/dashboard'
            : (returnUrl && returnUrl.startsWith('/portal/client') ? returnUrl : '/portal/client/dashboard');
          toast.success(`Signed in as ${user?.name || 'Member'}`);
          navigateTo(target);
          setReturnUrl('');
        }}
        onBackToRoles={() => navigateTo('/login')}
        onSwitchToTrainerLogin={() => navigateTo('/login/trainer')}
        onNavigateRegister={() => navigateTo('/register')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  if (currentRoute === '/login/trainer' || currentRoute.startsWith('/login?role=trainer')) {
    return (
      <TrainerLoginPage
        returnUrl={returnUrl}
        onSuccess={() => {
          const user = authService.getCurrentUser();
          const target = user?.role === 'CLIENT'
            ? '/portal/client/dashboard'
            : (returnUrl && returnUrl.startsWith('/portal/trainer') ? returnUrl : '/portal/trainer/dashboard');
          toast.success(`Welcome back Coach ${user?.name || 'Trainer'}`);
          navigateTo(target);
          setReturnUrl('');
        }}
        onBackToRoles={() => navigateTo('/login')}
        onSwitchToClientLogin={() => navigateTo('/login/client')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
        onBackToHome={() => goToHomePage()}
      />
    );
  }

  if (currentRoute === '/login/owner' || currentRoute.startsWith('/login?role=owner')) {
    return (
      <OwnerLoginPage
        returnUrl={returnUrl}
        onSuccess={() => {
          const user = authService.getCurrentUser();
          const target = returnUrl && returnUrl.startsWith('/portal/owner') ? returnUrl : '/portal/owner/dashboard';
          toast.success(`Welcome to Executive Workspace, ${user?.name || 'Owner'}`);
          navigateTo(target);
          setReturnUrl('');
        }}
        onBackToRoles={() => navigateTo('/login')}
        onBackToHome={() => goToHomePage()}
        onSwitchToClientLogin={() => navigateTo('/login/client')}
        onSwitchToTrainerLogin={() => navigateTo('/login/trainer')}
        onNavigateForgotPassword={() => navigateTo('/forgot-password')}
      />
    );
  }

  if (currentRoute === '/register' || currentRoute === '/join') {
    return (
      <RegisterPage
        initialPlanInterest={registeredPlanInterest}
        onSuccess={() => {
          toast.success('Registration successful! Directing to your client workspace.');
          navigateTo('/portal/client/dashboard');
        }}
        onNavigateLogin={() => navigateTo('/login/client')}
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
  // AUTHENTICATED TRAINER PORTAL ROUTES (Trainer Role Only - 5 Core Pages)
  // =========================================================================
  if (isTrainerPortalRoute && currentUser && currentUser.role === 'TRAINER') {
    let activeTab: TrainerTab = 'dashboard';
    if (currentRoute.startsWith('/portal/trainer/schedule')) {
      activeTab = 'schedule';
    } else if (currentRoute.startsWith('/portal/trainer/clients')) {
      activeTab = 'clients';
    } else if (currentRoute.startsWith('/portal/trainer/workouts')) {
      activeTab = 'workouts';
    } else if (currentRoute.startsWith('/portal/trainer/assessments')) {
      activeTab = 'assessments';
    } else if (currentRoute.startsWith('/portal/trainer/messages')) {
      // Safe alias redirect to dashboard since messages section has been removed
      window.history.replaceState(null, '', '/portal/trainer/dashboard');
      setCurrentRoute('/portal/trainer/dashboard');
      return null;
    }

    return (
      <TrainerShell
        currentUser={currentUser}
        activeTab={activeTab}
        onNavigateTab={(tab) => {
          setTrainerParam(undefined);
          setOpenWorkoutCreateModal(false);
          setOpenNewAssessmentModal(false);
          if (tab === 'dashboard') navigateTo('/portal/trainer/dashboard');
          else if (tab === 'schedule') navigateTo('/portal/trainer/schedule');
          else if (tab === 'clients') navigateTo('/portal/trainer/clients');
          else if (tab === 'workouts') navigateTo('/portal/trainer/workouts');
          else if (tab === 'assessments') navigateTo('/portal/trainer/assessments');
        }}
        onNavigatePublic={() => goToHomePage()}
      >
        {activeTab === 'dashboard' ? (
          <TrainerDashboardPage
            currentUser={currentUser}
            onNavigateTab={(tab, param) => {
              if (param) setTrainerParam(param);
              navigateTo(`/portal/trainer/${tab}`);
            }}
            onOpenCreateWorkout={() => {
              setOpenWorkoutCreateModal(true);
              navigateTo('/portal/trainer/workouts');
            }}
            onOpenNewAssessment={() => {
              setOpenNewAssessmentModal(true);
              navigateTo('/portal/trainer/assessments');
            }}
          />
        ) : activeTab === 'schedule' ? (
          <TrainerSchedulePage
            currentUser={currentUser}
            onNavigateTab={(tab, param) => {
              if (param) setTrainerParam(param);
              navigateTo(`/portal/trainer/${tab}`);
            }}
          />
        ) : activeTab === 'clients' ? (
          <TrainerClientsPage
            currentUser={currentUser}
            onNavigateTab={(tab, param) => {
              if (param) setTrainerParam(param);
              navigateTo(`/portal/trainer/${tab}`);
            }}
            initialSelectedClientId={trainerParam}
          />
        ) : activeTab === 'workouts' ? (
          <TrainerWorkoutPlansPage
            currentUser={currentUser}
            onNavigateTab={(tab, param) => {
              if (param) setTrainerParam(param);
              navigateTo(`/portal/trainer/${tab}`);
            }}
            openCreateModalInitially={openWorkoutCreateModal}
          />
        ) : (
          <TrainerAssessmentsPage
            currentUser={currentUser}
            onNavigateTab={(tab, param) => {
              if (param) setTrainerParam(param);
              navigateTo(`/portal/trainer/${tab}`);
            }}
            initialClientId={trainerParam}
            openNewAssessmentInitially={openNewAssessmentModal}
          />
        )}
      </TrainerShell>
    );
  }

  // =========================================================================
  // AUTHENTICATED OWNER PORTAL ROUTES (Owner Role Only - 8 Core Pages)
  // =========================================================================
  if (isOwnerPortalRoute && currentUser && currentUser.role === 'OWNER') {
    let activeTab: OwnerTab = 'dashboard';
    if (currentRoute.startsWith('/portal/owner/members')) {
      activeTab = 'members';
    } else if (currentRoute.startsWith('/portal/owner/staff')) {
      activeTab = 'staff';
    } else if (currentRoute.startsWith('/portal/owner/schedule')) {
      activeTab = 'schedule';
    } else if (currentRoute.startsWith('/portal/owner/finance')) {
      activeTab = 'finance';
    } else if (currentRoute.startsWith('/portal/owner/leads')) {
      activeTab = 'leads';
    } else if (currentRoute.startsWith('/portal/owner/maintenance')) {
      activeTab = 'maintenance';
    } else if (currentRoute.startsWith('/portal/owner/reports')) {
      activeTab = 'reports';
    }

    return (
      <OwnerShell
        currentUser={currentUser}
        activeTab={activeTab}
        selectedBranchId={selectedBranchId}
        onSelectBranch={(branchId) => {
          setSelectedBranchId(branchId);
          try {
            localStorage.setItem('fitclub_owner_branch', branchId);
          } catch {
            // ignore
          }
        }}
        onNavigateTab={(tab) => {
          navigateTo(`/portal/owner/${tab}`);
        }}
        onNavigatePublic={() => goToHomePage()}
      >
        {activeTab === 'dashboard' ? (
          <OwnerDashboardPage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
            onNavigateTab={(tab) => navigateTo(`/portal/owner/${tab}`)}
          />
        ) : activeTab === 'members' ? (
          <OwnerMembersPage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        ) : activeTab === 'staff' ? (
          <OwnerStaffPage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        ) : activeTab === 'schedule' ? (
          <OwnerSchedulePage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        ) : activeTab === 'finance' ? (
          <OwnerFinancePage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        ) : activeTab === 'leads' ? (
          <OwnerLeadsPage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        ) : activeTab === 'maintenance' ? (
          <OwnerMaintenancePage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        ) : (
          <OwnerReportsPage
            currentUser={currentUser}
            selectedBranchId={selectedBranchId}
          />
        )}
      </OwnerShell>
    );
  }

  // =========================================================================
  // AUTHENTICATED PORTAL ROUTES (Client Role Only)
  // =========================================================================
  if (isClientPortalRoute && currentUser && currentUser.role === 'CLIENT') {
    let activeTab: PortalTab = 'home';
    if (currentRoute.startsWith('/portal/client/fitness')) {
      activeTab = 'fitness';
    } else if (currentRoute.startsWith('/portal/client/schedule')) {
      activeTab = 'schedule';
    } else if (currentRoute.startsWith('/portal/client/membership')) {
      activeTab = 'membership';
    } else if (currentRoute.startsWith('/portal/client/member-services')) {
      activeTab = 'services';
    } else if (currentRoute.startsWith('/portal/client/chatbot')) {
      activeTab = 'chatbot';
    }

    const isWorkoutDetail = currentRoute.startsWith('/portal/client/fitness/workouts/');

    return (
      <PortalShell
        currentUser={currentUser}
        activeTab={activeTab}
        onNavigateTab={(tab) => {
          if (tab === 'home') navigateTo('/portal/client/dashboard');
          else if (tab === 'fitness') navigateTo('/portal/client/fitness');
          else if (tab === 'schedule') navigateTo('/portal/client/schedule');
          else if (tab === 'membership') navigateTo('/portal/client/membership');
          else if (tab === 'services') navigateTo('/portal/client/member-services');
          else if (tab === 'chatbot') navigateTo('/portal/client/chatbot');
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
              else if (tab === 'home') navigateTo('/portal/client/dashboard');
            }}
          />
        ) : activeTab === 'services' ? (
          <MemberServicesPage currentUser={currentUser} />
        ) : activeTab === 'chatbot' ? (
          <AskChatbotPage
            currentUser={currentUser}
            onNavigateTab={(tab) => {
              if (tab === 'home') navigateTo('/portal/client/dashboard');
              else if (tab === 'fitness') navigateTo('/portal/client/fitness');
              else if (tab === 'schedule') navigateTo('/portal/client/schedule');
              else if (tab === 'membership') navigateTo('/portal/client/membership');
              else if (tab === 'services') navigateTo('/portal/client/member-services');
              else if (tab === 'chatbot') navigateTo('/portal/client/chatbot');
            }}
            onOpenWorkout={(id) => {
              setActiveWorkoutId(id);
              navigateTo(`/portal/client/fitness/workouts/${id}`);
            }}
          />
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
              navigateTo('/login');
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
              onOpenChatbot={() => setIsChatbotOpen(true)}
              onJoinFitClub={(planName) => {
                setRegisteredPlanInterest(planName || 'Elite Athletic All-Access');
                navigateTo('/register');
              }}
            />

            {/* 7. Contact / Ready to Start CTA */}
            <ContactCTA />
          </main>

          {/* Floating Plan Advisor Chatbot at the Left */}
          <PlanChatbot
            activeSection={activeSection}
            isOpenControlled={isChatbotOpen}
            onToggleControlled={setIsChatbotOpen}
            onViewPlanByName={(planName) => {
              const allPlans = [...PLANS_DATA, ...SPECIALIZED_PLANS_DATA];
              const match = allPlans.find(
                p => p.name.toLowerCase().includes(planName.toLowerCase()) || 
                     planName.toLowerCase().includes(p.name.toLowerCase())
              );
              if (match) {
                setSelectedPlan(match);
              } else {
                setIsCompareModalOpen(true);
              }
            }}
            onComparePlans={() => setIsCompareModalOpen(true)}
            onJoinFitClub={(planName) => {
              setRegisteredPlanInterest(planName || 'Elite Athletic All-Access');
              navigateTo('/register');
            }}
            onOpenContact={scrollToContact}
          />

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
    </div>
  );
};

export default App;