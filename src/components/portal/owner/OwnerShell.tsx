import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  Shield,
  Calendar,
  CreditCard,
  TrendingUp,
  Wrench,
  BarChart3,
  Bell,
  LogOut,
  ChevronDown,
  Building2,
  ExternalLink,
  X,
  Menu,
  Sliders,
  CheckCircle2,
  MapPin,
  Clock,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User as AuthUser } from '../../../types/auth';
import type { OwnerTab, GymBranch } from '../../../types/owner';
import { authService } from '../../../services/authService';
import { ownerDataService } from '../../../services/ownerDataService';
import type { NotificationItem } from '../../../types/portal';
import { formatNotificationTime } from '../../../utils/notificationTime';

interface OwnerShellProps {
  currentUser: AuthUser;
  activeTab: OwnerTab;
  selectedBranchId: string; // 'all' | branchId
  onSelectBranch: (branchId: string) => void;
  onNavigateTab: (tab: OwnerTab) => void;
  onNavigatePublic: () => void;
  children: React.ReactNode;
}

export const OwnerShell: React.FC<OwnerShellProps> = ({
  currentUser,
  activeTab,
  selectedBranchId,
  onSelectBranch,
  onNavigateTab,
  onNavigatePublic,
  children,
}) => {
  const [branches, setBranches] = useState<GymBranch[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [isBranchDropdownOpen, setIsBranchDropdownOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [settingsActiveTab, setSettingsActiveTab] = useState<'profile' | 'branches' | 'hours' | 'roles'>('profile');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const branchRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setBranches(ownerDataService.getBranches());
    setNotifications(ownerDataService.getNotifications());
    const unsub = ownerDataService.subscribe(() => {
      setBranches(ownerDataService.getBranches());
      setNotifications(ownerDataService.getNotifications());
    });
    const syncAll = () => {
      void ownerDataService.hydrateOwnerPortal();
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
    void ownerDataService.hydrateOwnerPortal();
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [isNotifOpen]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (branchRef.current && !branchRef.current.contains(e.target as Node)) {
        setIsBranchDropdownOpen(false);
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
    const updated = ownerDataService.markAllNotificationsAsRead();
    setNotifications([...updated]);
  };

  const handleNotificationClick = (n: NotificationItem) => {
    const updated = ownerDataService.markNotificationAsRead(n.id);
    setNotifications([...updated]);
    setIsNotifOpen(false);
    const url = n.actionUrl || '';
    if (url.includes('members')) onNavigateTab('members');
    else if (url.includes('leads')) onNavigateTab('leads');
    else if (url.includes('maintenance')) onNavigateTab('maintenance');
    else if (url.includes('finance')) onNavigateTab('finance');
    else if (url.includes('staff')) onNavigateTab('staff');
    else if (url.includes('schedule')) onNavigateTab('schedule');
    else if (url.includes('reports')) onNavigateTab('reports');
    else onNavigateTab('dashboard');
  };

  const handleLogout = () => {
    authService.logout();
    onNavigatePublic();
  };

  // Strictly 8 Primary Owner Navigation Destinations in Exact Order
  const primaryNavItems: Array<{
    id: OwnerTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    path: string;
    badge?: string;
  }> = [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/portal/owner/dashboard' },
      { id: 'members', label: 'Members & Memberships', icon: Users, path: '/portal/owner/members' },
      { id: 'staff', label: 'Staff & Trainers', icon: Shield, path: '/portal/owner/staff' },
      { id: 'schedule', label: 'Schedule & Operations', icon: Calendar, path: '/portal/owner/schedule' },
      { id: 'finance', label: 'Finance & Payments', icon: CreditCard, path: '/portal/owner/finance' },
      { id: 'leads', label: 'Leads & Growth', icon: TrendingUp, path: '/portal/owner/leads' },
      { id: 'maintenance', label: 'Maintenance & Facilities', icon: Wrench, path: '/portal/owner/maintenance' },
      { id: 'reports', label: 'Reports & Analytics', icon: BarChart3, path: '/portal/owner/reports' },
    ];

  const getBreadcrumbLabel = () => {
    switch (activeTab) {
      case 'dashboard': return 'Dashboard';
      case 'members': return 'Members & Memberships';
      case 'staff': return 'Staff & Trainers';
      case 'schedule': return 'Schedule & Operations';
      case 'finance': return 'Finance & Payments';
      case 'leads': return 'Leads & Growth';
      case 'maintenance': return 'Maintenance & Facilities';
      case 'reports': return 'Reports & Analytics';
      default: return 'Owner Workspace';
    }
  };

  const currentBranch = branches.find(b => b.id === selectedBranchId);
  const branchCount = branches.length || 3;
  const currentBranchLabel = selectedBranchId === 'all'
    ? `All Branches (${branchCount})`
    : currentBranch ? currentBranch.name : 'All Branches';
  const ownerInitials = currentUser.name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'ER';

  return (
    <div className="min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col font-sans selection:bg-[#f97316] selection:text-black overflow-x-clip">
      {/* Background glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-10 left-1/3 w-[min(650px,90vw)] h-[350px] bg-amber-500/5 rounded-full blur-[140px]" />
        <div className="absolute bottom-10 right-10 w-[min(24rem,80vw)] h-96 bg-[#f97316]/5 rounded-full blur-[120px]" />
      </div>

      <div className="flex-1 flex w-full relative z-10">
        {/* DESKTOP LEFT SIDEBAR */}
        <aside className="hidden lg:flex w-64 flex-col justify-between border-r border-white/10 bg-[#0c0c10]/95 backdrop-blur-md shrink-0 sticky top-0 h-screen select-none">
          {/* Top Brand Logo */}
          <div className="p-5 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 via-[#ea580c] to-[#f97316] flex items-center justify-center text-black font-black text-lg shadow-lg shadow-amber-500/25">
                FC
              </div>
              <div>
                <span className="text-xl font-black tracking-wider text-white">
                  FIT<span className="text-[#f97316]">CLUB</span>
                </span>
                <span className="block text-[10px] uppercase tracking-widest font-extrabold text-amber-400">
                  OWNER PORTAL
                </span>
              </div>
            </div>
          </div>

          {/* 8 Primary Navigation Destinations in Exact Order */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            <div className="px-3 pb-2 text-[10px] font-black uppercase tracking-widest text-zinc-500">
              Executive Governance
            </div>
            {primaryNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigateTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${isActive
                    ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-md shadow-amber-500/10'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-zinc-500'}`} />
                    <span className="tracking-wide">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bottom Owner Profile & Settings Footer */}
          <div className="p-3 border-t border-white/10 bg-zinc-950/60 space-y-2">
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-amber-400" />
                <span>Settings & Permissions</span>
              </div>
              <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-bold">Admin</span>
            </button>

            <div className="flex items-center justify-between p-2 rounded-xl bg-white/5 border border-white/5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-[#f97316] text-black font-black flex items-center justify-center text-xs shrink-0 shadow">
                  {ownerInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
                  <div className="text-[10px] text-amber-400 uppercase tracking-wider font-black">
                    Gym Owner
                  </div>
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Log Out"
                className="p-1.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>

        {/* MAIN WORKSPACE BODY */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* TOP HEADER BAR */}
          <header className="min-h-16 border-b border-white/10 bg-[#09090b]/90 backdrop-blur-md px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sticky top-0 z-30">
            {/* Left: Mobile Drawer Trigger + Breadcrumb */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
              <button
                onClick={() => setIsMobileMenuOpen(true)}
                aria-label="Open owner menu"
                className="lg:hidden p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <div className="flex items-center gap-2 text-xs min-w-0">
                <span className="hidden sm:inline text-zinc-500 font-medium whitespace-nowrap">Owner Workspace</span>
                <span className="hidden sm:inline text-zinc-600">/</span>
                <span className="text-amber-400 font-bold uppercase tracking-wider font-teko text-base sm:text-lg truncate">
                  {getBreadcrumbLabel()}
                </span>
              </div>
            </div>

            {/* Right: Multi-Branch Selector, Notifications, Profile */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {/* Multi-Branch Selector Dropdown */}
              <div className="relative" ref={branchRef}>
                <button
                  onClick={() => {
                    setIsNotifOpen(false);
                    setIsProfileMenuOpen(false);
                    setIsBranchDropdownOpen(!isBranchDropdownOpen);
                  }}
                  className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] sm:text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
                  aria-label="Filter gym branch"
                >
                  <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden md:inline text-zinc-400 font-normal">Branch:</span>
                  <span className="font-bold text-white max-w-[82px] sm:max-w-[140px] truncate">{currentBranchLabel}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                </button>

                {isBranchDropdownOpen && (
                  <div className="fixed inset-x-3 top-[4.25rem] w-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-64 bg-[#121217] border border-white/10 rounded-2xl shadow-2xl py-2 z-50 animate-fadeIn">
                    <div className="px-3.5 py-1.5 text-[10px] font-black uppercase tracking-wider text-zinc-500 border-b border-white/5 mb-1">
                      Multi-Branch Governance
                    </div>
                    <button
                      onClick={() => {
                        onSelectBranch('all');
                        setIsBranchDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-3.5 py-2 text-xs text-left cursor-pointer transition-colors ${selectedBranchId === 'all'
                        ? 'bg-amber-500/15 text-amber-400 font-bold'
                        : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                        }`}
                    >
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-amber-400" />
                        <span>All Branches ({branchCount} Facilities)</span>
                      </div>
                      {selectedBranchId === 'all' && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />}
                    </button>

                    {branches.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => {
                          onSelectBranch(b.id);
                          setIsBranchDropdownOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2 text-xs text-left cursor-pointer transition-colors ${selectedBranchId === b.id
                          ? 'bg-amber-500/15 text-amber-400 font-bold'
                          : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                          }`}
                      >
                        <div className="truncate">
                          <div className="font-medium text-white">{b.name}</div>
                          <div className="text-[10px] text-zinc-500">{b.city} • {b.activeMembersCount} Members</div>
                        </div>
                        {selectedBranchId === b.id && <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  onClick={() => setIsNotifOpen(!isNotifOpen)}
                  className="relative p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 cursor-pointer transition-colors"
                  aria-label="View notifications"
                >
                  <Bell className="w-4 h-4 text-zinc-300" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-amber-500 text-black font-black text-[9px] rounded-full flex items-center justify-center shadow-md">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {isNotifOpen && (
                  <div className="fixed inset-x-3 top-[4.25rem] w-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 bg-[#121217] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-fadeIn">
                    <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-zinc-950/80">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-amber-400" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Executive Alerts</span>
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[11px] text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                        >
                          Mark all read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-zinc-500">
                          No pending facility alerts.
                        </div>
                      ) : (
                        notifications.map((n) => {
                          const timeFmt = formatNotificationTime(n, nowMs);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => handleNotificationClick(n)}
                              className={`w-full text-left p-3.5 text-xs transition-colors cursor-pointer block hover:bg-white/[0.04] ${n.read ? 'bg-transparent text-zinc-400' : 'bg-amber-500/5 text-zinc-200'
                                }`}
                            >
                              <div className="flex items-start justify-between mb-1 gap-2">
                                <span className="font-bold text-white leading-tight">{n.title}</span>
                                <span
                                  title={timeFmt.full}
                                  className="text-[10px] text-zinc-400 shrink-0 font-mono"
                                >
                                  {timeFmt.display}
                                </span>
                              </div>
                              <p className="text-[11px] text-zinc-400 line-clamp-2 mb-1">{n.message}</p>
                              {!n.read && (
                                <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Owner Profile Dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  onClick={() => {
                    setIsBranchDropdownOpen(false);
                    setIsNotifOpen(false);
                    setIsProfileMenuOpen(!isProfileMenuOpen);
                  }}
                  aria-label="Owner profile menu"
                  className="flex items-center gap-1.5 sm:gap-2 p-1 sm:pl-2 sm:pr-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  {currentUser.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.name}
                      className="w-7 h-7 rounded-lg object-cover ring-1 ring-amber-400/50 shadow-sm"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-[#f97316] text-black font-black flex items-center justify-center text-xs shadow-sm">
                      {ownerInitials}
                    </div>
                  )}
                  <span className="hidden md:inline text-xs font-bold text-white">{currentUser.name}</span>
                  <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-zinc-400" />
                </button>

                {isProfileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 max-w-[calc(100vw-1.5rem)] bg-[#121217] border border-white/10 rounded-2xl shadow-2xl py-2 z-50 animate-fadeIn">
                    <div className="px-4 py-2 border-b border-white/10">
                      <div className="text-xs font-bold text-white truncate">{currentUser.name}</div>
                      <div className="text-[11px] text-zinc-400 truncate">{currentUser.email}</div>
                      <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 mt-0.5">
                        Role: {currentUser.role}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setIsSettingsModalOpen(true);
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-zinc-300 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <Sliders className="w-4 h-4 text-amber-400" />
                      <span>Settings & Permissions</span>
                    </button>

                    <button
                      onClick={() => {
                        onNavigatePublic();
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-zinc-300 hover:text-white hover:bg-white/5 cursor-pointer transition-colors"
                    >
                      <ExternalLink className="w-4 h-4 text-zinc-400" />
                      <span>View Public Website</span>
                    </button>

                    <div className="border-t border-white/10 mt-1 pt-1">
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs text-red-400 hover:bg-red-500/10 cursor-pointer transition-colors font-semibold"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out of Portal</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* MAIN PAGE CONTENT */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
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
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 bottom-0 left-0 w-72 max-w-[85vw] bg-[#0c0c10] border-r border-white/10 flex flex-col justify-between p-5"
            >
              <div className="flex flex-col min-h-0 flex-1">
                <div className="flex items-center justify-between pb-5 border-b border-white/10 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-[#f97316] flex items-center justify-center text-black font-black text-base">
                      FC
                    </div>
                    <div>
                      <span className="text-lg font-black tracking-wider text-white">
                        FIT<span className="text-[#f97316]">CLUB</span>
                      </span>
                      <span className="block text-[9px] uppercase tracking-widest font-extrabold text-amber-400">
                        OWNER WORKSPACE
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white bg-white/5 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <nav className="mt-5 space-y-1 flex-1 overflow-y-auto pr-0.5">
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
                        className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-xs font-bold cursor-pointer ${isActive
                          ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                          : 'text-zinc-400 hover:text-white hover:bg-white/5'
                          }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-zinc-500'}`} />
                          <span>{item.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="pt-4 border-t border-white/10 space-y-2">
                <button
                  onClick={() => {
                    setIsSettingsModalOpen(true);
                    setIsMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-amber-400" />
                  <span>Settings & Permissions</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-400 hover:bg-red-500/10 cursor-pointer font-bold"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* SETTINGS & PERMISSIONS MODAL */}
      <AnimatePresence>
        {isSettingsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative w-full max-w-3xl bg-[#121217] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-6 border-b border-white/10 flex items-center justify-between gap-3 bg-zinc-950/80">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Sliders className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white font-teko truncate">
                      Gym Governance &amp; Facility Settings
                    </h2>
                    <p className="text-xs text-zinc-400 line-clamp-2">
                      Multi-branch operating parameters, access controls &amp; franchise configuration
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsSettingsModalOpen(false)}
                  aria-label="Close settings"
                  className="p-2 rounded-xl text-zinc-400 hover:text-white bg-white/5 hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Internal Settings Tabs */}
              <div className="px-4 sm:px-6 border-b border-white/10 flex gap-4 overflow-x-auto bg-zinc-900/40 shrink-0">
                <button
                  onClick={() => setSettingsActiveTab('profile')}
                  className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    settingsActiveTab === 'profile'
                      ? 'border-amber-500 text-amber-400'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Business Profile
                </button>
                <button
                  onClick={() => setSettingsActiveTab('branches')}
                  className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    settingsActiveTab === 'branches'
                      ? 'border-amber-500 text-amber-400'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Branch Configuration
                </button>
                <button
                  onClick={() => setSettingsActiveTab('hours')}
                  className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    settingsActiveTab === 'hours'
                      ? 'border-amber-500 text-amber-400'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Operating Hours &amp; Access
                </button>
                <button
                  onClick={() => setSettingsActiveTab('roles')}
                  className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    settingsActiveTab === 'roles'
                      ? 'border-amber-500 text-amber-400'
                      : 'border-transparent text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Roles &amp; Permissions
                </button>
              </div>

              {/* Settings Tab Content */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
                {settingsActiveTab === 'profile' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-zinc-400 mb-1 font-semibold">Legal Entity Name</label>
                        <input
                          type="text"
                          readOnly
                          value="FitClub Performance Facilities LLC"
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 mb-1 font-semibold">Federal Tax ID / EIN</label>
                        <input
                          type="text"
                          readOnly
                          value="XX-XXX9281 (Verified)"
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-zinc-400"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 mb-1 font-semibold">Executive Contact Email</label>
                        <input
                          type="text"
                          readOnly
                          value={currentUser.email}
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 mb-1 font-semibold">Primary Currency</label>
                        <input
                          type="text"
                          readOnly
                          value="USD ($) — Reconciled Daily"
                          className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-white"
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-zinc-300">
                      <div className="font-bold text-amber-400 mb-1 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4" /> Multi-Branch Single Source of Truth
                      </div>
                      <p className="text-[11px] leading-relaxed text-zinc-400">
                        Changes to membership plans, trainers, and service policies configured here dynamically update the public website, client mobile portal, and trainer coaching suite without code redeployment.
                      </p>
                    </div>
                  </div>
                )}

                {settingsActiveTab === 'branches' && (
                  <div className="space-y-4">
                    {branches.map((b) => (
                      <div key={b.id} className="p-4 rounded-2xl bg-zinc-950/80 border border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm">{b.name}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-amber-500/10 text-amber-400 border border-amber-500/20">
                              {b.code}
                            </span>
                          </div>
                          <div className="text-zinc-400 text-[11px] mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-zinc-500" />
                            {b.address}, {b.city}
                          </div>
                          <div className="text-zinc-500 text-[10px] mt-0.5">
                            Director: {b.managerName} • Max Capacity: {b.capacity}
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-500/10 text-green-400 border border-green-500/20">
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {settingsActiveTab === 'hours' && (
                  <div className="space-y-3">
                    <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10">
                      <div className="font-bold text-white flex items-center gap-1.5 mb-1">
                        <Clock className="w-4 h-4 text-amber-400" /> 24/7 Access & IoT Turnstiles
                      </div>
                      <p className="text-zinc-400 text-[11px] leading-relaxed">
                        RFID badge and QR mobile turnstiles are active 24/7 for authenticated Elite and Premium members at the Downtown Metro Flagship. Olympic and West End branches operate with 5 AM - 11 PM access windows.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-zinc-950 border border-white/10">
                      <div className="font-bold text-white mb-1">Notice Policy & Billing Cycle</div>
                      <p className="text-zinc-400 text-[11px] leading-relaxed">
                        Monthly dues bill automatically on the 1st of each month. 30-day notice is required for cancellations as enforced in the Client Portal.
                      </p>
                    </div>
                  </div>
                )}

                {settingsActiveTab === 'roles' && (
                  <div className="space-y-3">
                    <div className="border border-white/10 rounded-2xl overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left">
                        <thead className="bg-zinc-950 text-zinc-400 text-[10px] uppercase font-bold border-b border-white/10">
                          <tr>
                            <th className="p-3">Role</th>
                            <th className="p-3">Portal Access</th>
                            <th className="p-3">Financial Data</th>
                            <th className="p-3">Staff Management</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-[11px]">
                          <tr>
                            <td className="p-3 font-bold text-amber-400">OWNER</td>
                            <td className="p-3 text-zinc-300">All 8 Owner Pages</td>
                            <td className="p-3 text-green-400 font-semibold">Full Access (Revenue/Expenses)</td>
                            <td className="p-3 text-green-400 font-semibold">Full Hire / Assign</td>
                          </tr>
                          <tr>
                            <td className="p-3 font-bold text-[#f97316]">TRAINER</td>
                            <td className="p-3 text-zinc-300">Trainer Coaching Suite</td>
                            <td className="p-3 text-zinc-500">Restricted</td>
                            <td className="p-3 text-zinc-500">Restricted</td>
                          </tr>
                          <tr>
                            <td className="p-3 font-bold text-blue-400">CLIENT</td>
                            <td className="p-3 text-zinc-300">Client Portal Only</td>
                            <td className="p-3 text-zinc-500">Own Invoices Only</td>
                            <td className="p-3 text-zinc-500">None</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-white/10 bg-zinc-950/80 flex items-center justify-end">
                <button
                  onClick={() => setIsSettingsModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold uppercase text-xs tracking-wider cursor-pointer shadow-md shadow-amber-500/20"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
