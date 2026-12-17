import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Dumbbell,
  ClipboardCheck,
  Bell,
  LogOut,
  ChevronRight,
  User as UserIcon,
  ExternalLink,
  X,
  Menu,
  Shield,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../types/auth';
import type { TrainerTab, NotificationItem } from '../../types/portal';
import { authService } from '../../services/authService';
import { portalDataService } from '../../services/portalDataService';
import { formatNotificationTime } from '../../utils/notificationTime';

interface TrainerShellProps {
  currentUser: AuthUser;
  activeTab: TrainerTab;
  onNavigateTab: (tab: TrainerTab) => void;
  onNavigatePublic: () => void;
  children: React.ReactNode;
}

export const TrainerShell: React.FC<TrainerShellProps> = ({
  currentUser,
  activeTab,
  onNavigateTab,
  onNavigatePublic,
  children,
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotifications(portalDataService.getNotifications());
    const unsub = portalDataService.subscribe(() => {
      setNotifications(portalDataService.getNotifications());
    });
    const syncAll = () => {
      void portalDataService.hydrateTrainerPortal();
      void authService.refreshCurrentUser();
    };
    syncAll();
    window.addEventListener('focus', syncAll);
    return () => {
      unsub();
      window.removeEventListener('focus', syncAll);
    };
  }, [currentUser.id]);

  useEffect(() => {
    if (!isNotifOpen) return;
    setNowMs(Date.now());
    void portalDataService.hydrateTrainerPortal();
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isNotifOpen]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleMarkAllRead = () => {
    const updated = portalDataService.markAllNotificationsAsRead();
    setNotifications([...updated]);
  };

  const handleNotificationClick = (n: NotificationItem) => {
    const updated = portalDataService.markNotificationAsRead(n.id);
    setNotifications([...updated]);
    setIsNotifOpen(false);
    const url = n.actionUrl || '';
    if (url.includes('assessments')) onNavigateTab('assessments');
    else if (url.includes('clients')) onNavigateTab('clients');
    else if (url.includes('workouts')) onNavigateTab('workouts');
    else if (url.includes('schedule')) onNavigateTab('schedule');
    else if (url.includes('dashboard')) onNavigateTab('dashboard');
  };

  const handleLogout = () => {
    authService.logout();
    onNavigatePublic();
  };

  // Strictly 5 Primary Trainer Navigation Destinations in Exact Order
  const primaryNavItems: Array<{
    id: TrainerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    path: string;
    badge?: string;
  }> = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/portal/trainer/dashboard' },
      { id: 'schedule', label: 'My Schedule', icon: Calendar, path: '/portal/trainer/schedule' },
      { id: 'clients', label: 'My Clients', icon: Users, path: '/portal/trainer/clients' },
      { id: 'workouts', label: 'Workout Plans', icon: Dumbbell, path: '/portal/trainer/workouts' },
      { id: 'assessments', label: 'Assessments', icon: ClipboardCheck, path: '/portal/trainer/assessments' },
    ];

  const getBreadcrumbLabel = () => {
    switch (activeTab) {
      case 'dashboard': return 'Dashboard';
      case 'schedule': return 'My Schedule & Sessions';
      case 'clients': return 'My Assigned Clients';
      case 'workouts': return 'Workout Plans & Prescriptions';
      case 'assessments': return 'Assessments';
      default: return 'Trainer Workspace';
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-white flex flex-col md:flex-row selection:bg-[#f97316] selection:text-black">
      {/* =========================================================================
          DESKTOP LEFT SIDEBAR
         ========================================================================= */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 bg-[#0e0e12] border-r border-white/10 shrink-0 sticky top-0 h-screen z-30">
        {/* Brand Area */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <button
            onClick={() => onNavigateTab('dashboard')}
            className="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] via-[#ea580c] to-amber-600 flex items-center justify-center text-black font-black text-lg shadow-lg shadow-[#f97316]/20 group-hover:scale-105 transition-transform">
              FC
            </div>
            <div>
              <span className="text-xl font-black tracking-wider text-white">
                FIT<span className="text-[#f97316]">CLUB</span>
              </span>
              <div className="flex items-center gap-1.5 -mt-1">
                <span className="block text-[10px] font-black uppercase tracking-widest text-[#f97316]">
                  TRAINER WORKSPACE
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#f97316]/20 text-[#f97316] text-[8px] font-black uppercase border border-[#f97316]/30">
                  STAFF
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Primary Navigation - Strictly 6 Items in Order */}
        <nav className="p-4 space-y-1.5 flex-1 overflow-y-auto" aria-label="Trainer Portal Navigation">
          <span className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">
            Trainer Destinations
          </span>
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigateTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer group ${isActive
                  ? 'bg-[#f97316] text-black shadow-lg shadow-[#f97316]/20 font-black'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-zinc-400 group-hover:text-white'}`} />
                  <span>{item.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  {item.badge && !isActive && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#f97316]/20 text-[#f97316] text-[10px] font-bold border border-[#f97316]/30">
                      {item.badge}
                    </span>
                  )}
                  {isActive ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-black" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-500" />
                  )}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Trainer Footer Status Card */}
        <div className="p-4 border-t border-white/5 bg-[#09090b]/40">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#121217] border border-white/5">
            {currentUser.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-10 h-10 rounded-xl object-cover ring-2 ring-[#f97316]/40"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#f97316] to-amber-700 text-black font-black flex items-center justify-center text-sm">
                {currentUser.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-bold text-white truncate">
                {currentUser.name}
              </span>
              <span className="text-[10px] font-semibold text-[#f97316] flex items-center gap-1">
                <Shield className="w-3 h-3 text-[#f97316]" /> Staff Coach
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 text-zinc-500 hover:text-red-400 transition-colors rounded-lg hover:bg-white/5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          MOBILE SLIDE-OVER DRAWER (Fixed so it always opens in viewport)
         ========================================================================= */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 240 }}
              className="absolute top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-[#0e0e12] border-r border-white/10 flex flex-col justify-between p-5"
            >
              <div className="flex flex-col min-h-0 flex-1">
                <div className="flex items-center justify-between pb-4 border-b border-white/10 shrink-0">
                  <button
                    onClick={() => {
                      onNavigateTab('dashboard');
                      setIsMobileMenuOpen(false);
                    }}
                    className="flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center text-black font-black text-base shadow-lg shadow-[#f97316]/20">
                      FC
                    </div>
                    <div>
                      <span className="text-lg font-black tracking-wider text-white block leading-none">
                        FIT<span className="text-[#f97316]">CLUB</span>
                      </span>
                      <div className="flex items-center gap-1 mt-1">
                        <span className="text-[9px] font-extrabold text-[#f97316] uppercase tracking-wider">
                          TRAINER WORKSPACE
                        </span>
                        <span className="px-1 py-0.5 rounded bg-[#f97316]/20 text-[#f97316] text-[7px] font-black uppercase border border-[#f97316]/30">
                          STAFF
                        </span>
                      </div>
                    </div>
                  </button>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    aria-label="Close Mobile Menu"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-4 space-y-1.5 flex-1 overflow-y-auto pr-0.5" aria-label="Mobile Trainer Navigation">
                  {primaryNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          onNavigateTab(item.id);
                          setIsMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                          isActive
                            ? 'bg-[#f97316] text-black font-black'
                            : 'text-zinc-300 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </div>
                        {item.badge && !isActive && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#f97316]/20 text-[#f97316] text-[10px] font-bold">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2 shrink-0">
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsProfileModalOpen(true);
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-left transition-colors cursor-pointer"
                >
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="w-9 h-9 rounded-xl object-cover ring-1 ring-[#f97316]/60 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-[#f97316] text-black font-black flex items-center justify-center text-xs shrink-0">
                      {currentUser.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="block text-xs font-bold text-white truncate">{currentUser.name}</span>
                    <span className="block text-[10px] text-[#f97316] font-semibold">View Coach Profile</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onNavigatePublic();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-300 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4 text-zinc-400" />
                  <span>Public FitClub Website</span>
                </button>

                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-400 hover:bg-red-950/20 rounded-xl cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* =========================================================================
          MAIN CONTENT AREA (UNIFIED HEADER FOR MOBILE + DESKTOP)
         ========================================================================= */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Shared Top Header Bar (Mobile + Desktop) */}
        <header className="h-16 border-b border-white/10 md:border-white/5 bg-[#0e0e12]/95 md:bg-[#09090b]/80 backdrop-blur-md px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sticky top-0 z-30">
          {/* Left: Mobile Menu + Brand | Desktop Breadcrumb */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 text-zinc-300 hover:text-white rounded-xl bg-white/5 border border-white/10 shrink-0 cursor-pointer"
              aria-label="Open Mobile Menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              onClick={() => onNavigateTab('dashboard')}
              className="md:hidden flex items-center gap-2 min-w-0 text-left cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center text-black font-black text-xs shrink-0">
                FC
              </div>
              <div className="min-w-0">
                <span className="text-sm font-black tracking-wider text-white block leading-none truncate">
                  FIT<span className="text-[#f97316]">CLUB</span>
                </span>
                <span className="block text-[9px] font-extrabold text-[#f97316] uppercase tracking-wider truncate mt-0.5">
                  {getBreadcrumbLabel()}
                </span>
              </div>
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs font-medium text-zinc-400">
              <span>Trainer Workspace</span>
              <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
              <span className="text-white font-bold">{getBreadcrumbLabel()}</span>
            </div>
          </div>

          {/* Right Controls: Notifications + Trainer Profile Avatar (Visible on Mobile & Desktop!) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Notification Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => {
                  setIsProfileMenuOpen(false);
                  setIsNotifOpen(!isNotifOpen);
                }}
                className="p-2 rounded-xl bg-white/5 text-zinc-300 hover:text-white hover:bg-white/10 border border-white/10 transition-colors relative cursor-pointer"
                aria-label={`View notifications, ${unreadCount} unread`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#f97316] text-black text-[10px] font-black flex items-center justify-center shadow-md">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="fixed inset-x-3 top-16 w-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl bg-[#121217] border border-white/10 shadow-2xl p-4 z-50 text-xs"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold uppercase tracking-wider text-white">
                          Staff Notifications
                        </span>
                        {unreadCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#f97316]/20 text-[#f97316] text-[10px] font-bold">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[11px] text-[#f97316] hover:underline font-semibold"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-2.5">
                      {notifications.length === 0 ? (
                        <p className="text-zinc-500 py-4 text-center">No notifications at this time.</p>
                      ) : (
                        notifications.map((n) => {
                          const timeFmt = formatNotificationTime(n, nowMs);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              className={`w-full text-left p-3 rounded-xl transition-colors cursor-pointer block ${n.read ? 'bg-white/5 text-zinc-400 hover:bg-white/10' : 'bg-[#f97316]/10 text-white border border-[#f97316]/20 hover:bg-[#f97316]/15'
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <span className="font-bold text-white text-[11px] leading-tight">{n.title}</span>
                                <span
                                  title={timeFmt.full}
                                  className="text-[10px] text-zinc-400 shrink-0 font-mono"
                                >
                                  {timeFmt.display}
                                </span>
                              </div>
                              <p className="text-[11px] text-zinc-300 leading-relaxed">{n.message}</p>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                onClick={() => {
                  setIsNotifOpen(false);
                  setIsProfileMenuOpen(!isProfileMenuOpen);
                }}
                aria-label="Trainer profile menu"
                className="flex items-center gap-2 sm:gap-3 p-1 sm:p-1.5 sm:pr-3 rounded-xl sm:rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer group"
              >
                {currentUser.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-7 h-7 rounded-lg sm:rounded-xl object-cover ring-1 ring-[#f97316]/50"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg sm:rounded-xl bg-[#f97316] text-black font-black flex items-center justify-center text-xs">
                    {currentUser.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="text-left hidden lg:block">
                  <span className="block text-xs font-bold text-white group-hover:text-[#f97316] transition-colors leading-tight">
                    {currentUser.name}
                  </span>
                  <span className="text-[10px] text-zinc-400 font-medium">
                    {currentUser.memberNumber || 'Coach'}
                  </span>
                </div>
              </button>

              <AnimatePresence>
                {isProfileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#121217] border border-white/10 shadow-2xl p-2 z-50 text-xs"
                  >
                    <div className="p-3 border-b border-white/5 mb-1">
                      <p className="font-bold text-white">{currentUser.name}</p>
                      <p className="text-[11px] text-zinc-400 truncate">{currentUser.email}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#f97316]/20 text-[#f97316] text-[10px] font-black uppercase">
                        Certified Head Coach
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        setIsProfileModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/5 transition-colors text-left"
                    >
                      <UserIcon className="w-4 h-4 text-zinc-400" />
                      <span>Coach Credentials & Info</span>
                    </button>

                    <button
                      onClick={() => {
                        setIsProfileMenuOpen(false);
                        onNavigatePublic();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/5 transition-colors text-left"
                    >
                      <ExternalLink className="w-4 h-4 text-zinc-400" />
                      <span>Public FitClub Website</span>
                    </button>

                    <div className="my-1 border-t border-white/5" />

                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-red-400 hover:text-red-300 hover:bg-red-950/20 transition-colors text-left font-semibold"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Page Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Coach Credentials Modal */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] border border-white/10 rounded-3xl p-5 sm:p-8 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl relative"
            >
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl bg-white/5 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-4 mb-6">
                <img
                  src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=400&q=80'}
                  alt={currentUser.name}
                  className="w-16 h-16 rounded-2xl object-cover ring-2 ring-[#f97316]"
                />
                <div>
                  <h3 className="text-lg font-black text-white">{currentUser.name}</h3>
                  <p className="text-xs text-[#f97316] font-bold">Head Strength & Biomechanics Coach</p>
                  <p className="text-[11px] text-zinc-400">Staff ID: {currentUser.memberNumber || 'FC-STAFF-01'}</p>
                </div>
              </div>

              <div className="space-y-3 text-xs mb-6 bg-white/5 p-4 rounded-2xl border border-white/5">
                <div className="flex justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Email:</span>
                  <span className="text-white font-medium truncate text-right">{currentUser.email}</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Specialization:</span>
                  <span className="text-white font-medium text-right">Hypertrophy &amp; Biomechanics</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Certifications:</span>
                  <span className="text-white font-medium text-right">CSCS, FMS Level 2, USAW</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Branch Location:</span>
                  <span className="text-white font-medium text-right">FitClub Flagship (Midtown)</span>
                </div>
                <div className="flex justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Staff Since:</span>
                  <span className="text-white font-medium text-right">{currentUser.joinedDate || 'Mar 2022'}</span>
                </div>
              </div>

              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-black font-black uppercase tracking-wider text-xs transition-colors"
              >
                Close Profile
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
