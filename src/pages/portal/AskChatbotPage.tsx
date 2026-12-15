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
} from 'lucide-react';
import type { User as AuthUser } from '../../types/auth';
import type { PortalTab } from '../../components/portal/PortalShell';
import {
  chatbotService,
  type ChatActionLink,
  type ChatMessage,
  type ChatThread,
} from '../../services/chatbotService';

interface AskChatbotPageProps {
  currentUser: AuthUser;
  onNavigateTab: (tab: PortalTab) => void;
  onOpenWorkout: (workoutId: string) => void;
}

const SUGGESTION_CARDS = [
  {
    title: "What's my workout today?",
    subtitle: 'Check prescribed exercises & progress',
    query: "What is my workout today and how much progress have I made?",
  },
  {
    title: 'My next booked session',
    subtitle: 'View upcoming coaching or class time',
    query: 'When is my next upcoming booked session?',
  },
  {
    title: 'Membership & renewal',
    subtitle: 'Active tier, rate & billing cycle',
    query: 'What is my current membership plan, rate, and renewal date?',
  },
  {
    title: 'Set logging & rest timer',
    subtitle: 'How to track weights during a session',
    query: 'How do I log sets and use the rest timer during a workout?',
  },
];

const renderFormattedContent = (text: string) => {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const parts = line.split(/(\*\*.*?\*\*)/g);
    const renderedParts = parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });

    return (
      <p key={lineIdx} className={line.trim() === '' ? 'h-2' : 'leading-relaxed'}>
        {renderedParts}
      </p>
    );
  });
};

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
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeThread = threads.find((t) => t.id === activeThreadId) || threads[0];

  useEffect(() => {
    let mounted = true;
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
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, isGenerating]);

  // Auto-resize textarea like ChatGPT
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [inputText]);

  const handleNewChat = async () => {
    if (isGenerating) return;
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
    textareaRef.current?.focus();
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
    setIsGenerating(true);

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
        }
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
    } finally {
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

    setIsGenerating(true);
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
        }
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
    } finally {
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

  return (
    <div className="flex flex-1 min-h-0 h-full w-full bg-[#09090b] overflow-hidden">
      {/* ChatGPT-style Left History Sidebar */}
      {isSidebarOpen && (
        <aside
          aria-label="Chat History"
          className="hidden sm:flex flex-col w-64 bg-[#0c0c10] border-r border-white/10 shrink-0 h-full"
        >
          <div className="p-3 flex items-center justify-between gap-2 border-b border-white/5">
            <button
              type="button"
              onClick={handleNewChat}
              className="flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#f97316]" />
              <span>New chat</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              title="Close sidebar"
              aria-label="Close chat history sidebar"
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            <span className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">
              Recent Chats
            </span>
            {threads.map((thread) => {
              const isSelected = thread.id === activeThread?.id;
              return (
                <div
                  key={thread.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveThreadId(thread.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveThreadId(thread.id);
                  }}
                  className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white/10 text-white font-semibold'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                    <span className="truncate">{thread.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteThread(e, thread.id)}
                    aria-label={`Delete ${thread.title}`}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-white/5 text-[11px] text-zinc-500 flex items-center justify-between">
            <span className="truncate">{currentUser.memberNumber}</span>
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              Synced
            </span>
          </div>
        </aside>
      )}

      {/* Main ChatGPT Canvas */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0 h-full bg-[#09090b]">
        {/* Minimal ChatGPT-style Top Header */}
        <div className="h-12 px-4 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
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

            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-white/5 transition-colors">
              <span className="text-sm font-bold text-white tracking-tight">FitClub AI</span>
              <span className="text-[11px] font-semibold text-zinc-400 inline-flex items-center gap-1">
                Member Assistant
                <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#f97316]" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Scrollable Message Area */}
        <div className="flex-1 overflow-y-auto px-4">
          {!hasMessages ? (
            /* ChatGPT-style Centered Welcome Screen */
            <div className="h-full max-w-2xl mx-auto flex flex-col items-center justify-center py-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#f97316] to-amber-500 text-black flex items-center justify-center shadow-lg shadow-[#f97316]/20 mb-4">
                <Sparkles className="w-6 h-6" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mb-2">
                How can I help you today, {currentUser.name.split(' ')[0]}?
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400 max-w-md mb-8">
                Ask about today&apos;s workout, your training split, class schedules, or membership details.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full text-left">
                {SUGGESTION_CARDS.map((card) => (
                  <button
                    key={card.title}
                    type="button"
                    onClick={() => handleSendMessage(card.query)}
                    className="p-3.5 rounded-2xl bg-[#121217] hover:bg-[#18181f] border border-white/10 hover:border-white/20 transition-all cursor-pointer group"
                  >
                    <span className="block text-xs sm:text-sm font-semibold text-white group-hover:text-[#f97316] transition-colors">
                      {card.title}
                    </span>
                    <span className="block text-[11px] text-zinc-400 mt-0.5">
                      {card.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* ChatGPT-style Centered Message Stream */
            <div className="max-w-3xl mx-auto py-6 space-y-6">
              {activeThread.messages.map((msg, idx) => {
                const isLastAssistant =
                  msg.role === 'assistant' && idx === activeThread.messages.length - 1;

                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] sm:max-w-[72%] rounded-3xl px-5 py-3 bg-[#212129] text-zinc-100 text-sm leading-relaxed border border-white/5">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-3.5 group">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f97316] to-amber-500 text-black flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                      <Bot className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="text-sm text-zinc-200 space-y-1.5">
                        {renderFormattedContent(msg.content)}
                      </div>

                      {msg.actions && msg.actions.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {msg.actions.map((action, aIdx) => (
                            <button
                              key={aIdx}
                              type="button"
                              onClick={() => handleActionClick(action)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-900 hover:bg-[#f97316] text-zinc-200 hover:text-black border border-white/10 hover:border-[#f97316] text-xs font-semibold transition-all cursor-pointer"
                            >
                              <span>{action.label}</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Subtle ChatGPT-style Message Controls */}
                      <div className="flex items-center gap-1 pt-0.5 text-zinc-500">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.content)}
                          title="Copy response"
                          aria-label="Copy response"
                          className="p-1.5 rounded-lg hover:bg-white/5 hover:text-zinc-200 transition-colors cursor-pointer"
                        >
                          {copiedMessageId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        {isLastAssistant && (
                          <button
                            type="button"
                            onClick={handleRegenerateLast}
                            title="Regenerate response"
                            aria-label="Regenerate response"
                            className="p-1.5 rounded-lg hover:bg-white/5 hover:text-zinc-200 transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isGenerating && (
                <div className="flex items-start gap-3.5">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#f97316] to-amber-500 text-black flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="py-2 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Pinned Bottom ChatGPT-style Composer */}
        <div className="shrink-0 px-4 pt-2 pb-3 bg-[#09090b]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="max-w-3xl mx-auto"
          >
            <div className="flex items-end gap-2 bg-[#16161d] border border-white/10 focus-within:border-white/25 rounded-3xl px-4 py-2.5 shadow-xl transition-colors">
              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message FitClub AI..."
                aria-label="Message FitClub AI"
                className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none resize-none max-h-40 py-1.5 leading-relaxed"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isGenerating}
                aria-label="Send message"
                className="w-8 h-8 rounded-full bg-white disabled:bg-zinc-700 text-black disabled:text-zinc-500 hover:bg-[#f97316] transition-colors flex items-center justify-center shrink-0 cursor-pointer disabled:cursor-not-allowed mb-0.5"
              >
                <ArrowUp className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 text-center mt-2">
              FitClub AI can make mistakes. Verify training loads with {currentUser.assignedTrainerName || 'your coach'}.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
