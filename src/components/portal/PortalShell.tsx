import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  Dumbbell,
  Calendar,
  CreditCard,
  Bell,
  LogOut,
  ChevronRight,
  User,
  Wrench,
  Bot,
  ExternalLink,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../types/auth';
import type { NotificationItem } from '../../types/portal';
import { authService } from '../../services/authService';
import { portalDataService } from '../../services/portalDataService';
import { formatNotificationTime } from '../../utils/notificationTime';

export type PortalTab = 'home' | 'fitness' | 'schedule' | 'membership' | 'services' | 'chatbot';

interface PortalShellProps {
  currentUser: AuthUser;
  activeTab: PortalTab;
  onNavigateTab: (tab: PortalTab) => void;
  onNavigatePublic: () => void;
  children: React.ReactNode;
}

export const PortalShell: React.FC<PortalShellProps> = ({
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

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setNotifications(portalDataService.getNotifications());
    const unsub = portalDataService.subscribe(() => {
      setNotifications(portalDataService.getNotifications());
    });
    const syncAll = () => {
      void portalDataService.hydrateClientPortal();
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
    void portalDataService.hydrateClientPortal();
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

  const handleNotificationClick = (notif: NotificationItem) => {
    const updated = portalDataService.markNotificationAsRead(notif.id);
    setNotifications([...updated]);
    setIsNotifOpen(false);
    const url = notif.actionUrl || '';
    if (url.includes('fitness')) onNavigateTab('fitness');
    else if (url.includes('schedule')) onNavigateTab('schedule');
    else if (url.includes('membership')) onNavigateTab('membership');
    else if (url.includes('member-services') || url.includes('services')) onNavigateTab('services');
    else if (url.includes('chatbot')) onNavigateTab('chatbot');
    else if (url.includes('dashboard')) onNavigateTab('home');
  };

  const handleLogout = () => {
    authService.logout();
    onNavigatePublic();
  };

  // Primary navigation: exactly 4 items in this order
  const primaryNavItems = [
    { id: 'home' as PortalTab, label: 'Home', icon: Home, path: '/portal/client/dashboard' },
    { id: 'fitness' as PortalTab, label: 'My Fitness', icon: Dumbbell, path: '/portal/client/fitness' },
    { id: 'schedule' as PortalTab, label: 'Schedule & Activity', icon: Calendar, path: '/portal/client/schedule' },
    { id: 'membership' as PortalTab, label: 'Membership', icon: CreditCard, path: '/portal/client/membership' },
  ];

  const isChatbotView = activeTab === 'chatbot';

  return (
    <div
      className={`bg-[#09090b] text-white flex flex-col md:flex-row selection:bg-[#f97316] selection:text-black overflow-x-clip ${
        isChatbotView ? 'h-[100dvh] overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* =========================================================================
          DESKTOP LEFT SIDEBAR
         ========================================================================= */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 bg-[#0e0e12] border-r border-white/10 shrink-0 sticky top-0 h-screen z-30">
        {/* Brand Area */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between">
          <button
            onClick={() => onNavigateTab('home')}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] via-[#ea580c] to-amber-600 flex items-center justify-center text-black font-black text-lg shadow-lg shadow-[#f97316]/20 group-hover:scale-105 transition-transform">
              FC
            </div>
            <div>
              <span className="text-xl font-black tracking-wider text-white">
                FIT<span className="text-[#f97316]">CLUB</span>
              </span>
              <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#f97316]/80 -mt-1">
                Client Workspace
              </span>
            </div>
          </button>
        </div>

        {/* Primary Navigation - Strictly 4 Items in Order */}
        <nav className="p-4 space-y-1.5" aria-label="Portal Navigation">
          <span className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">
            Main Destinations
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
                {isActive ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-black" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-500" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Auxiliary Section Links (Accessible without altering the 4 primary destinations) */}
        <div className="px-4 pt-4 mt-2 border-t border-white/5 flex-1 overflow-y-auto space-y-1.5" aria-label="Auxiliary Services">
          <span className="px-3 text-[10px] font-black uppercase tracking-widest text-zinc-500 block mb-2">
            Auxiliary Services
          </span>
          <button
            onClick={() => onNavigateTab('services')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'services'
              ? 'bg-white/10 text-white font-bold border border-white/15'
              : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
          >
            <div className="flex items-center gap-3">
              <Wrench className="w-4 h-4 text-[#f97316]" />
              <span>Member Services</span>
            </div>
            <span className="text-[10px] uppercase font-bold text-zinc-500 bg-zinc-800/80 px-1.5 py-0.5 rounded">
              Desk
            </span>
          </button>

          <button
            onClick={() => onNavigateTab('chatbot')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer ${activeTab === 'chatbot'
              ? 'bg-[#f97316]/15 text-white font-bold border border-[#f97316]/30'
              : 'text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
          >
            <div className="flex items-center gap-3">
              <Bot className="w-4 h-4 text-[#f97316]" />
              <span>Ask Chatbot</span>
            </div>
            <span className="text-[10px] uppercase font-bold text-[#f97316] bg-[#f97316]/15 px-1.5 py-0.5 rounded">
              AI
            </span>
          </button>
        </div>

        {/* Desktop Member Status Card */}
        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-900/80 border border-white/5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f97316] to-[#ea580c] text-black font-black flex items-center justify-center text-xs shadow-md shrink-0">
              {currentUser.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <span className="block text-xs font-black text-white truncate">{currentUser.name}</span>
              <span className="block text-[10px] text-zinc-400 font-mono truncate flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" title="Active Member" />
                {currentUser.memberNumber}
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* =========================================================================
          MAIN CONTENT AREA & TOPBAR
         ========================================================================= */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          isChatbotView
            ? 'h-full min-h-0 overflow-hidden pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0'
            : 'pb-[calc(5.25rem+env(safe-area-inset-bottom))] md:pb-8'
        }`}
      >
        {/* Topbar */}
        <header className="sticky top-0 z-20 bg-[#09090b]/85 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          {/* Mobile Logo / Breadcrumb */}
          <div className="flex items-center gap-3 md:hidden">
            <button
              onClick={() => onNavigateTab('home')}
              className="flex items-center gap-2 focus:outline-none"
            >
              <div className="w-7 h-7 rounded-lg bg-[#f97316] text-black font-black flex items-center justify-center text-sm">
                FC
              </div>
              <span className="font-black text-white text-base tracking-wider">FITCLUB</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-zinc-400">
            <span>Client Workspace</span>
            <span>/</span>
            <span className="text-white font-bold capitalize">
              {activeTab === 'services'
                ? 'Member Services'
                : activeTab === 'chatbot'
                  ? 'Ask Chatbot'
                  : activeTab}
            </span>
          </div>

          {/* Right Header Actions: Notification Bell + Profile Avatar */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Notification Bell Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen(!isNotifOpen)}
                className="relative p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-zinc-300 hover:text-white hover:border-white/20 transition-all cursor-pointer"
                aria-label={`Notifications, ${unreadCount} unread`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-[#f97316] text-black text-[10px] font-black flex items-center justify-center shadow-md">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              <AnimatePresence>
                {isNotifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="fixed inset-x-3 top-16 w-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-2xl bg-[#14141a] border border-white/15 shadow-2xl shadow-black/80 py-3 z-50 overflow-hidden"
                  >
                    <div className="px-4 pb-2.5 border-b border-white/10 flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-white">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[11px] text-[#f97316] hover:underline font-semibold cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-zinc-500">
                          No notifications right now.
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const timeFmt = formatNotificationTime(notif, nowMs);
                          return (
                            <button
                              key={notif.id}
                              type="button"
                              onClick={() => handleNotificationClick(notif)}
                              className={`w-full text-left p-3.5 hover:bg-white/[0.04] transition-colors cursor-pointer block ${!notif.read ? 'bg-[#f97316]/5' : ''
                                }`}
                            >
                              <div className="flex items-start justify-between gap-2 mb-1">
                                <span className="text-xs font-bold text-white leading-tight">
                                  {notif.title}
                                </span>
                                <span
                                  title={timeFmt.full}
                                  className="text-[10px] text-zinc-400 shrink-0 font-mono"
                                >
                                  {timeFmt.display}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-400 leading-relaxed mb-1.5">
                                {notif.message}
                              </p>
                              {!notif.read && (
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#f97316]" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Avatar Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-zinc-900 border border-white/10 hover:border-white/20 transition-all cursor-pointer"
                aria-label="Member profile menu"
              >
                <div className="w-7 h-7 rounded-lg overflow-hidden bg-[#f97316]/20 border border-[#f97316]/40 flex items-center justify-center shrink-0">
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-4 h-4 text-[#f97316]" />
                  )}
                </div>
                <div className="hidden sm:block text-left">
                  <span className="block text-xs font-extrabold text-white leading-none">
                    {currentUser.name}
                  </span>
                  <span className="block text-[10px] text-zinc-400 font-mono mt-0.5">
                    {currentUser.memberNumber}
                  </span>
                </div>
              </button>

              {/* Profile Dropdown Menu */}
              <AnimatePresence>
                {isProfileMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-[#14141a] border border-white/15 shadow-2xl shadow-black/80 py-2 z-50"
                  >
                    <div className="px-4 py-3 border-b border-white/10">
                      <span className="block text-xs font-black text-white truncate">{currentUser.name}</span>
                      <span className="block text-[11px] text-zinc-400 font-mono truncate">{currentUser.email}</span>
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#f97316]/15 text-[#f97316] text-[10px] font-black uppercase tracking-wider">
                        Role: {currentUser.role}
                      </div>
                    </div>

                    <div className="p-1 space-y-0.5">
                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          setIsProfileModalOpen(true);
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                      >
                        <User className="w-3.5 h-3.5 text-zinc-400" />
                        <span>My Profile &amp; Bio</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onNavigateTab('services');
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                      >
                        <Wrench className="w-3.5 h-3.5 text-[#f97316]" />
                        <span>Member Services Desk</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onNavigateTab('chatbot');
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                      >
                        <Bot className="w-3.5 h-3.5 text-[#f97316]" />
                        <span>Ask Chatbot</span>
                      </button>

                      <button
                        onClick={() => {
                          setIsProfileMenuOpen(false);
                          onNavigatePublic();
                        }}
                        className="w-full px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                        <span>FitClub Public Website</span>
                      </button>

                      <div className="pt-1 mt-1 border-t border-white/5">
                        <button
                          onClick={handleLogout}
                          className="w-full px-3 py-2 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 flex items-center gap-2.5 transition-colors cursor-pointer text-left"
                        >
                          <LogOut className="w-3.5 h-3.5 text-red-400" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        {/* Dynamic Portal Page Route View */}
        <main
          className={
            isChatbotView
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden w-full'
              : 'flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full'
          }
        >
          {children}
        </main>
      </div>

      {/* =========================================================================
          MOBILE BOTTOM NAVIGATION (Exactly 4 Primary Destinations)
         ========================================================================= */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 bg-[#0e0e12]/95 backdrop-blur-xl border-t border-white/10 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around z-40 shadow-2xl"
        aria-label="Mobile Member Navigation"
      >
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigateTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1 px-1 rounded-xl transition-all cursor-pointer min-w-0 ${
                isActive ? 'text-[#f97316]' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Icon className="w-5 h-5 mb-1 shrink-0" />
              <span className={`text-[10px] tracking-tight truncate max-w-full ${isActive ? 'font-black' : 'font-medium'}`}>
                {item.label === 'Schedule & Activity' ? 'Schedule' : item.label}
              </span>
              <span
                className={`w-1 h-1 rounded-full mt-0.5 ${isActive ? 'bg-[#f97316]' : 'bg-transparent'}`}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </nav>

      {/* =========================================================================
          MY PROFILE MODAL
         ========================================================================= */}
      <AnimatePresence>
        {isProfileModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121217] rounded-3xl p-5 sm:p-8 border border-white/15 max-w-md w-full max-h-[90vh] overflow-y-auto relative shadow-2xl"
            >
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="absolute top-4 right-4 p-2 rounded-full text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-white/10">
                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-[#f97316]/20 border border-[#f97316]/40 flex items-center justify-center shrink-0">
                  {currentUser.avatarUrl ? (
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-8 h-8 text-[#f97316]" />
                  )}
                </div>
                <div>
                  <h3 className="text-xl font-black text-white">{currentUser.name}</h3>
                  <span className="text-xs text-zinc-400 font-mono">{currentUser.memberNumber}</span>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                      Active Member
                    </span>
                    <span className="text-[10px] font-semibold text-zinc-400">
                      Since {currentUser.joinedDate}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 flex items-center justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Email Address</span>
                  <span className="text-white font-mono truncate text-right">{currentUser.email}</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 flex items-center justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Phone Contact</span>
                  <span className="text-white truncate text-right">{currentUser.phone || '+1 (555) 234-8901'}</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 flex items-center justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Assigned Coach</span>
                  <span className="text-[#f97316] font-bold truncate text-right">{currentUser.assignedTrainerName || 'Coach Marcus Vance'}</span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 flex items-center justify-between gap-3">
                  <span className="text-zinc-400 shrink-0">Authorized Role</span>
                  <span className="text-white font-bold text-right">{currentUser.role}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <span className="text-[11px] text-zinc-500">Need info updated? Contact front desk.</span>
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-colors"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};