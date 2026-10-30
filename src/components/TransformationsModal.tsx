import React from 'react';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { TRANSFORMATIONS_DATA } from '../data/gymData';
import { Modal } from './Modal';

interface TransformationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContactClick: () => void;
}

export const TransformationsModal: React.FC<TransformationsModalProps> = ({
  isOpen,
  onClose,
  onContactClick,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Member Transformations & Case Studies"
      subtitle="Verified progression logs from dedicated FitClub athletes"
      maxWidth="max-w-4xl"
    >
      <div className="space-y-6">
        
        {/* Transformations Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto pr-1">
          {TRANSFORMATIONS_DATA.map((item) => (
            <div
              key={item.id}
              className="bg-zinc-950/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between"
            >
              <div>
                <div className="grid grid-cols-2 gap-2 aspect-[16/9] mb-3 rounded-xl overflow-hidden border border-white/5">
                  <div className="relative">
                    <img
                      src={item.beforeImage}
                      alt={`${item.memberLabel} Before Transformation`}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-1 left-1 bg-black/85 text-[9px] font-black uppercase px-1.5 py-0.5 rounded text-zinc-300 border border-white/10 tracking-wider">
                      BEFORE
                    </span>
                  </div>
                  <div className="relative">
                    <img
                      src={item.afterImage}
                      alt={`${item.memberLabel} After Transformation`}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute bottom-1 right-1 bg-[#f97316] text-black text-[9px] font-black uppercase px-1.5 py-0.5 rounded tracking-wider shadow-sm">
                      AFTER
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-[#f97316] font-bold uppercase">{item.category}</span>
                  <span className="text-zinc-400">{item.timeframe}</span>
                </div>
                
                <h4 className="text-white font-bold text-sm uppercase mb-1">{item.resultLabel}</h4>
                <p className="text-xs text-zinc-300 leading-relaxed mb-3">{item.story}</p>
              </div>

              <div className="pt-2 border-t border-white/5 text-[10px] text-zinc-400 flex items-center justify-between">
                <span>{item.memberLabel}</span>
                <span className="text-[#f97316] font-semibold">Consent Verified</span>
              </div>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/5 text-xs text-zinc-400 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
          <p>
            Individual outcomes vary depending on starting health biomarkers, consistency, sleep, and compliance with coaching instructions. FitClub makes no guarantees of specific weight loss or muscle gain timelines.
          </p>
        </div>

        {/* CTA */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              onClose();
              onContactClick();
            }}
            className="flex-1 py-3.5 rounded-xl bg-[#f97316] hover:bg-[#fb923c] text-black font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Start Your Own Transformation</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="py-3.5 px-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </Modal>
  );
};
