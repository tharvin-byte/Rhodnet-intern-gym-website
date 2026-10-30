import React from 'react';
import { AlertCircle } from 'lucide-react';
import { Modal } from './Modal';

interface LegalModalProps {
  type: 'privacy' | 'terms' | null;
  isOpen: boolean;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ type, isOpen, onClose }) => {
  if (!type) return null;

  const isPrivacy = type === 'privacy';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isPrivacy ? 'FitClub Privacy Policy' : 'FitClub Terms of Service'}
      subtitle="Operational and data governance guidelines [Template placeholder]"
      maxWidth="max-w-2xl"
    >
      <div className="space-y-4 text-xs sm:text-sm text-zinc-300 leading-relaxed max-h-[60vh] overflow-y-auto pr-2">
        <div className="p-3.5 rounded-xl bg-[#f97316]/10 border border-[#f97316]/20 text-[#f97316] text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Notice: This document represents a standard facility draft pending gym legal team localization.</span>
        </div>

        {isPrivacy ? (
          <>
            <h4 className="text-white font-bold uppercase text-sm mt-4">1. Information We Collect</h4>
            <p>
              FitClub collects intake information strictly necessary to tailor physical training safely (e.g. name, contact information, emergency contacts, and movement limitation disclosures).
            </p>

            <h4 className="text-white font-bold uppercase text-sm mt-4">2. Usage of Client Data</h4>
            <p>
              Your personal data is used solely to administer your membership, book coaching sessions, and communicate facility updates. We do not sell or monetize personal athlete records.
            </p>

            <h4 className="text-white font-bold uppercase text-sm mt-4">3. Photography & Media Consent</h4>
            <p>
              Any before/after photographs or member testimonial videos are published strictly with documented, revocable client consent.
            </p>
          </>
        ) : (
          <>
            <h4 className="text-white font-bold uppercase text-sm mt-4">1. Membership & Facility Access</h4>
            <p>
              Members agree to follow facility floor etiquette, return free weights and plates to storage racks, and sanitize stations post-use.
            </p>

            <h4 className="text-white font-bold uppercase text-sm mt-4">2. Health & Physical Safety</h4>
            <p>
              All members affirm that they are in suitable physical condition for resistance training and cardiovascular exercise or have obtained medical clearance.
            </p>

            <h4 className="text-white font-bold uppercase text-sm mt-4">3. Cancellation & Freezing</h4>
            <p>
              Membership terms, pause requests, and cancellation notices are honored in accordance with your signed enrollment agreement with zero hidden penalty charges.
            </p>
          </>
        )}

        <div className="pt-4 flex justify-end">
          <button
            onClick={onClose}
            className="py-2.5 px-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            I Understand
          </button>
        </div>
      </div>
    </Modal>
  );
};
