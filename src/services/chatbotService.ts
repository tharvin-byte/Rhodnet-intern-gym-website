import type { User as AuthUser } from '../types/auth';
import type { PortalTab } from '../components/portal/PortalShell';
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

/**
 * Backend-ready Client Chatbot Service.
 * Currently resolves responses locally using live portalDataService state.
 * To integrate a real backend later, replace `generateAssistantReply` with a fetch/SSE call.
 */
class ChatbotService {
  getThreads(userId: string): ChatThread[] {
    try {
      const raw = localStorage.getItem(getThreadsKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw) as ChatThread[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  }

  saveThreads(userId: string, threads: ChatThread[]): void {
    try {
      localStorage.setItem(getThreadsKey(userId), JSON.stringify(threads));
    } catch {
      // ignore storage errors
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

  /**
   * Generates a context-aware assistant reply.
   * Replace this method body with `fetch('/api/chat', ...)` when connecting your backend.
   */
  async generateAssistantReply(
    query: string,
    currentUser: AuthUser
  ): Promise<{ content: string; actions?: ChatActionLink[] }> {
    // Simulate natural network latency before backend integration
    await new Promise((resolve) => setTimeout(resolve, 420));

    const q = query.toLowerCase();
    const todayWorkout = portalDataService.getTodayWorkout();
    const assignedPlan = portalDataService.getAssignedPlanForClient(currentUser.id);
    const bookings = portalDataService.getBookings();
    const nextBooking = bookings.find((b) => b.status === 'Confirmed');
    const availableClasses = portalDataService.getAvailableClasses();
    const membership = portalDataService.getMembership();
    const pendingCheckup = portalDataService.getPendingWeeklyCheckupForClient(currentUser.id);

    // 1. Today's workout & execution
    if (q.includes('today') || q.includes('workout') || q.includes('exercise')) {
      if (q.includes('log') || q.includes('timer') || q.includes('rest')) {
        return {
          content: `Inside **Workout Execution**, tap any exercise card to view its **prescribed sets, weight, and trainer cues**.\n\n• Enter your actual **Weight** and **Reps** for each set.\n• Tap the check circle to mark a set complete — this automatically starts the **Recovery Rest Timer** (with Pause, Reset, and +30s controls).\n• Click **Finish Session** when done to save your metrics to **My Fitness**.`,
          actions: [
            ...(todayWorkout
              ? [{ label: "Launch Today's Workout", actionType: 'open_workout' as const, payload: todayWorkout.id }]
              : []),
            { label: 'Open My Fitness', actionType: 'navigate_tab', tab: 'fitness' },
          ],
        };
      }

      if (!todayWorkout) {
        return {
          content: `You don't have an active workout scheduled for today — it may be a scheduled recovery day. Check **My Fitness** to inspect your full training split.`,
          actions: [{ label: 'Open My Fitness', actionType: 'navigate_tab', tab: 'fitness' }],
        };
      }

      return {
        content: `Your workout for today is **${todayWorkout.title}** (${todayWorkout.category} · ${todayWorkout.estimatedDuration}).\n\n• **Status:** ${todayWorkout.status} (${todayWorkout.progressPercent}% complete)\n• **Exercises:** ${todayWorkout.exercises.length} prescribed movements\n• **Coach:** ${todayWorkout.trainerName || currentUser.assignedTrainerName || 'Coach Marcus Vance'}`,
        actions: [
          {
            label:
              todayWorkout.status === 'In Progress'
                ? 'Resume Active Workout'
                : todayWorkout.status === 'Completed'
                ? 'Review Completed Workout'
                : "Start Today's Workout",
            actionType: 'open_workout',
            payload: todayWorkout.id,
          },
          { label: 'View Split in My Fitness', actionType: 'navigate_tab', tab: 'fitness' },
        ],
      };
    }

    // 2. Active training split / mesocycle
    if (q.includes('split') || q.includes('mesocycle') || q.includes('program') || q.includes('progress')) {
      if (assignedPlan) {
        return {
          content: `You are on **${assignedPlan.name}** (**${assignedPlan.weeklySplitName}**), assigned by **${assignedPlan.trainerName}**.\n\n• **Timeline:** Week ${assignedPlan.currentWeek} of ${assignedPlan.durationWeeks}\n• **Goal:** ${assignedPlan.fitnessGoal || assignedPlan.coachingObjective || 'Strength & Hypertrophy'}\n• **Weekly Structure:** ${assignedPlan.days.filter((d) => !d.isRestDay).length} training days · ${assignedPlan.days.filter((d) => d.isRestDay).length} rest days`,
          actions: [
            { label: 'Open My Fitness', actionType: 'navigate_tab', tab: 'fitness' },
            ...(todayWorkout
              ? [{ label: "Launch Today's Workout", actionType: 'open_workout' as const, payload: todayWorkout.id }]
              : []),
          ],
        };
      }

      return {
        content: `Your coach hasn't published a custom mesocycle split to your account yet. You can request a **Health & Movement Assessment** in **Member Services** to get a tailored program.`,
        actions: [
          { label: 'Open My Fitness', actionType: 'navigate_tab', tab: 'fitness' },
          { label: 'Open Member Services', actionType: 'navigate_tab', tab: 'services' },
        ],
      };
    }

    // 3. Schedule, bookings & classes
    if (q.includes('book') || q.includes('schedule') || q.includes('class') || q.includes('session') || q.includes('next')) {
      const openClasses = availableClasses.filter((c) => !c.isBooked && c.spotsRemaining > 0);
      if (q.includes('class') || q.includes('available')) {
        const list = openClasses
          .slice(0, 3)
          .map((c) => `• **${c.title}** — ${c.date} at ${c.startTime} (${c.spotsRemaining} spots left)`)
          .join('\n');
        return {
          content:
            openClasses.length > 0
              ? `Here are open group classes you can reserve right now:\n\n${list}`
              : `All featured group classes are currently booked or full. Check **Schedule & Activity** for the latest openings.`,
          actions: [{ label: 'Explore Classes & Book', actionType: 'navigate_tab', tab: 'schedule' }],
        };
      }

      return {
        content: nextBooking
          ? `Your next confirmed session is **${nextBooking.sessionTitle}** (${nextBooking.type}) on **${nextBooking.date}** from **${nextBooking.startTime} – ${nextBooking.endTime}** with **${nextBooking.trainerName}** at **${nextBooking.location}**.`
          : `You don't have any upcoming confirmed sessions right now. Head to **Schedule & Activity** to reserve a class or coaching slot.`,
        actions: [{ label: 'Open Schedule & Activity', actionType: 'navigate_tab', tab: 'schedule' }],
      };
    }

    // 4. Membership & billing
    if (
      q.includes('membership') ||
      q.includes('plan') ||
      q.includes('renew') ||
      q.includes('billing') ||
      q.includes('receipt') ||
      q.includes('invoice') ||
      q.includes('pause') ||
      q.includes('cancel') ||
      q.includes('upgrade')
    ) {
      return {
        content: `Your active membership is **${membership.planName}** (**${membership.planTier} Tier** · **${membership.status}**).\n\n• **Rate:** ${membership.monthlyRate} (${membership.billingCycle})\n• **Next Renewal:** ${membership.renewalDate}\n\nIn **Membership**, you can view your Digital QR Pass, switch plans or billing cycles, request a pause (up to ${membership.pausePolicy.maxDaysPerYear} days/year), or print invoice receipts.`,
        actions: [{ label: 'Open Membership & Billing', actionType: 'navigate_tab', tab: 'membership' }],
      };
    }

    // 5. Weekly Health Checkup & Member Services
    if (q.includes('checkup') || q.includes('health') || q.includes('assessment') || q.includes('par-q')) {
      return {
        content: pendingCheckup
          ? `You have a **Weekly Health Checkup** request waiting from **${currentUser.assignedTrainerName || 'your coach'}**. You can submit your weight, energy, sleep, soreness, and adherence from your **Home** dashboard, or book a full 4-section **Health & Movement Assessment** in **Member Services**.`
          : `You're all caught up on your Weekly Health Checkup! Whenever you want to schedule a formal **Health & Movement Assessment**, head to **Member Services**.`,
        actions: [
          { label: 'Go to Home Dashboard', actionType: 'navigate_tab', tab: 'home' },
          { label: 'Open Member Services', actionType: 'navigate_tab', tab: 'services' },
        ],
      };
    }

    if (q.includes('coach') || q.includes('trainer') || q.includes('issue') || q.includes('equipment') || q.includes('broken') || q.includes('support')) {
      return {
        content: `You can handle all concierge and facility requests inside **Member Services**:\n\n• **Change Coach**: Request a new primary trainer.\n• **Report Facility Issue**: Log broken equipment or cleanliness issues (supports QR tags like *Bench 04*).\n• **Member Support**: Message front-desk operations and track ticket status.`,
        actions: [{ label: 'Open Member Services', actionType: 'navigate_tab', tab: 'services' }],
      };
    }

    // 6. General fallback
    return {
      content: `I'm synced with your FitClub member account (**${currentUser.memberNumber}**). You can ask me about:\n\n• **Today's workout**, exercise cues, or your **training split**\n• **Upcoming bookings** and **available group classes**\n• **Membership tier, renewals, pause policy, or invoices**\n• **Weekly Health Checkups**, **coach changes**, or **equipment reports**`,
      actions: [
        ...(todayWorkout
          ? [{ label: "View Today's Workout", actionType: 'open_workout' as const, payload: todayWorkout.id }]
          : [{ label: 'Open My Fitness', actionType: 'navigate_tab' as const, tab: 'fitness' as const }]),
        { label: 'Open Schedule', actionType: 'navigate_tab', tab: 'schedule' },
        { label: 'Member Services', actionType: 'navigate_tab', tab: 'services' },
      ],
    };
  }
}

export const chatbotService = new ChatbotService();
