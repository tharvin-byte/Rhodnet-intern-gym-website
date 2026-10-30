import React from 'react';
import { Info, Star, ShieldCheck } from 'lucide-react';
import type { ExperienceItem } from '../types';
import { Modal } from './Modal';

interface VideoModalProps {
  item: ExperienceItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const VideoModal: React.FC<VideoModalProps> = ({ item, isOpen, onClose }) => {
  if (!item) return null;

  const isVideo = item.type === 'Videos';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={item.title}
      subtitle={`${item.categoryLabel} • ${item.tag}`}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-5">
        
        {/* Media Player / Presentation Container */}
        <div className="relative aspect-video bg-black rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
          {isVideo && item.videoUrl ? (
            <video
              controls
              autoPlay
              playsInline
              poster={item.thumbnail}
              className="w-full h-full object-cover"
            >
              <source src={item.videoUrl} type="video/mp4" />
              Your browser does not support video playback.
            </video>
          ) : (
            <div className="relative w-full h-full">
              <img
                src={item.thumbnail}
                alt={item.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-6 text-center">
                <div className="bg-black/80 border border-white/15 p-6 rounded-2xl max-w-md">
                  <Info className="w-6 h-6 text-[#f97316] mx-auto mb-2" />
                  <h4 className="text-white font-bold uppercase text-sm mb-1">{item.title}</h4>
                  <p className="text-xs text-zinc-300 italic">{item.excerpt}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Narrative & Member Review Details */}
        <div className="p-5 rounded-2xl bg-zinc-950/80 border border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5 text-[#f97316]">
                {[...Array(item.rating || 5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#f97316] text-[#f97316]" />
                ))}
              </div>
              <span className="text-xs font-bold text-white ml-1">5.0 / 5.0</span>
            </div>

            {item.service && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#fb923c] bg-white/5 px-2.5 py-1 rounded border border-white/10">
                {item.service}
              </span>
            )}
          </div>

          <p className="text-sm text-zinc-200 leading-relaxed italic mb-4">
            {item.excerpt}
          </p>

          <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-400">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#f97316]" />
              <span className="font-semibold text-zinc-200">{item.authorOrSpeaker}</span>
            </div>
            <span className="text-[11px] text-zinc-500 uppercase tracking-wider font-semibold">
              Verified Member Feedback
            </span>
          </div>
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="py-2.5 px-6 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs uppercase tracking-wider transition-colors cursor-pointer"
          >
            Close View
          </button>
        </div>

      </div>
    </Modal>
  );
};
