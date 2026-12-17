import type { User as AuthUser } from '../types/auth';
import type { PortalTab } from '../components/portal/PortalShell';
import { apiClient } from './apiClient';
import { portalDataService } from './portalDataService';

export interface ChatActionLink {
  label: string;
  actionType: 'navigate_tab' | 'open_workout';
  tab?: PortalTab;
  payload?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  actions?: ChatActionLink[];
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const getThreadsKey = (userId: string) => `fitclub_chatgpt_threads_${userId}`;

function getAuthToken(): string | null {
  try {
    const raw =
      sessionStorage.getItem('fitclub_tab_session') ||
      localStorage.getItem('fitclub_client_session');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { token?: string };
    return parsed.token ?? null;
  } catch {
    return null;
  }
}

class ChatbotService {
  getThreads(userId: string): ChatThread[] {
    try {
      const raw = localStorage.getItem(getThreadsKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw) as ChatThread[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  }

  saveThreads(userId: string, threads: ChatThread[]): void {
    try {
      localStorage.setItem(getThreadsKey(userId), JSON.stringify(threads));
    } catch {
      // ignore
    }
  }

  createEmptyThread(): ChatThread {
    return {
      id: `thread-${Date.now()}`,
      title: 'New Chat',
      updatedAt: new Date().toISOString(),
      messages: [],
    };
  }

  async fetchStatusFromApi(): Promise<{ geminiConfigured: boolean; model: string }> {
    return apiClient.get<{ geminiConfigured: boolean; model: string }>('/api/client/chat/status');
  }

  async fetchThreadsFromApi(userId: string): Promise<ChatThread[]> {
    const res = await apiClient.get<{ threads: ChatThread[] }>('/api/client/chat/threads');
    if (Array.isArray(res.threads) && res.threads.length > 0) {
      this.saveThreads(userId, res.threads);
    }
    return res.threads;
  }

  async createThreadOnApi(): Promise<ChatThread> {
    const res = await apiClient.post<{ thread: ChatThread }>('/api/client/chat/threads');
    return res.thread;
  }

  async deleteThreadOnApi(threadId: string): Promise<void> {
    await apiClient.delete(`/api/client/chat/threads/${threadId}`).catch(() => undefined);
  }

  private async consumeSseStream(
    url: string,
    body: unknown | undefined,
    onToken: (token: string) => void,
    signal?: AbortSignal
  ): Promise<{ id: string; content: string; timestamp: string; actions?: ChatActionLink[]; threadTitle?: string }> {
    const token = getAuthToken();
    const res = await fetch(url, {
      method: 'POST',
      credentials: 'include',
      signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!res.ok || !res.body) {
      throw new Error(`Stream request failed (${res.status})`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalPayload: {
      id: string;
      content: string;
      timestamp: string;
      actions?: ChatActionLink[];
      threadTitle?: string;
    } = {
      id: `msg-a-${Date.now()}`,
      content: '',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split('\n\n');
      buffer = events.pop() || '';

      for (const evt of events) {
        const lines = evt.split('\n');
        let eventName = 'message';
        let dataStr = '';
        for (const line of lines) {
          if (line.startsWith('event:')) eventName = line.slice(6).trim();
          else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
        }
        if (!dataStr) continue;
        const parsed = JSON.parse(dataStr);
        if (eventName === 'token' && typeof parsed.token === 'string') {
          onToken(parsed.token);
        } else if (eventName === 'done') {
          finalPayload = parsed;
        }
      }
    }

    return finalPayload;
  }

  async streamMessage(
    threadId: string,
    content: string,
    currentUser: AuthUser,
    onToken: (token: string) => void,
    signal?: AbortSignal
  ): Promise<{ id: string; content: string; timestamp: string; actions?: ChatActionLink[]; threadTitle?: string }> {
    try {
      return await this.consumeSseStream(
        `/api/client/chat/threads/${threadId}/messages`,
        { content },
        onToken,
        signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      const fallback = await this.generateLocalFallback(content, currentUser);
      onToken(fallback.content);
      return {
        id: `msg-a-${Date.now()}`,
        content: fallback.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: fallback.actions,
      };
    }
  }

  async streamRegenerate(
    threadId: string,
    lastUserContent: string,
    currentUser: AuthUser,
    onToken: (token: string) => void,
    signal?: AbortSignal
  ): Promise<{ id: string; content: string; timestamp: string; actions?: ChatActionLink[] }> {
    try {
      return await this.consumeSseStream(
        `/api/client/chat/threads/${threadId}/regenerate`,
        undefined,
        onToken,
        signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      const fallback = await this.generateLocalFallback(lastUserContent, currentUser);
      onToken(fallback.content);
      return {
        id: `msg-a-${Date.now()}`,
        content: fallback.content,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actions: fallback.actions,
      };
    }
  }

  private async generateLocalFallback(
    query: string,
    currentUser: AuthUser
  ): Promise<{ content: string; actions?: ChatActionLink[] }> {
    const todayWorkout = portalDataService.getTodayWorkout();
    const membership = portalDataService.getMembership();
    const q = query.toLowerCase();

    if (q.includes('workout') || q.includes('today')) {
      return {
        content: todayWorkout
          ? `Your workout for today is **${todayWorkout.title}** (${todayWorkout.status}, ${todayWorkout.progressPercent}% complete).`
          : `Check **My Fitness** to view your training split.`,
        actions: todayWorkout
          ? [{ label: "View Today's Workout", actionType: 'open_workout', payload: todayWorkout.id }]
          : [{ label: 'Open My Fitness', actionType: 'navigate_tab', tab: 'fitness' }],
      };
    }

    return {
      content: `I'm synced with **${currentUser.name}** (${membership.planName}). Ask about your workout, schedule, or membership.`,
      actions: [{ label: 'Open Membership', actionType: 'navigate_tab', tab: 'membership' }],
    };
  }
}

export const chatbotService = new ChatbotService();
