import asyncio
import json
import logging
import os
import secrets
from datetime import datetime, timezone
from pathlib import Path
from dotenv import dotenv_values
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..auth_utils import require_role
from ..database import SessionLocal, get_db
from ..models import (
    Booking,
    Branch,
    ChatMessage,
    ChatThread,
    ClassSession,
    Membership,
    MembershipPlan,
    ServiceRequest,
    User,
    WorkoutExecution,
    WorkoutHistory,
    WorkoutPlan,
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["AI Chatbot"])

ENV_FILE_PATH = Path(__file__).resolve().parents[2] / ".env"
DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite"
PLACEHOLDER_KEYS = {"", "your_gemini_api_key_here", "your-api-key-here", "paste_your_key_here"}


def get_gemini_settings() -> tuple[str, str]:
    """Read GEMINI_API_KEY and GEMINI_MODEL freshly from server/.env (or process env)."""
    env_map = dotenv_values(ENV_FILE_PATH) if ENV_FILE_PATH.exists() else {}
    api_key = str(env_map.get("GEMINI_API_KEY") or os.getenv("GEMINI_API_KEY") or "").strip()
    if api_key.lower() in PLACEHOLDER_KEYS:
        api_key = ""
    model = str(
        env_map.get("GEMINI_MODEL") or os.getenv("GEMINI_MODEL") or DEFAULT_GEMINI_MODEL
    ).strip() or DEFAULT_GEMINI_MODEL
    return api_key, model


def serialize_message(m: ChatMessage) -> dict:
    return {
        "id": m.id,
        "role": m.role,
        "content": m.content,
        "timestamp": m.timestamp,
        "actions": json.loads(m.actions_json) if m.actions_json else [],
    }


def serialize_thread(t: ChatThread) -> dict:
    return {
        "id": t.id,
        "title": t.title,
        "updatedAt": t.updated_at.isoformat() if t.updated_at else datetime.now(timezone.utc).isoformat(),
        "messages": [serialize_message(m) for m in t.messages],
    }


def _load_client_snapshot(user: User, db: Session) -> dict:
    today_workout = (
        db.query(WorkoutExecution).filter(WorkoutExecution.user_id == user.id).first()
    )
    assigned_plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.client_user_id == user.id, WorkoutPlan.status == "Active")
        .order_by(WorkoutPlan.version.desc())
        .first()
    )
    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == user.id, Booking.status == "Confirmed")
        .all()
    )
    booked_class_ids = {b.class_id for b in bookings if b.class_id}
    classes = db.query(ClassSession).all()
    open_classes = [c for c in classes if c.id not in booked_class_ids and c.spots_remaining > 0]
    membership = db.query(Membership).filter(Membership.user_id == user.id).first()
    pending_checkup = (
        db.query(ServiceRequest)
        .filter(
            ServiceRequest.user_id == user.id,
            ServiceRequest.type == "Health Checkup",
            ServiceRequest.status.in_(["Scheduled", "Submitted"]),
        )
        .first()
    )
    recent_history = (
        db.query(WorkoutHistory)
        .filter(WorkoutHistory.user_id == user.id)
        .order_by(WorkoutHistory.created_at.desc())
        .limit(5)
        .all()
    )
    return {
        "today_workout": today_workout,
        "assigned_plan": assigned_plan,
        "bookings": bookings,
        "open_classes": open_classes,
        "membership": membership,
        "pending_checkup": pending_checkup,
        "recent_history": recent_history,
    }


def build_client_context_and_reply(
    query: str, user: User, db: Session, snapshot: dict | None = None
) -> tuple[str, list[dict]]:
    """Assembles live DB context for the authenticated member and generates a deterministic reply + action chips."""
    q = query.lower()
    snap = snapshot or _load_client_snapshot(user, db)
    today_workout = snap["today_workout"]
    assigned_plan = snap["assigned_plan"]
    bookings = snap["bookings"]
    next_booking = bookings[0] if bookings else None
    open_classes = snap["open_classes"]
    membership = snap["membership"]
    pending_checkup = snap["pending_checkup"]

    actions: list[dict] = []

    if q and any(k in q for k in ("today", "workout", "exercise")):
        if any(k in q for k in ("log", "timer", "rest")):
            actions = [
                *(
                    [{"label": "Launch Today's Workout", "actionType": "open_workout", "payload": today_workout.id}]
                    if today_workout
                    else []
                ),
                {"label": "Open My Fitness", "actionType": "navigate_tab", "tab": "fitness"},
            ]
            fallback_text = (
                "Inside **Workout Execution**, tap any exercise card to view its **prescribed sets, weight, and trainer cues**.\n\n"
                "• Enter your actual **Weight** and **Reps** for each set.\n"
                "• Tap the check circle to mark a set complete — this automatically starts the **Recovery Rest Timer** (Pause, Reset, +30s).\n"
                "• Click **Finish Session** when done to save your metrics to **My Fitness**."
            )
        elif not today_workout:
            actions = [{"label": "Open My Fitness", "actionType": "navigate_tab", "tab": "fitness"}]
            fallback_text = "You don't have an active workout scheduled for today — it may be a scheduled recovery day. Check **My Fitness** to inspect your full training split."
        else:
            exercises = json.loads(today_workout.exercises_json or "[]")
            label = (
                "Resume Active Workout"
                if today_workout.status == "In Progress"
                else "Review Completed Workout"
                if today_workout.status == "Completed"
                else "Start Today's Workout"
            )
            actions = [
                {"label": label, "actionType": "open_workout", "payload": today_workout.id},
                {"label": "View Split in My Fitness", "actionType": "navigate_tab", "tab": "fitness"},
            ]
            fallback_text = (
                f"Your workout for today is **{today_workout.title}** ({today_workout.category} · {today_workout.estimated_duration}).\n\n"
                f"• **Status:** {today_workout.status} ({today_workout.progress_percent}% complete)\n"
                f"• **Exercises:** {len(exercises)} prescribed movements\n"
                f"• **Coach:** {today_workout.trainer_name or user.assigned_trainer_name or 'Coach Marcus Vance'}"
            )
    elif any(k in q for k in ("split", "mesocycle", "program", "progress")):
        if assigned_plan:
            days = json.loads(assigned_plan.days_json or "[]")
            train_days = len([d for d in days if not d.get("isRestDay")])
            rest_days = len([d for d in days if d.get("isRestDay")])
            actions = [
                {"label": "Open My Fitness", "actionType": "navigate_tab", "tab": "fitness"},
                *(
                    [{"label": "Launch Today's Workout", "actionType": "open_workout", "payload": today_workout.id}]
                    if today_workout
                    else []
                ),
            ]
            fallback_text = (
                f"You are on **{assigned_plan.name}** (**{assigned_plan.weekly_split_name}**), assigned by **{assigned_plan.trainer_name}**.\n\n"
                f"• **Timeline:** Week {assigned_plan.current_week} of {assigned_plan.duration_weeks}\n"
                f"• **Goal:** {assigned_plan.fitness_goal or assigned_plan.coaching_objective or 'Strength & Hypertrophy'}\n"
                f"• **Weekly Structure:** {train_days} training days · {rest_days} rest days"
            )
        else:
            actions = [
                {"label": "Open My Fitness", "actionType": "navigate_tab", "tab": "fitness"},
                {"label": "Open Member Services", "actionType": "navigate_tab", "tab": "services"},
            ]
            fallback_text = "Your coach hasn't published a custom mesocycle split to your account yet. You can request a **Health & Movement Assessment** in **Member Services**."
    elif any(k in q for k in ("book", "schedule", "class", "session", "next")):
        actions = [{"label": "Open Schedule & Activity", "actionType": "navigate_tab", "tab": "schedule"}]
        if any(k in q for k in ("class", "available")):
            if open_classes:
                lines = "\n".join(
                    f"• **{c.title}** — {c.date} at {c.start_time} ({c.spots_remaining} spots left)"
                    for c in open_classes[:3]
                )
                fallback_text = f"Here are open group classes you can reserve right now:\n\n{lines}"
            else:
                fallback_text = "All featured group classes are currently booked or full. Check **Schedule & Activity** for updates."
        elif next_booking:
            fallback_text = (
                f"Your next confirmed session is **{next_booking.session_title}** ({next_booking.type}) on "
                f"**{next_booking.date}** from **{next_booking.start_time} – {next_booking.end_time}** with "
                f"**{next_booking.trainer_name}** at **{next_booking.location}**."
            )
        else:
            fallback_text = "You don't have any upcoming confirmed sessions right now. Head to **Schedule & Activity** to reserve a class or coaching slot."
    elif any(k in q for k in ("membership", "plan", "renew", "billing", "receipt", "invoice", "pause", "cancel", "upgrade")):
        actions = [{"label": "Open Membership & Billing", "actionType": "navigate_tab", "tab": "membership"}]
        if membership:
            fallback_text = (
                f"Your active membership is **{membership.plan_name}** (**{membership.plan_tier} Tier** · **{membership.status}**).\n\n"
                f"• **Rate:** {membership.monthly_rate} ({membership.billing_cycle})\n"
                f"• **Next Renewal:** {membership.renewal_date}\n\n"
                "In **Membership**, you can view your Digital QR Pass, switch plans or billing cycles, request a pause, or print invoice receipts."
            )
        else:
            fallback_text = "Open **Membership** to inspect your plan tier, Digital QR Pass, and billing receipts."
    elif any(k in q for k in ("checkup", "health", "assessment", "par-q")):
        actions = [
            {"label": "Go to Home Dashboard", "actionType": "navigate_tab", "tab": "home"},
            {"label": "Open Member Services", "actionType": "navigate_tab", "tab": "services"},
        ]
        if pending_checkup:
            fallback_text = (
                f"You have a **Weekly Health Checkup** request waiting from **{user.assigned_trainer_name or 'your coach'}**. "
                "Submit your weight, energy, sleep, soreness, and adherence from your **Home** dashboard, or book a full **Health & Movement Assessment** in **Member Services**."
            )
        else:
            fallback_text = "You're all caught up on your Weekly Health Checkup! Whenever you want to schedule a formal **Health & Movement Assessment**, head to **Member Services**."
    elif any(k in q for k in ("coach", "trainer", "issue", "equipment", "broken", "support")):
        actions = [{"label": "Open Member Services", "actionType": "navigate_tab", "tab": "services"}]
        fallback_text = (
            "You can handle all concierge and facility requests inside **Member Services**:\n\n"
            "• **Change Coach**: Request a new primary trainer.\n"
            "• **Report Facility Issue**: Log broken equipment or cleanliness issues (supports QR tags like *Bench 04*).\n"
            "• **Member Support**: Message front-desk operations and track ticket status."
        )
    else:
        actions = [
            *(
                [{"label": "View Today's Workout", "actionType": "open_workout", "payload": today_workout.id}]
                if today_workout
                else [{"label": "Open My Fitness", "actionType": "navigate_tab", "tab": "fitness"}]
            ),
            {"label": "Open Schedule", "actionType": "navigate_tab", "tab": "schedule"},
            {"label": "Member Services", "actionType": "navigate_tab", "tab": "services"},
        ]
        fallback_text = (
            f"I'm synced with your FitClub member account (**{user.member_number}**). You can ask me about:\n\n"
            "• **Today's workout**, exercise cues, or your **training split**\n"
            "• **Upcoming bookings** and **available group classes**\n"
            "• **Membership tier, renewals, pause policy, or invoices**\n"
            "• **Weekly Health Checkups**, **coach changes**, or **equipment reports**"
        )

    return fallback_text, actions


def _build_client_system_prompt(user: User, snap: dict) -> str:
    today_workout = snap["today_workout"]
    assigned_plan = snap["assigned_plan"]
    bookings = snap["bookings"]
    open_classes = snap["open_classes"]
    membership = snap["membership"]
    pending_checkup = snap["pending_checkup"]
    recent_history = snap["recent_history"]

    workout_block = "None scheduled today."
    if today_workout:
        exercises = json.loads(today_workout.exercises_json or "[]")
        ex_names = ", ".join(ex.get("name", "Exercise") for ex in exercises[:8])
        workout_block = (
            f"{today_workout.title} ({today_workout.category}, {today_workout.estimated_duration}, "
            f"Status: {today_workout.status}, {today_workout.progress_percent}% complete, "
            f"Coach: {today_workout.trainer_name or user.assigned_trainer_name or 'Coach Marcus Vance'}; "
            f"Exercises: {ex_names or 'See Workout Execution'})"
        )

    plan_block = "No active mesocycle assigned."
    if assigned_plan:
        days = json.loads(assigned_plan.days_json or "[]")
        day_titles = ", ".join(
            f"Day {d.get('dayNumber', '?')}: {d.get('title', 'Session')}"
            for d in days[:7]
        )
        plan_block = (
            f"{assigned_plan.name} ({assigned_plan.weekly_split_name}, Week {assigned_plan.current_week} of "
            f"{assigned_plan.duration_weeks}, Goal: {assigned_plan.fitness_goal or assigned_plan.coaching_objective}, "
            f"Dates: {assigned_plan.start_date} to {assigned_plan.end_date}; Split: {day_titles})"
        )

    booking_block = (
        "; ".join(
            f"{b.session_title} ({b.type}) on {b.date} {b.start_time}-{b.end_time} with {b.trainer_name} at {b.location}"
            for b in bookings[:5]
        )
        or "No upcoming confirmed bookings."
    )
    classes_block = (
        "; ".join(
            f"{c.title} on {c.date} at {c.start_time} ({c.spots_remaining} spots left)"
            for c in open_classes[:5]
        )
        or "No open group classes available."
    )
    membership_block = (
        f"{membership.plan_name} ({membership.plan_tier} Tier, Status: {membership.status}, "
        f"Rate: {membership.monthly_rate} / {membership.billing_cycle}, Next Renewal: {membership.renewal_date})"
        if membership
        else "Membership details unavailable."
    )
    history_block = (
        "; ".join(f"{h.date}: {h.name} ({h.tonnage}, {h.duration})" for h in recent_history)
        or "No recent completed logs."
    )
    checkup_block = (
        f"Pending Weekly Health Checkup ({pending_checkup.status})"
        if pending_checkup
        else "No pending checkup."
    )

    return (
        "You are FitClub AI, an elite personal fitness concierge and training assistant inside the FitClub Client Portal.\n"
        "Respond in a warm, clear, executive coaching tone using ONLY the live member context below and sound, evidence-based training guidance. "
        "Never invent bookings, rates, or exercises that contradict the member profile.\n"
        "Formatting rules:\n"
        "- Use short `### Heading` sections only when organizing multi-part answers.\n"
        "- Use `**bold**` for key metrics, plan names, times, and cues.\n"
        "- Use clean bullet points starting with `- ` for lists, and keep answers concise, practical, and easy to scan.\n\n"
        f"MEMBER PROFILE:\n"
        f"- Name: {user.name} (Member ID: {user.member_number})\n"
        f"- Assigned Coach: {user.assigned_trainer_name or 'Coach Marcus Vance'}\n"
        f"- Membership: {membership_block}\n"
        f"- Active Training Plan: {plan_block}\n"
        f"- Today's Workout: {workout_block}\n"
        f"- Confirmed Bookings: {booking_block}\n"
        f"- Open Group Classes: {classes_block}\n"
        f"- Recent Workout History: {history_block}\n"
        f"- Health Checkup Status: {checkup_block}"
    )


def _build_gemini_history(messages: list[ChatMessage]) -> list[types.Content]:
    contents: list[types.Content] = []
    for m in messages[-12:]:
        role = "model" if m.role == "assistant" else "user"
        text = (m.content or "").strip()
        if text:
            contents.append(types.Content(role=role, parts=[types.Part.from_text(text=text)]))
    return contents


def _build_client_sse_response(
    thread_id: str,
    thread_title: str,
    history_messages: list[ChatMessage],
    query: str,
    current_user: User,
    db: Session,
    include_thread_title: bool = False,
) -> StreamingResponse:
    snap = _load_client_snapshot(current_user, db)
    fallback_reply, actions = build_client_context_and_reply(query, current_user, db, snap)
    system_prompt = _build_client_system_prompt(current_user, snap)
    gemini_contents = _build_gemini_history(history_messages)
    if not gemini_contents or gemini_contents[-1].role != "user":
        gemini_contents.append(types.Content(role="user", parts=[types.Part.from_text(text=query)]))

    api_key, model_name = get_gemini_settings()
    assistant_id = f"msg-a-{secrets.token_hex(4)}"
    assistant_ts = datetime.now().strftime("%I:%M %p")

    async def sse_generator():
        emitted_parts: list[str] = []
        provider = "local-db"

        if api_key:
            try:
                client = genai.Client(api_key=api_key)
                stream = await client.aio.models.generate_content_stream(
                    model=model_name,
                    contents=gemini_contents,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=0.5,
                        max_output_tokens=900,
                    ),
                )
                async for chunk in stream:
                    text = getattr(chunk, "text", None) or ""
                    if text:
                        emitted_parts.append(text)
                        yield f"event: token\ndata: {json.dumps({'token': text})}\n\n"
                if emitted_parts:
                    provider = "gemini"
            except Exception as exc:
                logger.warning("Gemini streaming error, falling back to local DB reply: %s", exc)

        if not emitted_parts:
            words = fallback_reply.split(" ")
            for i, word in enumerate(words):
                token = word if i == len(words) - 1 else f"{word} "
                emitted_parts.append(token)
                yield f"event: token\ndata: {json.dumps({'token': token})}\n\n"
                await asyncio.sleep(0.015)

        final_content = "".join(emitted_parts).strip() or fallback_reply

        save_db = SessionLocal()
        try:
            save_db.add(
                ChatMessage(
                    id=assistant_id,
                    thread_id=thread_id,
                    role="assistant",
                    content=final_content,
                    actions_json=json.dumps(actions),
                    timestamp=assistant_ts,
                )
            )
            t_row = save_db.query(ChatThread).filter(ChatThread.id == thread_id).first()
            if t_row:
                t_row.updated_at = datetime.now(timezone.utc)
            save_db.commit()
        finally:
            save_db.close()

        done_payload: dict = {
            "id": assistant_id,
            "content": final_content,
            "timestamp": assistant_ts,
            "actions": actions,
            "provider": provider,
        }
        if include_thread_title:
            done_payload["threadTitle"] = thread_title

        yield f"event: done\ndata: {json.dumps(done_payload)}\n\n"

    return StreamingResponse(sse_generator(), media_type="text/event-stream")


@router.get("/api/client/chat/status")
def chat_engine_status(current_user: User = Depends(require_role("CLIENT"))):
    api_key, model_name = get_gemini_settings()
    return {
        "geminiConfigured": bool(api_key),
        "model": model_name,
        "memberNumber": current_user.member_number,
    }


@router.get("/api/client/chat/threads")
def list_threads(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    threads = (
        db.query(ChatThread)
        .filter(ChatThread.user_id == current_user.id)
        .order_by(ChatThread.updated_at.desc())
        .all()
    )
    return {"threads": [serialize_thread(t) for t in threads]}


@router.post("/api/client/chat/threads", status_code=201)
def create_thread(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    thread = ChatThread(
        id=f"thread-{secrets.token_hex(5)}",
        user_id=current_user.id,
        title="New Chat",
    )
    db.add(thread)
    db.commit()
    db.refresh(thread)
    return {"thread": serialize_thread(thread)}


@router.delete("/api/client/chat/threads/{thread_id}")
def delete_thread(
    thread_id: str,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    thread = (
        db.query(ChatThread)
        .filter(ChatThread.id == thread_id, ChatThread.user_id == current_user.id)
        .first()
    )
    if not thread:
        raise HTTPException(status_code=404, detail="Chat thread not found.")
    db.delete(thread)
    db.commit()
    return {"ok": True}


class SendMessagePayload(BaseModel):
    content: str = Field(min_length=1)


@router.post("/api/client/chat/threads/{thread_id}/messages")
async def stream_thread_message(
    thread_id: str,
    body: SendMessagePayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    thread = db.query(ChatThread).filter(ChatThread.id == thread_id).first()
    if thread and thread.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied to this chat thread.")
    if not thread:
        thread = ChatThread(
            id=thread_id,
            user_id=current_user.id,
            title="New Chat",
        )
        db.add(thread)
        db.flush()

    now_label = datetime.now().strftime("%I:%M %p")
    content_clean = body.content.strip()

    if len(thread.messages) == 0 or thread.title == "New Chat":
        thread.title = f"{content_clean[:34]}..." if len(content_clean) > 34 else content_clean
    thread.updated_at = datetime.now(timezone.utc)

    user_msg = ChatMessage(
        id=f"msg-u-{secrets.token_hex(4)}",
        thread_id=thread.id,
        role="user",
        content=content_clean,
        timestamp=now_label,
    )
    db.add(user_msg)
    db.commit()
    db.refresh(thread)

    return _build_client_sse_response(
        thread_id=thread.id,
        thread_title=thread.title,
        history_messages=list(thread.messages),
        query=content_clean,
        current_user=current_user,
        db=db,
        include_thread_title=True,
    )


@router.post("/api/client/chat/threads/{thread_id}/regenerate")
async def regenerate_last_message(
    thread_id: str,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    thread = (
        db.query(ChatThread)
        .filter(ChatThread.id == thread_id, ChatThread.user_id == current_user.id)
        .first()
    )
    if not thread:
        raise HTTPException(status_code=404, detail="Chat thread not found.")

    if thread.messages and thread.messages[-1].role == "assistant":
        db.delete(thread.messages[-1])
        db.commit()
        db.refresh(thread)

    last_user = next((m for m in reversed(thread.messages) if m.role == "user"), None)
    if not last_user:
        raise HTTPException(status_code=400, detail="No user message to regenerate from.")

    return _build_client_sse_response(
        thread_id=thread.id,
        thread_title=thread.title,
        history_messages=list(thread.messages),
        query=last_user.content,
        current_user=current_user,
        db=db,
        include_thread_title=False,
    )


class PublicChatPayload(BaseModel):
    query: str = Field(min_length=1)


def _public_fallback_response(q: str, plans: list[MembershipPlan]) -> dict:
    if "difference" in q or "compare" in q or ("basic" in q and "premium" in q):
        return {
            "text": (
                "Here is a quick breakdown of our standard membership tiers:\n\n"
                "• **Basic Plan ($79/mo)**: Standard access for independent lifters needing Eleiko weights and cardio decks.\n"
                "• **Premium Plan ($149/mo · Most Popular)**: Custom workout splits, group athletic classes, and coach reviews.\n"
                "• **Elite Plan ($189/mo)**: Dedicated 1-on-1 trainer, private recovery lounge, and unlimited guest passes."
            ),
            "actions": [
                {"label": "View Premium Plan", "actionType": "view_plan", "payload": "Premium Plan"},
                {"label": "View Elite Plan", "actionType": "view_plan", "payload": "Elite Plan"},
                {"label": "Compare Side-by-Side", "actionType": "compare_plans"},
            ],
        }

    if "right for me" in q or "should i choose" in q or "recommend" in q or "goal" in q:
        if "beginner" in q or "start" in q or "new" in q:
            return {
                "text": "For beginners and those getting into a routine, we strongly recommend our **Premium Plan**! You get structured guidance, custom workouts, and coach reviews so you never have to guess what exercises to perform.",
                "actions": [
                    {"label": "View Premium Plan", "actionType": "view_plan", "payload": "Premium Plan"},
                    {"label": "Join FitClub", "actionType": "join_plan", "payload": "Premium Plan"},
                ],
            }
        if "athlete" in q or "heavy" in q or "elite" in q or "serious" in q or "1-on-1" in q or "personal" in q:
            return {
                "text": "If you want 1-on-1 personal training, biomechanics assessments, and recovery lounge access, the **Elite Plan** is built for peak performance.",
                "actions": [
                    {"label": "View Elite Plan", "actionType": "view_plan", "payload": "Elite Plan"},
                    {"label": "Join FitClub", "actionType": "join_plan", "payload": "Elite Plan"},
                ],
            }
        return {
            "text": (
                "To recommend the perfect fit, tell me your primary goal:\n\n"
                "• **Building a routine / Strength & Toning** → **Premium Plan**\n"
                "• **Self-directed training** → **Basic Plan**\n"
                "• **1-on-1 Coaching & Full Recovery** → **Elite Plan**\n"
                "• **Pre/Postnatal, Calisthenics, or 50+ Longevity** → **Specialized Coaching**"
            ),
            "actions": [
                {"label": "Compare All Plans", "actionType": "compare_plans"},
                {"label": "Explore Specialized", "actionType": "ask_query", "payload": "Tell me about the Specialized Coaching programs"},
            ],
        }

    if "specialized" in q or "prenatal" in q or "postnatal" in q or "calisthenics" in q or "aging" in q or "elderly" in q or "50+" in q or "competition" in q:
        spec_names = ", ".join(f"**{p.name}**" for p in plans if p.category == "specialized")
        return {
            "text": f"Our Specialized Coaching tracks include {spec_names}. Each pairs you with a certified specialist and custom progression tracking.",
            "actions": [
                {"label": "View Prenatal Plan", "actionType": "view_plan", "payload": "Prenatal & Postnatal Coaching"},
                {"label": "View Calisthenics Plan", "actionType": "view_plan", "payload": "Calisthenics & Bodyweight Mastery"},
                {"label": "Compare Specialized", "actionType": "compare_plans"},
            ],
        }

    if "trial" in q or "visit" in q or "book" in q or "tour" in q or "free" in q:
        return {
            "text": "Yes! You can book a complimentary **1-on-1 Facility Tour & Trial** with our coaching staff. Use the Contact section below to schedule your visit.",
            "actions": [{"label": "Book 1-on-1 Trial", "actionType": "contact_trial"}],
        }

    if "price" in q or "pricing" in q or "cost" in q or "rate" in q or "fee" in q:
        return {
            "text": (
                "FitClub offers transparent monthly, quarterly, and annual rates synced across our portal:\n\n"
                "• **Basic Plan:** $79/mo\n"
                "• **Premium Plan:** $149/mo\n"
                "• **Elite Plan:** $189/mo\n"
                "• **Specialized Coaching:** $149–$199/mo"
            ),
            "actions": [
                {"label": "Compare Plans", "actionType": "compare_plans"},
                {"label": "Join FitClub Now", "actionType": "join_plan", "payload": "Premium Plan"},
            ],
        }

    if "location" in q or "hour" in q or "open" in q or "branch" in q or "where" in q:
        return {
            "text": "We operate 3 premier facilities — **Downtown Metro Flagship (24/7)**, **Olympic District Hub (5 AM–11 PM)**, and **West End Recovery Club (6 AM–10 PM)**.",
            "actions": [{"label": "Book 1-on-1 Trial", "actionType": "contact_trial"}],
        }

    return {
        "text": "I'm your FitClub Plan Advisor! Ask me to compare **Basic vs Premium vs Elite**, explain **Specialized Coaching**, share **membership pricing**, or help you **book a free 1-on-1 trial**.",
        "actions": [
            {"label": "Compare All Plans", "actionType": "compare_plans"},
            {"label": "Book 1-on-1 Trial", "actionType": "contact_trial"},
        ],
    }


@router.post("/api/public/chat")
async def public_plan_advisor(body: PublicChatPayload, db: Session = Depends(get_db)):
    q = body.query.lower()
    plans = db.query(MembershipPlan).filter(MembershipPlan.is_active == True).all()  # noqa: E712
    fallback = _public_fallback_response(q, plans)

    api_key, model_name = get_gemini_settings()
    if not api_key:
        return fallback

    branches = db.query(Branch).all()
    plans_summary = "\n".join(
        f"- {p.name} ({p.category}, {p.tier}): ${p.monthly_rate}/mo | ${p.quarterly_rate}/qtr | ${p.annual_rate}/yr — {p.tagline}"
        for p in plans
    )
    branches_summary = "\n".join(
        f"- {b.name} ({b.city}): {b.address}, Hours: {b.operating_hours}"
        for b in branches
    )

    system_prompt = (
        "You are the FitClub Membership Advisor on the public homepage. Answer concisely, warmly, and accurately using ONLY the live gym data below. "
        "Use **bold** for plan names and prices, and short bullet lines ('• ') when listing options.\n\n"
        f"ACTIVE MEMBERSHIP PLANS:\n{plans_summary}\n\n"
        f"FACILITY BRANCHES:\n{branches_summary}\n\n"
        "Visitors can book a complimentary 1-on-1 Facility Tour & Trial via the Contact section."
    )

    try:
        client = genai.Client(api_key=api_key)
        response = await client.aio.models.generate_content(
            model=model_name,
            contents=body.query.strip(),
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                temperature=0.5,
                max_output_tokens=500,
            ),
        )
        reply_text = (getattr(response, "text", None) or "").strip()
        if reply_text:
            return {"text": reply_text, "actions": fallback.get("actions", [])}
    except Exception as exc:
        logger.warning("Gemini public advisor error, falling back to deterministic reply: %s", exc)

    return fallback
