import React from 'react';
import { Shield, FileText, Mail, ArrowUp } from 'lucide-react';
import { motion } from 'motion/react';
import type { NavSection } from '../types';
import { useReducedMotion } from '../hooks/useReducedMotion';

interface FooterProps {
  onNavigate: (sectionId: NavSection) => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onOpenContact: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onOpenPrivacy,
  onOpenTerms,
  onOpenContact,
}) => {
  const prefersReducedMotion = useReducedMotion();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  const navLinks: { id: NavSection; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'transformations', label: 'Transformations' },
    { id: 'experience', label: 'Experience' },
    { id: 'plans', label: 'Plans' },
  ];

  return (
    <footer className="bg-[#070709] border-t border-white/10 pt-16 pb-12 text-zinc-400" role="contentinfo">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          
          {/* Brand Column */}
          <div className="md:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#f97316] to-[#ea580c] flex items-center justify-center text-black font-black text-lg tracking-tighter shadow-md shadow-[#f97316]/20">
                  FC
                </div>
                <span className="text-2xl font-black tracking-wider text-white">
                  FIT<span className="text-[#f97316]">CLUB</span>
                </span>
              </div>
              <p className="text-sm text-zinc-400 max-w-sm leading-relaxed mb-6">
                Premium personal coaching, modern biomechanical strength equipment, and a results-driven athletic community.
              </p>
            </div>

            {/* Social Links (Strictly marked placeholders to prevent URL fabrication) */}
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block mb-3">
                Official Channels (Config Placeholders)
              </span>
              <div className="flex items-center gap-3">
                {/* Instagram SVG */}
                <motion.a
                  whileHover={prefersReducedMotion ? {} : { scale: 1.08 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.95 }}
                  href="#social-placeholder"
                  onClick={(e) => {
                    e.preventDefault();
                    alert('Social Link Placeholder: Connect with FitClub Official Social Media once verified URLs are provided.');
                  }}
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 hover:border-[#f97316] text-zinc-400 hover:text-[#f97316] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
                  aria-label="FitClub Instagram profile (Placeholder)"
                >
                  <svg className="w-4 h-4 fill-currentColor" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                  </svg>
                </motion.a>

                {/* Facebook SVG */}
                <motion.a
                  whileHover={prefersReducedMotion ? {} : { scale: 1.08 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.95 }}
                  href="#social-placeholder"
                  onClick={(e) => {
                    e.preventDefault();
                    alert('Social Link Placeholder: Connect with FitClub Official Social Media once verified URLs are provided.');
                  }}
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 hover:border-[#f97316] text-zinc-400 hover:text-[#f97316] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
                  aria-label="FitClub Facebook page (Placeholder)"
                >
                  <svg className="w-4 h-4 fill-currentColor" viewBox="0 0 24 24">
                    <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z"/>
                  </svg>
                </motion.a>

                {/* YouTube SVG */}
                <motion.a
                  whileHover={prefersReducedMotion ? {} : { scale: 1.08 }}
                  whileTap={prefersReducedMotion ? {} : { scale: 0.95 }}
                  href="#social-placeholder"
                  onClick={(e) => {
                    e.preventDefault();
                    alert('Social Link Placeholder: Connect with FitClub Official Social Media once verified URLs are provided.');
                  }}
                  className="w-10 h-10 rounded-xl bg-zinc-900 border border-white/10 hover:border-[#f97316] text-zinc-400 hover:text-[#f97316] flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f97316]"
                  aria-label="FitClub YouTube channel (Placeholder)"
                >
                  <svg className="w-4 h-4 fill-currentColor" viewBox="0 0 24 24">
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                </motion.a>
              </div>
            </div>
          </div>

          {/* Primary Navigation Column — Exactly the approved 4 tabs */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-sm">
              {navLinks.map((link) => (
                <li key={link.id}>
                  <button
                    onClick={() => onNavigate(link.id)}
                    className="hover:text-[#f97316] transition-colors cursor-pointer text-zinc-300 hover:underline"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal and Support Column */}
          <div className="md:col-span-4">
            <h4 className="text-xs font-bold uppercase tracking-widest text-white mb-4">
              Governance & Support
            </h4>
            <ul className="space-y-2.5 text-sm mb-6">
              <li>
                <button
                  onClick={onOpenPrivacy}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Shield className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Privacy Policy</span>
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenTerms}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Terms of Service</span>
                </button>
              </li>
              <li>
                <button
                  onClick={onOpenContact}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-2"
                >
                  <Mail className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Contact Front Desk</span>
                </button>
              </li>
            </ul>

            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-[#f97316] transition-colors cursor-pointer"
            >
              <span>Back to Top</span>
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Compliance Notice */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <p>© 2026 FitClub Gym. All rights reserved.</p>
          <p className="text-zinc-400 text-center sm:text-right">
            Certified Training Facility • Results based on individual consistency & coaching protocol.
          </p>
        </div>
      </div>
    </footer>
  );
};
