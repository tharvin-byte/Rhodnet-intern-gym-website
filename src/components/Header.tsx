import React, { useState, useEffect } from 'react';
import { Menu, X, ArrowUpRight, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { NavSection } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface HeaderProps {
  activeSection: NavSection;
  onNavigate: (sectionId: NavSection) => void;
  onOpenContact: () => void;
  onOpenLogin?: () => void;
  isLoggedIn?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeSection,
  onNavigate,
  onOpenContact,
  onOpenLogin,
  isLoggedIn = false,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks: { id: NavSection; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'transformations', label: 'Transformations' },
    { id: 'experience', label: 'Experience' },
    { id: 'plans', label: 'Plans' },
  ];

  const handleLinkClick = (id: NavSection) => {
    setIsMobileMenuOpen(false);
    setTimeout(() => {
      onNavigate(id);
    }, 50);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-[#09090b]/85 backdrop-blur-xl border-b border-white/10 py-3 shadow-2xl shadow-black/60'
          : 'bg-transparent py-5'
      }`}
      role="banner"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo / Wordmark on Left */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home');
            }}
            className="group flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] rounded-lg py-1 select-none"
            aria-label="FitClub Gym Homepage"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] via-[#ea580c] to-amber-600 flex items-center justify-center text-black font-black text-xl tracking-tighter shadow-lg shadow-[#f97316]/25 group-hover:scale-105 group-hover:rotate-1 transition-all duration-200">
              FC
            </div>
            <span className="text-2xl font-black tracking-wider text-white flex items-center">
              FIT<span className="text-[#f97316]">CLUB</span>
            </span>
          </a>

          {/* Desktop Navigation — Exactly 4 Primary Tabs with Motion Active Pill */}
          <nav
            className="hidden md:flex items-center gap-1 bg-[#121217]/90 px-3 py-1.5 rounded-full border border-white/10 backdrop-blur-md shadow-inner"
            aria-label="Primary Navigation"
          >
            {navLinks.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => handleLinkClick(link.id)}
                  className={`relative px-4 py-1.5 text-sm font-bold rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316] cursor-pointer isolate ${
                    isActive ? 'text-black' : 'text-zinc-300 hover:text-white hover:bg-white/5'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {/* Smooth Sliding Pill Indicator */}
                  {isActive && (
                    <motion.div
                      layoutId={prefersReducedMotion ? undefined : 'activeTabIndicator'}
                      className="absolute inset-0 bg-[#f97316] rounded-full shadow-md shadow-[#f97316]/30 z-0"
                      transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Header Action Buttons (Member Login + Contact CTA, not primary tabs) */}
          <div className="hidden md:flex items-center gap-2.5">
            <motion.button
              whileTap={{ scale: 0.96 }}
              whileHover={{ scale: 1.02 }}
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-extrabold text-zinc-300 hover:text-white hover:bg-white/10 px-3.5 py-2 rounded-full border border-white/10 transition-all duration-200 cursor-pointer"
              aria-label={isLoggedIn ? 'Go to Member Portal' : 'Member Login'}
            >
              <User className="w-3.5 h-3.5 text-[#f97316]" />
              <span>{isLoggedIn ? 'Member Portal' : 'Member Login'}</span>
            </motion.button>

            <motion.button
              whileTap={{ scale: 0.96 }}
              whileHover={{ scale: 1.02 }}
              onClick={onOpenContact}
              className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-extrabold bg-white/10 hover:bg-[#f97316] text-white hover:text-black px-4 py-2 rounded-full border border-white/15 hover:border-transparent transition-all duration-200 cursor-pointer shadow-sm hover:shadow-[#f97316]/30"
            >
              <span>Get in Touch</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </motion.button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6 text-[#f97316]" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer — strictly 4 tabs with Spring Animation */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-navigation"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-[#0e0e12]/95 backdrop-blur-xl border-b border-zinc-800 px-4 pt-3 pb-6 overflow-hidden"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((link) => {
                const isActive = activeSection === link.id;
                return (
                  <button
                    key={link.id}
                    onClick={() => handleLinkClick(link.id)}
                    className={`text-left px-4 py-3 rounded-xl text-base font-bold transition-all cursor-pointer flex items-center justify-between ${
                      isActive
                        ? 'bg-[#f97316] text-black shadow-md shadow-[#f97316]/25 font-extrabold'
                        : 'text-zinc-300 hover:text-white hover:bg-zinc-800/60'
                    }`}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span>{link.label}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-black"></span>}
                  </button>
                );
              })}
              <div className="pt-3 border-t border-zinc-800/80 mt-2 space-y-2">
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    setIsMobileMenuOpen(false);
                    onOpenLogin?.();
                  }}
                  className="w-full text-center py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white font-extrabold rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer border border-white/10 flex items-center justify-center gap-2"
                >
                  <User className="w-3.5 h-3.5 text-[#f97316]" />
                  <span>{isLoggedIn ? 'Enter Member Portal' : 'Member Login'}</span>
                </a>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onOpenContact();
                  }}
                  className="w-full text-center py-3 bg-white/10 hover:bg-[#f97316] text-white hover:text-black font-extrabold rounded-xl text-sm uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Contact Our Team →
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
