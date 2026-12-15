import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  MessageSquare, 
  X, 
  Send, 
  Bot, 
  Sparkles, 
  ArrowRight, 
  RotateCcw
} from 'lucide-react';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { apiClient } from '../services/apiClient';

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  timestamp: string;
  actions?: {
    label: string;
    actionType: 'view_plan' | 'compare_plans' | 'join_plan' | 'contact_trial' | 'ask_query';
    payload?: string;
  }[];
}

interface PlanChatbotProps {
  activeSection?: string;
  isOpenControlled?: boolean;
  onToggleControlled?: (open: boolean) => void;
  onViewPlanByName?: (planName: string) => void;
  onComparePlans?: () => void;
  onJoinFitClub?: (planName?: string) => void;
  onOpenContact?: () => void;
}

const QUICK_PROMPTS = [
  { id: 'fit', label: '💡 Which plan is right for me?', query: 'Which membership plan should I choose based on my fitness goals?' },
  { id: 'compare', label: '⚖️ Basic vs Premium vs Elite', query: 'What is the main difference between Basic, Premium, and Elite plans?' },
  { id: 'specialized', label: '🎯 Specialized Coaching programs', query: 'Tell me about the Specialized Coaching programs like Prenatal and Calisthenics.' },
  { id: 'trial', label: '🎟️ How to book a free trial?', query: 'Can I book a complimentary 1-on-1 trial visit before committing?' },
  { id: 'pricing', label: '💳 How does pricing work?', query: 'How does your tiered custom intake rate and membership pricing work?' },
];

const renderFormattedText = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-extrabold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
};

export const PlanChatbot: React.FC<PlanChatbotProps> = ({
  activeSection,
  isOpenControlled,
  onToggleControlled,
  onViewPlanByName,
  onComparePlans,
  onJoinFitClub,
  onOpenContact,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = isOpenControlled !== undefined ? isOpenControlled : internalIsOpen;

  const setIsOpen = (open: boolean) => {
    if (onToggleControlled) {
      onToggleControlled(open);
    } else {
      setInternalIsOpen(open);
    }
  };
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showBubble, setShowBubble] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: "Hey there! 👋 I'm your FitClub Membership Advisor. Whether you're a beginner, an athlete, or returning to training, I'm here to help you choose the ideal plan or answer any facility questions.",
      timestamp: 'Just now',
      actions: [
        { label: 'Compare All Plans', actionType: 'compare_plans' },
        { label: 'Book 1-on-1 Trial', actionType: 'contact_trial' },
      ],
    },
  ]);

  // Show a gentle prompt bubble when the user scrolls to the plans section
  useEffect(() => {
    if (activeSection === 'plans' && !hasInteracted && !isOpen) {
      setShowBubble(true);
    }
  }, [activeSection, hasInteracted, isOpen]);

  // Auto-scroll to bottom of chat on new messages
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }, [messages, isTyping, isOpen, prefersReducedMotion]);

  const handleOpen = () => {
    setIsOpen(true);
    setShowBubble(false);
    setHasInteracted(true);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome-' + Date.now(),
        sender: 'bot',
        text: "Conversation reset! 👋 What would you like to know about our memberships, training programs, or facilities?",
        timestamp: 'Just now',
        actions: [
          { label: 'Compare All Plans', actionType: 'compare_plans' },
          { label: 'Book 1-on-1 Trial', actionType: 'contact_trial' },
        ],
      },
    ]);
  };

  const generateBotResponse = (query: string): { text: string; actions?: ChatMessage['actions'] } => {
    const q = query.toLowerCase();

    // 1. Comparison & Overview
    if (q.includes('difference') || q.includes('compare') || (q.includes('basic') && q.includes('premium'))) {
      return {
        text: `Here is a quick breakdown of our standard membership tiers:

• **Basic Plan**: Standard access for independent lifters needing premium machinery, Eleiko weights, and cardio decks.
• **Premium Plan (Most Popular)**: The sweet spot with custom workout splits, group athletic classes, coach reviews, and monthly adjustments.
• **Elite Plan**: All-access athletic coaching with a dedicated trainer (1-on-1), private recovery lounge, cold plunge, and unlimited guest passes.`,
        actions: [
          { label: 'View Premium Plan', actionType: 'view_plan', payload: 'Premium Plan' },
          { label: 'View Elite Plan', actionType: 'view_plan', payload: 'Elite Plan' },
          { label: 'Compare Side-by-Side', actionType: 'compare_plans' },
        ],
      };
    }

    // 2. Which plan is right for me / Goals
    if (q.includes('right for me') || q.includes('should i choose') || q.includes('recommend') || q.includes('goal')) {
      if (q.includes('beginner') || q.includes('start') || q.includes('new')) {
        return {
          text: `For beginners and those getting into a routine, we strongly recommend our **Premium Plan**! You get structured guidance, custom workouts, and coach reviews so you never have to guess what exercises to perform.`,
          actions: [
            { label: 'View Premium Plan', actionType: 'view_plan', payload: 'Premium Plan' },
            { label: 'Book a Coach Consultation', actionType: 'contact_trial' },
          ],
        };
      }
      if (q.includes('alone') || q.includes('self') || q.includes('budget') || q.includes('basic')) {
        return {
          text: `If you already have your own training program and just need uninterrupted access to world-class Eleiko lifting platforms and Rogue racks, the **Basic Plan** is perfect for you.`,
          actions: [
            { label: 'View Basic Plan', actionType: 'view_plan', payload: 'Basic Plan' },
            { label: 'Join Basic Plan', actionType: 'join_plan', payload: 'Basic Plan' },
          ],
        };
      }
      if (q.includes('serious') || q.includes('athlete') || q.includes('elite') || q.includes('1-on-1') || q.includes('personal coach')) {
        return {
          text: `For maximal results with full accountability, our **Elite Plan** includes a dedicated personal coach, biometric telemetry, customized mesocycles, and recovery suite access.`,
          actions: [
            { label: 'View Elite Plan', actionType: 'view_plan', payload: 'Elite Plan' },
            { label: 'Join Elite Plan', actionType: 'join_plan', payload: 'Elite Athletic All-Access' },
          ],
        };
      }

      return {
        text: `Tell me about your main focus:
• Are you looking for **guided group & coach support**? (Choose Premium)
• Are you an **independent lifter**? (Choose Basic)
• Do you want **1-on-1 dedicated coaching & recovery**? (Choose Elite)
• Or do you need a **Specialized Track** (Prenatal, Calisthenics, 50+ Longevity, or Competition)?`,
        actions: [
          { label: 'Basic Plan', actionType: 'view_plan', payload: 'Basic Plan' },
          { label: 'Premium Plan', actionType: 'view_plan', payload: 'Premium Plan' },
          { label: 'Elite Plan', actionType: 'view_plan', payload: 'Elite Plan' },
        ],
      };
    }

    // 3. Specialized Coaching Programs
    if (q.includes('specialized') || q.includes('prenatal') || q.includes('calisthenics') || q.includes('aging') || q.includes('competition') || q.includes('50+')) {
      return {
        text: `FitClub offers 4 certified Specialist 1-on-1 Coaching tracks:

1. **Prenatal & Postnatal Coaching**: Safe trimester progressions, diastasis recti care, and pelvic floor strengthening with certified specialists.
2. **Calisthenics & Bodyweight Mastery**: Ring muscle-ups, handstands, front levers, and progressive bodyweight mechanics.
3. **Active Aging & Longevity (50+)**: Low-impact bone density, joint mobility, fall prevention, and functional strength.
4. **Competition & Athlete Peaking**: Periodized strength peaking, meet handling, and Olympic/powerlifting video biomechanics.`,
        actions: [
          { label: 'Compare Specialized Plans', actionType: 'compare_plans' },
          { label: 'Book Specialist Consultation', actionType: 'contact_trial' },
        ],
      };
    }

    // 4. Free Trial / Tour / Visit
    if (q.includes('trial') || q.includes('free') || q.includes('visit') || q.includes('tour') || q.includes('guest')) {
      return {
        text: `Yes! Every newcomer receives a **Complimentary 1-on-1 Trial Visit**.

During your visit, one of our coaches (like Coach Marcus Vance) will give you a movement screen, show you the facility, and guide you through an introductory workout tailored to your level.`,
        actions: [
          { label: 'Book Free Trial Visit', actionType: 'contact_trial' },
        ],
      };
    }

    // 5. Pricing / Cost / Rates
    if (q.includes('pricing') || q.includes('price') || q.includes('cost') || q.includes('rate') || q.includes('how much') || q.includes('fee')) {
      return {
        text: `FitClub utilizes transparent, tiered intake rates:

• Standard memberships are available in flexible monthly, semester, and annual options.
• There are **zero undisclosed lock-in fees** or cancellation penalties.
• When you select a plan, our desk provides an exact itemized confirmation tailored to your schedule.`,
        actions: [
          { label: 'Explore Plans & Features', actionType: 'compare_plans' },
          { label: 'Inquire About Active Specials', actionType: 'contact_trial' },
        ],
      };
    }

    // 6. Facilities, Locations, Hours
    if (q.includes('location') || q.includes('hour') || q.includes('branch') || q.includes('open') || q.includes('where')) {
      return {
        text: `FitClub operates 3 premier athletic facilities:
• **Downtown Metro Flagship**: Full strength bays & Olympic platforms.
• **West End Recovery Club**: Hydro recovery, cold plunge, and sauna pod suite.
• **Olympic District Hub**: Cardio deck, track, and specialized athletic wings.

🕒 **Hours**: Monday – Friday: 5:00 AM – 11:00 PM | Saturday – Sunday: 6:00 AM – 9:00 PM. (24/7 keycard entry for Elite tier).`,
        actions: [
          { label: 'View Facilities', actionType: 'contact_trial' },
        ],
      };
    }

    // 7. Trainers & Coaches
    if (q.includes('coach') || q.includes('trainer') || q.includes('marcus') || q.includes('elena') || q.includes('staff')) {
      return {
        text: `All FitClub trainers hold accredited CSCS / NASM certifications and specialty credentials.

• **Coach Marcus Vance**: Head Strength & Biomechanics Specialist.
• **Elena Rostova**: Director of Athletic Development & Movement Conditioning.

Every member receives a dedicated coaching assessment upon joining!`,
        actions: [
          { label: 'Meet Our Coaches', actionType: 'contact_trial' },
        ],
      };
    }

    // Fallback friendly reply
    return {
      text: `That's a great question! FitClub offers flexible memberships (Basic, Premium, Elite) and certified coaching. Would you like to compare our plans side-by-side or speak directly with our coaching team?`,
      actions: [
        { label: 'Compare All Plans', actionType: 'compare_plans' },
        { label: 'Book Free 1-on-1 Trial', actionType: 'contact_trial' },
      ],
    };
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    const userMessage: ChatMessage = {
      id: 'user-' + Date.now(),
      sender: 'user',
      text,
      timestamp: 'Just now',
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await apiClient.post<{ text: string; actions?: ChatMessage['actions'] }>(
        '/api/public/chat',
        { query: text },
        { skipAuth: true }
      );
      const botMessage: ChatMessage = {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: response.text,
        timestamp: 'Just now',
        actions: response.actions,
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch {
      const response = generateBotResponse(text);
      const botMessage: ChatMessage = {
        id: 'bot-' + Date.now(),
        sender: 'bot',
        text: response.text,
        timestamp: 'Just now',
        actions: response.actions,
      };
      setMessages((prev) => [...prev, botMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleActionClick = (action: NonNullable<ChatMessage['actions']>[number]) => {
    if (action.actionType === 'view_plan' && action.payload) {
      onViewPlanByName?.(action.payload);
      setIsOpen(false);
    } else if (action.actionType === 'compare_plans') {
      onComparePlans?.();
      setIsOpen(false);
    } else if (action.actionType === 'join_plan') {
      onJoinFitClub?.(action.payload);
      setIsOpen(false);
    } else if (action.actionType === 'contact_trial') {
      onOpenContact?.();
      setIsOpen(false);
    } else if (action.actionType === 'ask_query' && action.payload) {
      handleSend(action.payload);
    }
  };

  return (
    <div className="fixed bottom-6 left-6 z-50 pointer-events-auto select-none" aria-label="FitClub Plan Chatbot">
      {/* =====================================================================
          EXPANDED CHAT WINDOW (Docked on the Bottom Left)
         ===================================================================== */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed bottom-24 left-4 sm:left-6 w-[calc(100vw-2rem)] sm:w-[380px] md:w-[410px] h-[520px] max-h-[80vh] rounded-3xl bg-[#121217] border border-white/15 shadow-2xl shadow-black/90 flex flex-col overflow-hidden z-50 backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chatbot-header-title"
          >
            {/* Top Accent Gradient Line */}
            <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-[#f97316] to-[#ea580c]" />

            {/* Chatbot Header */}
            <header className="p-4 bg-zinc-900/90 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#f97316] to-amber-600 flex items-center justify-center text-black font-black text-sm shadow-md shadow-[#f97316]/30">
                    <Bot className="w-5 h-5 text-black" />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#121217]" />
                </div>
                <div>
                  <h3 id="chatbot-header-title" className="text-sm font-extrabold uppercase tracking-wide text-white flex items-center gap-1.5">
                    FitClub Plan Advisor
                  </h3>
                  <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Online • Instant Guidance
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleReset}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  title="Reset conversation"
                  aria-label="Reset conversation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  title="Close chat"
                  aria-label="Close chat"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Chat Messages Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin scrollbar-thumb-zinc-700">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#f97316] text-black font-semibold rounded-tr-none px-4 py-2.5 max-w-[85%] shadow-md'
                        : 'bg-zinc-900 border border-white/10 text-zinc-200 rounded-tl-none px-4 py-3 max-w-[90%] shadow-md whitespace-pre-line'
                    }`}
                  >
                    {renderFormattedText(msg.text)}
                  </div>

                  {/* Bot Interactive Action Buttons */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {msg.actions.map((act, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => handleActionClick(act)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full bg-[#f97316]/15 hover:bg-[#f97316] text-[#f97316] hover:text-black border border-[#f97316]/30 transition-all duration-150 cursor-pointer shadow-sm active:scale-95"
                        >
                          <span>{act.label}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  <span className="text-[9px] text-zinc-500 mt-1 px-1">
                    {msg.sender === 'bot' ? 'FitClub Bot' : 'You'} • {msg.timestamp}
                  </span>
                </div>
              ))}

              {/* Bot Typing Indicator */}
              {isTyping && (
                <div className="flex items-center gap-2 text-zinc-400 text-xs py-1">
                  <div className="w-6 h-6 rounded-lg bg-zinc-800 flex items-center justify-center text-zinc-400">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex items-center gap-1 px-3 py-2 rounded-2xl bg-zinc-900 border border-white/10">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Suggestion Chips */}
            <div className="px-4 py-2 border-t border-white/5 bg-zinc-950/60 overflow-x-auto flex gap-2 no-scrollbar">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSend(p.query)}
                  className="whitespace-nowrap text-[10px] font-bold text-zinc-300 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-full border border-white/10 transition-colors cursor-pointer shrink-0"
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Chat Input Field */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="p-3 bg-zinc-900 border-t border-white/10 flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Ask about plans, coaching, trials..."
                className="flex-1 bg-zinc-950/80 border border-white/10 focus:border-[#f97316] focus:ring-1 focus:ring-[#f97316] text-white text-xs rounded-xl px-3.5 py-2.5 outline-none transition-colors placeholder:text-zinc-500"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isTyping}
                className="p-2.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] disabled:opacity-40 text-black font-black transition-all cursor-pointer shadow-md shadow-[#f97316]/20 active:scale-95"
                title="Send message"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          FLOATING PROMPT BUBBLE (Shown above the button on the left)
         ===================================================================== */}
      <AnimatePresence>
        {showBubble && !isOpen && (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 5, scale: 0.9 }}
            className="mb-3 p-3 max-w-[260px] rounded-2xl bg-[#14141a] border border-[#f97316]/40 text-white text-xs shadow-xl shadow-black/80 relative flex items-start gap-2.5"
          >
            <div className="w-7 h-7 rounded-lg bg-[#f97316]/20 text-[#f97316] flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="flex-1">
              <span className="font-extrabold text-[11px] uppercase tracking-wider text-[#f97316] block">
                FitClub Plan Guide
              </span>
              <p className="text-zinc-300 text-[11px] leading-snug mt-0.5">
                Need help choosing the right plan? Click to chat with our AI Advisor!
              </p>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowBubble(false);
              }}
              className="text-zinc-500 hover:text-white p-0.5 cursor-pointer"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>

            {/* Bubble arrow pointing down towards the circular button */}
            <div className="absolute -bottom-1.5 left-6 w-3 h-3 bg-[#14141a] border-b border-r border-[#f97316]/40 rotate-45" />
          </motion.div>
        )}
      </AnimatePresence>

      {/* =====================================================================
          FLOATING CIRCULAR CHATBOT BUTTON (At bottom-left corner of the website)
         ===================================================================== */}
      <motion.button
        type="button"
        onClick={isOpen ? handleClose : handleOpen}
        whileHover={prefersReducedMotion ? {} : { scale: 1.06 }}
        whileTap={prefersReducedMotion ? {} : { scale: 0.94 }}
        className="relative group p-3.5 rounded-full bg-gradient-to-tr from-[#ea580c] via-[#f97316] to-amber-500 text-black shadow-xl shadow-[#f97316]/30 hover:shadow-2xl hover:shadow-[#f97316]/50 flex items-center gap-2 cursor-pointer border border-amber-300/40"
        aria-label={isOpen ? 'Close FitClub Advisor' : 'Open FitClub Advisor'}
        title="Chat with FitClub Plan Advisor"
      >
        {isOpen ? (
          <X className="w-6 h-6 stroke-[2.5]" />
        ) : (
          <>
            <MessageSquare className="w-6 h-6 fill-black stroke-black" />
            <span className="hidden sm:inline font-black uppercase text-xs tracking-wider pr-1 text-black">
              Ask Plan AI
            </span>
          </>
        )}

        {/* Pulsing Emerald Online Indicator */}
        <span className="absolute -top-0.5 -right-0.5 flex h-3.5 w-3.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-[#09090b]" />
        </span>
      </motion.button>
    </div>
  );
};
