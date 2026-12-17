import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  ArrowUp,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare,
  Trash2,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ChevronDown,
  Square,
  Dumbbell,
  Calendar,
  CreditCard,
  Activity,
  X,
  Menu,
} from 'lucide-react';
import type { User as AuthUser } from '../../types/auth';
import type { PortalTab } from '../../components/portal/PortalShell';
import {
  chatbotService,
  type ChatActionLink,
  type ChatMessage,
  type ChatThread,
} from '../../services/chatbotService';
import { ChatMarkdown } from '../../utils/chatMarkdown';

interface AskChatbotPageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenWorkout: (workoutId: string) => void;
}

const SUGGESTION_CARDS = [
  {
    icon: Dumbbell,
    category: 'Training',
    title: "What's my workout today?",
    subtitle: 'Prescribed movements, reps & progress',
    query: 'What is my workout today and how much progress have I made?',
  },
  {
    icon: Calendar,
    category: 'Schedule',
    title: 'My next booked session',
    subtitle: 'Upcoming coaching slot or group class',
    query: 'When is my next upcoming booked session?',
  },
  {
    icon: CreditCard,
    category: 'Membership',
    title: 'Plan rate & renewal date',
    subtitle: 'Active tier, cycle & billing details',
    query: 'What is my current membership plan, rate, and renewal date?',
  },
  {
    icon: Activity,
    category: 'Execution',
    title: 'Set logging & rest timer',
    subtitle: 'Track weights & recovery timers live',
    query: 'How do I log sets and use the rest timer during a workout?',
  },
];

export const AskChatbotPage: React.FC<AskChatbotPageProps> = ({
  currentUser,
  onNavigateTab,
  onOpenWorkout,
}) => {
  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = chatbotService.getThreads(currentUser.id);
    if (saved.length > 0) return saved;
    return [chatbotService.createEmptyThread()];
  });

  const [activeThreadId, setActiveThreadId] = useState<string>(() => {
    const saved = chatbotService.getThreads(currentUser.id);
    return saved.length > 0 ? saved[0].id : threads[0].id;
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [engineStatus, setEngineStatus] = useState<{ geminiConfigured: boolean; model: string }>({
    geminiConfigured: false,
    model: 'gemini-3.5-flash-lite',
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    let mounted = true;
    void chatbotService
      .fetchStatusFromApi()
      .then((status) => {
        if (mounted) setEngineStatus(status);
      })
      .catch(() => undefined);

    void chatbotService
      .fetchThreadsFromApi(currentUser.id)
      .then((apiThreads) => {
        if (!mounted || !Array.isArray(apiThreads) || apiThreads.length === 0) return;
        setThreads(apiThreads);
        setActiveThreadId(apiThreads[0].id);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [currentUser.id]);

  useEffect(() => {
    chatbotService.saveThreads(currentUser.id, threads);
  }, [threads, currentUser.id]);

  useEffect(() => {
    if (!showScrollBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeThread?.messages.length, isGenerating, showScrollBottom]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputText]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBottom(distanceFromBottom > 120);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setShowScrollBottom(false);
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
  };

  const handleNewChat = async () => {
    if (isGenerating) return;
    setIsMobileSidebarOpen(false);
    if (activeThread && activeThread.messages.length === 0) {
      textareaRef.current?.focus();
      return;
    }
    let fresh = chatbotService.createEmptyThread();
    try {
      fresh = await chatbotService.createThreadOnApi();
    } catch {
      // keep local thread if offline
    }
    setThreads((prev) => [fresh, ...prev]);
    setActiveThreadId(fresh.id);
    setInputText('');
    setShowScrollBottom(false);
    textareaRef.current?.focus();
  };

  const handleSelectThread = (threadId: string) => {
    if (isGenerating) return;
    setActiveThreadId(threadId);
    setIsMobileSidebarOpen(false);
    setShowScrollBottom(false);
  };

  const handleDeleteThread = (e: React.MouseEvent, threadId: string) => {
    e.stopPropagation();
    if (isGenerating) return;
    void chatbotService.deleteThreadOnApi(threadId);
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId);
      if (remaining.length === 0) {
        const fresh = chatbotService.createEmptyThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === threadId) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSendMessage = async (overrideText?: string) => {
    const content = (overrideText ?? inputText).trim();
    if (!content || isGenerating || !activeThread) return;

    const targetThreadId = activeThread.id;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const streamMsgId = `msg-a-stream-${Date.now()}`;

    const userMsg: ChatMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content,
      timestamp: nowTime,
    };

    const streamingPlaceholder: ChatMessage = {
      id: streamMsgId,
      role: 'assistant',
      content: '',
      timestamp: nowTime,
    };

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetThreadId) return t;
        const isFirst = t.messages.length === 0;
        const autoTitle = isFirst
          ? content.length > 34
            ? `${content.slice(0, 34)}...`
            : content
          : t.title;
        return {
          ...t,
          title: autoTitle,
          updatedAt: new Date().toISOString(),
          messages: [...t.messages, userMsg, streamingPlaceholder],
        };
      })
    );

    if (!overrideText) setInputText('');
    setShowScrollBottom(false);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const doneData = await chatbotService.streamMessage(
        targetThreadId,
        content,
        currentUser,
        (token) => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === streamMsgId ? { ...m, content: m.content + token } : m
                    ),
                  }
                : t
            )
          );
        },
        controller.signal
      );

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                title: doneData.threadTitle || t.title,
                updatedAt: new Date().toISOString(),
                messages: t.messages.map((m) =>
                  m.id === streamMsgId
                    ? {
                        ...m,
                        id: doneData.id,
                        content: doneData.content || m.content,
                        timestamp: doneData.timestamp,
                        actions: doneData.actions,
                      }
                    : m
                ),
              }
            : t
        )
      );
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        // Fallback already handled inside chatbotService
      }
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleRegenerateLast = async () => {
    if (!activeThread || isGenerating) return;
    const lastUserMsg = [...activeThread.messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) return;

    const targetThreadId = activeThread.id;
    const streamMsgId = `msg-a-stream-${Date.now()}`;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetThreadId) return t;
        const msgs = [...t.messages];
        if (msgs[msgs.length - 1]?.role === 'assistant') {
          msgs.pop();
        }
        msgs.push({ id: streamMsgId, role: 'assistant', content: '', timestamp: nowTime });
        return { ...t, messages: msgs };
      })
    );

    setShowScrollBottom(false);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const doneData = await chatbotService.streamRegenerate(
        targetThreadId,
        lastUserMsg.content,
        currentUser,
        (token) => {
          setThreads((prev) =>
            prev.map((t) =>
              t.id === targetThreadId
                ? {
                    ...t,
                    messages: t.messages.map((m) =>
                      m.id === streamMsgId ? { ...m, content: m.content + token } : m
                    ),
                  }
                : t
            )
          );
        },
        controller.signal
      );
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                updatedAt: new Date().toISOString(),
                messages: t.messages.map((m) =>
                  m.id === streamMsgId
                    ? {
                        ...m,
                        id: doneData.id,
                        content: doneData.content || m.content,
                        timestamp: doneData.timestamp,
                        actions: doneData.actions,
                      }
                    : m
                ),
              }
            : t
        )
      );
    } catch {
      // Handled gracefully on abort
    } finally {
      abortControllerRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessageId(id);
      setTimeout(() => setCopiedMessageId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleActionClick = (action: ChatActionLink) => {
    if (action.actionType === 'open_workout' && action.payload) {
      onOpenWorkout(action.payload);
    } else if (action.actionType === 'navigate_tab' && action.tab) {
      onNavigateTab(action.tab);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const hasMessages = (activeThread?.messages.length ?? 0) > 0;
  const firstName = currentUser.name.split(' ')[0];

  const renderSidebarContent = (isMobile = false) => (
    <>
      <div className="p-3 flex items-center justify-between gap-2 border-b border-white/[0.06]">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#f97316]" />
          <span>New chat</span>
        </button>
        <button
          type="button"
          onClick={() => (isMobile ? setIsMobileSidebarOpen(false) : setIsSidebarOpen(false))}
          title="Close sidebar"
          aria-label="Close chat history sidebar"
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
        >
          {isMobile ? <X className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
        <span className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500 block">
          Conversations
        </span>
        {threads.map((thread) => {
          const isSelected = thread.id === activeThread?.id;
          return (
            <div
              key={thread.id}
              role="button"
              tabIndex={0}
              onClick={() => handleSelectThread(thread.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleSelectThread(thread.id);
              }}
              className={`group flex items-center justify-between gap-2 px-2.5 py-2.5 rounded-xl text-xs transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white/[0.09] text-white font-semibold border border-white/10 shadow-sm'
                  : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <MessageSquare
                  className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#f97316]' : 'text-zinc-500'}`}
                />
                <span className="truncate">{thread.title}</span>
              </div>
              <button
                type="button"
                onClick={(e) => handleDeleteThread(e, thread.id)}
                aria-label={`Delete ${thread.title}`}
                className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 p-1 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer shrink-0"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="p-3 border-t border-white/[0.06] bg-black/20 text-[11px] text-zinc-400 flex items-center justify-between">
        <span className="font-mono text-zinc-400 truncate">{currentUser.memberNumber}</span>
        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          {engineStatus.geminiConfigured ? 'Gemini Ready' : 'Context Sync'}
        </span>
      </div>
    </>
  );

  return (
    <div className="relative flex flex-1 min-h-0 h-full w-full bg-[#09090b] overflow-hidden">
      {/* Desktop ChatGPT-style Left History Sidebar */}
      {isSidebarOpen && (
        <aside
          aria-label="Chat History"
          className="hidden sm:flex flex-col w-64 bg-[#0b0b0f] border-r border-white/[0.08] shrink-0 h-full"
        >
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Mobile Slide-Over History Drawer */}
      {isMobileSidebarOpen && (
        <div className="sm:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside
            aria-label="Mobile Chat History"
            className="relative z-10 flex flex-col w-72 max-w-[82vw] bg-[#0b0b0f] border-r border-white/10 h-full shadow-2xl"
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Chat Canvas */}
      <div className="relative flex-1 flex flex-col min-w-0 min-h-0 h-full bg-[#09090b]">
        {/* Top Assistant Bar */}
        <header className="h-14 px-4 sm:px-6 border-b border-white/[0.07] bg-[#09090b]/90 backdrop-blur-md flex items-center justify-between shrink-0 z-10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open chat history"
              className="sm:hidden p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                title="Open sidebar"
                aria-label="Open chat history sidebar"
                className="hidden sm:inline-flex p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <div className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl">
              <div className="w-6 h-6 rounded-lg bg-gradient-to-br from-[#f97316] to-amber-500 text-black flex items-center justify-center shadow-sm">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <span className="text-sm font-bold text-white tracking-tight">FitClub AI</span>
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                  engineStatus.geminiConfigured
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25'
                    : 'bg-white/[0.04] text-zinc-400 border-white/10'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    engineStatus.geminiConfigured ? 'bg-emerald-400' : 'bg-[#f97316]'
                  }`}
                />
                {engineStatus.geminiConfigured ? engineStatus.model : 'Member Context Engine'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            disabled={isGenerating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-40 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#f97316]" />
            <span>New Chat</span>
          </button>
        </header>

        {/* Scrollable Editorial Message Stream */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-4 sm:px-6 pb-8"
        >
          {!hasMessages ? (
            /* Executive Welcome View */
            <div className="min-h-full max-w-2xl mx-auto flex flex-col items-center justify-center py-8 text-center">
              <div className="relative mb-5">
                <div
                  className="absolute -inset-4 rounded-full bg-[#f97316]/20 blur-2xl pointer-events-none"
                  aria-hidden="true"
                />
                <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-[#f97316] to-amber-500 text-black flex items-center justify-center shadow-xl shadow-[#f97316]/25 ring-1 ring-white/20">
                  <Sparkles className="w-7 h-7" />
                </div>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
                How can I help today, {firstName}?
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md leading-relaxed mb-4">
                Synced with your training split, workout execution logs, class reservations, and membership account.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 mb-7">
                <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] text-zinc-300 font-medium">
                  ID: <span className="font-mono text-white">{currentUser.memberNumber}</span>
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/10 text-[11px] text-zinc-300 font-medium">
                  Coach: <span className="text-[#fb923c]">{currentUser.assignedTrainerName || 'Coach Marcus Vance'}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                {SUGGESTION_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onClick={() => handleSendMessage(card.query)}
                      className="p-4 rounded-2xl bg-[#111116] hover:bg-[#17171f] border border-white/[0.09] hover:border-[#f97316]/35 transition-all cursor-pointer group flex items-start gap-3"
                    >
                      <div className="w-8 h-8 rounded-xl bg-[#f97316]/12 border border-[#f97316]/25 text-[#f97316] flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#f97316] group-hover:text-black transition-colors">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                          {card.category}
                        </span>
                        <span className="block text-xs sm:text-sm font-semibold text-white group-hover:text-[#fb923c] transition-colors mt-0.5">
                          {card.title}
                        </span>
                        <span className="block text-[11px] text-zinc-400 mt-0.5 leading-snug">
                          {card.subtitle}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Clean Centered Conversation Feed */
            <div className="max-w-3xl mx-auto pt-6 pb-4 space-y-7">
              {activeThread.messages.map((msg, idx) => {
                const isLastAssistant =
                  msg.role === 'assistant' && idx === activeThread.messages.length - 1;
                const isActivelyStreaming = isGenerating && isLastAssistant;

                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex flex-col items-end group">
                      <div className="max-w-[85%] sm:max-w-[74%] rounded-2xl rounded-br-sm px-4 py-3 bg-[#1c1c24] text-zinc-100 text-[14px] sm:text-[15px] leading-relaxed border border-white/[0.08] shadow-sm whitespace-pre-wrap">
                        {msg.content}
                      </div>
                      <div className="flex items-center gap-2 mt-1.5 px-1 text-[10px] text-zinc-500">
                        <span>{msg.timestamp}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          aria-label="Copy prompt"
                          className="opacity-100 sm:opacity-0 sm:group-hover:opacity-100 hover:text-zinc-300 transition-opacity cursor-pointer"
                        >
                          {copiedMessageId === msg.id ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3.5 sm:gap-4 group">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#f97316] to-amber-500 text-black flex items-center justify-center shrink-0 mt-0.5 shadow-md shadow-[#f97316]/15 ring-1 ring-white/15">
                      <Bot className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-bold text-white tracking-tight">FitClub AI</span>
                        <span className="text-[10px] text-zinc-500 font-medium">{msg.timestamp}</span>
                      </div>

                      {isActivelyStreaming && !msg.content ? (
                        <div className="py-2 flex items-center gap-2 text-xs text-zinc-400">
                          <span className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-bounce" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-bounce [animation-delay:150ms]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#f97316] animate-bounce [animation-delay:300ms]" />
                          </span>
                          <span>Analyzing your FitClub context...</span>
                        </div>
                      ) : (
                        <ChatMarkdown content={msg.content} isStreaming={isActivelyStreaming} />
                      )}

                      {!isActivelyStreaming && msg.actions && msg.actions.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3.5">
                          {msg.actions.map((action, aIdx) => (
                            <button
                              key={aIdx}
                              type="button"
                              onClick={() => handleActionClick(action)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#13131a] hover:bg-[#f97316] text-zinc-200 hover:text-black border border-white/10 hover:border-[#f97316] text-xs font-semibold transition-all cursor-pointer shadow-sm"
                            >
                              <span>{action.label}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}

                      {!isActivelyStreaming && msg.content && (
                        <div className="flex items-center gap-1.5 mt-2.5 text-zinc-500">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            title="Copy response"
                            aria-label="Copy response"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/[0.06] hover:text-zinc-200 text-[11px] transition-colors cursor-pointer"
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400 font-medium">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          {isLastAssistant && (
                            <button
                              type="button"
                              onClick={handleRegenerateLast}
                              title="Regenerate response"
                              aria-label="Regenerate response"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-white/[0.06] hover:text-zinc-200 text-[11px] transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Regenerate</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Floating Scroll-to-Bottom Pill */}
        {showScrollBottom && hasMessages && (
          <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20">
            <button
              type="button"
              onClick={scrollToBottom}
              aria-label="Scroll to latest message"
              className="w-9 h-9 rounded-full bg-[#181820] hover:bg-[#22222c] border border-white/15 text-zinc-200 shadow-xl flex items-center justify-center transition-all cursor-pointer"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Pinned Bottom Composer Dock */}
        <div className="relative shrink-0 px-4 sm:px-6 pt-2 pb-4 bg-gradient-to-t from-[#09090b] via-[#09090b] to-transparent">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="max-w-3xl mx-auto"
          >
            <div className="flex items-end gap-2.5 bg-[#13131a] border border-white/[0.12] focus-within:border-[#f97316]/55 focus-within:ring-2 focus-within:ring-[#f97316]/15 rounded-2xl px-4 py-2.5 shadow-2xl shadow-black/60 transition-all">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask FitClub AI about workouts, schedule, coaching, or nutrition..."
                aria-label="Message FitClub AI"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none resize-none max-h-40 py-1.5 leading-relaxed"
              />

              {isGenerating ? (
                <button
                  type="button"
                  onClick={handleStopGenerating}
                  aria-label="Stop generating"
                  title="Stop generating"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors flex items-center justify-center shrink-0 cursor-pointer mb-0.5"
                >
                  <Square className="w-3.5 h-3.5 fill-white" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  aria-label="Send message"
                  title="Send message"
                  className="w-9 h-9 rounded-xl bg-[#f97316] disabled:bg-zinc-800 text-black disabled:text-zinc-500 hover:bg-[#fb923c] transition-all flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed mb-0.5 shadow-md shadow-[#f97316]/20 disabled:shadow-none"
                >
                  <ArrowUp className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-1 mt-2 text-[10px] sm:text-[11px] text-zinc-500">
              <span>
                Verify training loads &amp; health guidance with {currentUser.assignedTrainerName || 'your coach'}.
              </span>
              <span className="hidden sm:inline">Enter to send · Shift+Enter for new line</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
