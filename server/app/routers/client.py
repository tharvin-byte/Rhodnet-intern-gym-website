import json
import random
import re
import secrets
from datetime import datetime
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from ..assessment_utils import enrich_metrics_with_benchmarks
from ..auth_utils import require_role
from .notifications import serialize_notification
from ..database import get_db
from ..models import (
    Assessment,
    AttendanceRecord,
    Booking,
    Branch,
    ClassSession,
    Equipment,
    IssueTicket,
    Membership,
    Notification,
    OwnerMember,
    PaymentReceipt,
    ServiceRequest,
    StaffMember,
    TrainerClient,
    TrainerSession,
    User,
    WorkoutExecution,
    WorkoutHistory,
    WorkoutPlan,
)

router = APIRouter(prefix="/api/client", tags=["Client Portal"])


def _parse_first_number(raw: Any) -> float:
    if raw is None:
        return 0.0
    if isinstance(raw, (int, float)):
        return float(raw)
    match = re.search(r"\d+(?:\.\d+)?", str(raw))
    return float(match.group(0)) if match else 0.0


def _parse_rate_int(rate_str: str) -> int:
    val = _parse_first_number(rate_str)
    return int(round(val)) if val > 0 else 149


def serialize_coach(s: StaffMember) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "specialization": s.specialization or "Strength & Conditioning",
        "branchId": s.branch_id,
        "branchName": s.branch_name,
        "status": s.status,
    }


def serialize_client_assessment(a: Assessment) -> dict:
    return {
        "id": a.id,
        "date": a.date,
        "type": a.type,
        "trainerName": a.trainer_name,
        "metrics": json.loads(a.metrics_json or "[]"),
        "memberVisibleSummary": a.member_visible_summary,
        "nextReviewDate": a.next_review_date,
        "consentStatus": a.consent_status,
    }


def serialize_plan(plan: WorkoutPlan | None) -> dict | None:
    if not plan:
        return None
    return {
        "id": plan.id,
        "version": plan.version,
        "name": plan.name,
        "description": plan.description,
        "coachingObjective": plan.coaching_objective,
        "fitnessGoal": plan.fitness_goal,
        "difficulty": plan.difficulty,
        "trainingFrequency": plan.training_frequency,
        "clientUserId": plan.client_user_id,
        "clientMemberNumber": plan.client_member_number,
        "clientName": plan.client_name,
        "trainerId": plan.trainer_id,
        "trainerName": plan.trainer_name,
        "durationWeeks": plan.duration_weeks,
        "currentWeek": plan.current_week,
        "weeklySplitName": plan.weekly_split_name,
        "startDate": plan.start_date,
        "endDate": plan.end_date,
        "status": plan.status,
        "days": json.loads(plan.days_json),
        "phases": json.loads(plan.phases_json) if plan.phases_json else None,
        "assignedAt": plan.assigned_at,
        "updatedAt": plan.updated_at,
    }


def serialize_workout(w: WorkoutExecution | None) -> dict | None:
    if not w:
        return None
    return {
        "id": w.id,
        "planId": w.plan_id,
        "planVersion": w.plan_version,
        "dayNumber": w.day_number,
        "title": w.title,
        "category": w.category,
        "targetArea": w.target_area,
        "estimatedDuration": w.estimated_duration,
        "difficulty": w.difficulty,
        "status": w.status,
        "progressPercent": w.progress_percent,
        "trainerNotes": w.trainer_notes,
        "trainerName": w.trainer_name,
        "trainerId": w.trainer_id,
        "exercises": json.loads(w.exercises_json),
        "completedAt": w.completed_at,
        "actualDurationMinutes": w.actual_duration_minutes,
        "memberNotes": w.member_notes,
        "isRestDay": w.is_rest_day,
    }


def serialize_membership(mem: Membership | None, user: User) -> dict:
    if not mem:
        return {
            "id": user.membership_id or f"mem-{user.member_number}",
            "memberNumber": user.member_number,
            "planName": "Elite Coaching & Recovery Plan",
            "planTier": "Elite",
            "status": "Active",
            "memberSince": user.joined_date,
            "startDate": user.joined_date,
            "renewalDate": "Next Year",
            "monthlyRate": "$189 / month",
            "billingCycle": "Monthly Autopay",
            "benefits": ["24/7 Unlimited Facility Access"],
            "accessRestrictions": "Full 24/7 Keycard & Mobile QR Access.",
            "pausePolicy": {
                "maxDaysPerYear": 60,
                "noticeDaysRequired": 7,
                "fee": "$0 (Complimentary on Elite Plan)",
                "description": "Freeze up to 60 days per calendar year with 7 days advance notice.",
            },
            "cancellationPolicy": {
                "noticePeriodDays": 30,
                "description": "Standard 30-day written cancellation notice.",
            },
        }
    return {
        "id": mem.id,
        "memberNumber": mem.member_number,
        "planName": mem.plan_name,
        "planTier": mem.plan_tier,
        "status": mem.status,
        "memberSince": mem.member_since,
        "startDate": mem.start_date,
        "renewalDate": mem.renewal_date,
        "monthlyRate": mem.monthly_rate,
        "billingCycle": mem.billing_cycle,
        "benefits": json.loads(mem.benefits_json),
        "accessRestrictions": mem.access_restrictions,
        "pausePolicy": {
            "maxDaysPerYear": 60,
            "noticeDaysRequired": 7,
            "fee": "$0 (Complimentary on Elite Plan)",
            "description": "Members may freeze their membership for up to 60 days per calendar year for medical, travel, or work relocation reasons. 7 days advance notice required.",
        },
        "cancellationPolicy": {
            "noticePeriodDays": 30,
            "description": "Standard 30-day written cancellation notice. No exit penalties after the initial 3-month commitment period.",
        },
        "pauseRequest": json.loads(mem.pause_request_json) if mem.pause_request_json else None,
    }


def serialize_booking(b: Booking) -> dict:
    return {
        "id": b.id,
        "sessionTitle": b.session_title,
        "type": b.type,
        "date": b.date,
        "startTime": b.start_time,
        "endTime": b.end_time,
        "trainerName": b.trainer_name,
        "location": b.location,
        "status": b.status,
        "canCancel": b.can_cancel,
    }


def serialize_class(c: ClassSession, booked_class_ids: set[str]) -> dict:
    return {
        "id": c.id,
        "title": c.title,
        "type": c.type,
        "trainerName": c.trainer_name,
        "branchId": c.branch_id,
        "branchName": c.branch_name,
        "date": c.date,
        "startTime": c.start_time,
        "endTime": c.end_time,
        "location": c.location,
        "spotsTotal": c.spots_total,
        "spotsRemaining": c.spots_remaining,
        "description": c.description,
        "difficulty": c.difficulty,
        "isBooked": c.id in booked_class_ids,
    }


def serialize_request(r: ServiceRequest) -> dict:
    return {
        "id": r.id,
        "userId": r.user_id,
        "type": r.type,
        "subject": r.subject,
        "status": r.status,
        "createdAt": r.created_at_label,
        "details": json.loads(r.details_json),
        "staffNotesVisibleToMember": r.staff_notes_visible_to_member,
    }


def serialize_ticket(t: IssueTicket) -> dict:
    return {
        "id": t.id,
        "userId": t.user_id,
        "branchId": t.branch_id,
        "equipmentOrLocation": t.equipment_or_location,
        "qrCode": t.qr_code,
        "category": t.category,
        "priority": t.priority,
        "description": t.description,
        "status": t.status,
        "createdAt": t.created_at_label,
        "adminNotes": t.admin_notes,
        "staffNotesVisibleToMember": t.staff_notes_visible_to_member,
    }


@router.get("/coaches")
def get_available_coaches(
    _current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    trainers = (
        db.query(StaffMember)
        .filter(StaffMember.role == "Trainer", StaffMember.status != "Inactive")
        .all()
    )
    return {"coaches": [serialize_coach(t) for t in trainers]}


@router.get("/bootstrap")
def get_client_bootstrap(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.client_user_id == current_user.id, WorkoutPlan.status == "Active")
        .order_by(WorkoutPlan.version.desc())
        .first()
    )
    today_workout = (
        db.query(WorkoutExecution)
        .filter(WorkoutExecution.user_id == current_user.id)
        .first()
    )
    history = (
        db.query(WorkoutHistory)
        .filter(WorkoutHistory.user_id == current_user.id)
        .order_by(WorkoutHistory.created_at.desc())
        .all()
    )
    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id, Booking.status != "Cancelled")
        .order_by(Booking.created_at.desc())
        .all()
    )
    booked_class_ids = {b.class_id for b in bookings if b.class_id}
    classes = db.query(ClassSession).all()
    attendance = (
        db.query(AttendanceRecord)
        .filter(AttendanceRecord.user_id == current_user.id)
        .order_by(AttendanceRecord.created_at.desc())
        .all()
    )
    membership = db.query(Membership).filter(Membership.user_id == current_user.id).first()
    payments = (
        db.query(PaymentReceipt)
        .filter(PaymentReceipt.user_id == current_user.id)
        .order_by(PaymentReceipt.created_at.desc())
        .all()
    )
    requests = (
        db.query(ServiceRequest)
        .filter(ServiceRequest.user_id == current_user.id)
        .order_by(ServiceRequest.created_at.desc())
        .all()
    )
    tickets = (
        db.query(IssueTicket)
        .filter(IssueTicket.user_id == current_user.id)
        .order_by(IssueTicket.created_at.desc())
        .all()
    )
    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    trainers = (
        db.query(StaffMember)
        .filter(StaffMember.role == "Trainer", StaffMember.status != "Inactive")
        .all()
    )
    tc = db.query(TrainerClient).filter(TrainerClient.id == current_user.id).first()
    public_notes = [
        n
        for n in json.loads(tc.coaching_notes_json or "[]")
        if not n.get("isPrivate", False)
    ] if tc else []
    assessments = (
        db.query(Assessment)
        .filter(Assessment.client_id == current_user.id)
        .order_by(Assessment.created_at.desc())
        .all()
    )

    return {
        "assignedPlan": serialize_plan(plan),
        "todayWorkout": serialize_workout(today_workout),
        "workoutHistory": [
            {
                "id": h.id,
                "planId": h.plan_id,
                "dayNumber": h.day_number,
                "date": h.date,
                "name": h.name,
                "duration": h.duration,
                "exercisesCount": h.exercises_count,
                "tonnage": h.tonnage,
                "status": h.status,
                "trainerName": h.trainer_name,
                "memberNotes": h.member_notes,
            }
            for h in history
        ],
        "bookings": [serialize_booking(b) for b in bookings],
        "classes": [serialize_class(c, booked_class_ids) for c in classes],
        "attendance": [
            {
                "id": a.id,
                "date": a.date,
                "time": a.time,
                "type": a.type,
                "location": a.location,
                "status": a.status,
            }
            for a in attendance
        ],
        "membership": serialize_membership(membership, current_user),
        "payments": [
            {
                "id": p.id,
                "invoiceNumber": p.invoice_number,
                "date": p.date,
                "description": p.description,
                "amount": p.amount,
                "paymentMethod": p.payment_method,
                "status": p.status,
            }
            for p in payments
        ],
        "serviceRequests": [serialize_request(r) for r in requests],
        "issueTickets": [serialize_ticket(t) for t in tickets],
        "notifications": [serialize_notification(n) for n in notifications],
        "coaches": [serialize_coach(t) for t in trainers],
        "publicCoachingNotes": public_notes,
        "assessments": [serialize_client_assessment(a) for a in assessments],
    }


@router.get("/plan")
def get_client_plan(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.client_user_id == current_user.id, WorkoutPlan.status == "Active")
        .first()
    )
    return {"plan": serialize_plan(plan)}


@router.get("/workouts/today")
def get_today_workout(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    w = db.query(WorkoutExecution).filter(WorkoutExecution.user_id == current_user.id).first()
    return {"workout": serialize_workout(w)}


@router.get("/workouts/history")
def get_workout_history(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(WorkoutHistory)
        .filter(WorkoutHistory.user_id == current_user.id)
        .order_by(WorkoutHistory.created_at.desc())
        .all()
    )
    return {
        "history": [
            {
                "id": h.id,
                "planId": h.plan_id,
                "dayNumber": h.day_number,
                "date": h.date,
                "name": h.name,
                "duration": h.duration,
                "exercisesCount": h.exercises_count,
                "tonnage": h.tonnage,
                "status": h.status,
                "trainerName": h.trainer_name,
                "memberNotes": h.member_notes,
            }
            for h in rows
        ]
    }


class WorkoutUpdatePayload(BaseModel):
    exercises: list[dict[str, Any]]
    status: str | None = None
    progressPercent: int | None = None


@router.patch("/workouts/{workout_id}")
def update_workout(
    workout_id: str,
    body: WorkoutUpdatePayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    w = (
        db.query(WorkoutExecution)
        .filter(WorkoutExecution.id == workout_id, WorkoutExecution.user_id == current_user.id)
        .first()
    )
    if not w:
        raise HTTPException(status_code=404, detail="Workout session not found.")

    w.exercises_json = json.dumps(body.exercises)
    if body.status is not None:
        w.status = body.status
    if body.progressPercent is not None:
        w.progress_percent = body.progressPercent
    db.commit()
    db.refresh(w)
    return {"workout": serialize_workout(w)}


def _load_day_into_execution(w: WorkoutExecution, plan: WorkoutPlan, day_obj: dict) -> None:
    exercises = [
        {
            **ex,
            "prescribedSets": [
                {
                    "setNumber": s.get("setNumber", idx + 1),
                    "prescribedReps": s.get("prescribedReps", "10"),
                    "prescribedWeight": s.get("prescribedWeight", "Bodyweight"),
                    "completed": False,
                }
                for idx, s in enumerate(ex.get("prescribedSets", []))
            ],
        }
        for ex in day_obj.get("exercises", [])
    ]
    w.plan_id = plan.id
    w.plan_version = plan.version
    w.day_number = int(day_obj.get("dayNumber", 1))
    w.title = day_obj.get("sessionTitle", plan.name)
    w.category = day_obj.get("category", "Strength")
    w.target_area = day_obj.get("targetArea", "Full Body")
    w.estimated_duration = day_obj.get("estimatedDuration", "60 mins")
    w.difficulty = plan.difficulty
    w.status = "Not Started"
    w.progress_percent = 0
    w.completed_at = None
    w.actual_duration_minutes = None
    w.member_notes = None
    w.trainer_notes = day_obj.get("trainerNotes") or day_obj.get("trainerDayNotes")
    w.trainer_name = plan.trainer_name
    w.trainer_id = plan.trainer_id
    w.exercises_json = json.dumps(exercises)
    w.is_rest_day = bool(day_obj.get("isRestDay", False))


class SelectWorkoutDayPayload(BaseModel):
    dayNumber: int


@router.post("/workouts/select-day")
def select_workout_day(
    body: SelectWorkoutDayPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.client_user_id == current_user.id, WorkoutPlan.status == "Active")
        .order_by(WorkoutPlan.version.desc())
        .first()
    )
    if not plan:
        raise HTTPException(status_code=404, detail="No active workout plan assigned.")

    days = json.loads(plan.days_json or "[]")
    target_day = next((d for d in days if int(d.get("dayNumber", 0)) == body.dayNumber), None)
    if not target_day:
        raise HTTPException(status_code=404, detail="Requested day not found in your active plan.")

    w = db.query(WorkoutExecution).filter(WorkoutExecution.user_id == current_user.id).first()
    if not w:
        w = WorkoutExecution(
            id=f"wk-{secrets.token_hex(4)}",
            user_id=current_user.id,
            plan_id=plan.id,
            plan_version=plan.version,
            day_number=body.dayNumber,
            title=target_day.get("sessionTitle", plan.name),
            category=target_day.get("category", "Strength"),
            target_area=target_day.get("targetArea", "Full Body"),
            estimated_duration=target_day.get("estimatedDuration", "60 mins"),
            difficulty=plan.difficulty,
            status="Not Started",
            progress_percent=0,
            exercises_json="[]",
            is_rest_day=bool(target_day.get("isRestDay", False)),
        )
        db.add(w)

    _load_day_into_execution(w, plan, target_day)
    db.commit()
    db.refresh(w)
    return {"workout": serialize_workout(w)}


class CompleteWorkoutPayload(BaseModel):
    durationMinutes: int = 50
    memberNotes: str | None = None


@router.post("/workouts/{workout_id}/complete")
def complete_workout(
    workout_id: str,
    body: CompleteWorkoutPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    w = (
        db.query(WorkoutExecution)
        .filter(WorkoutExecution.id == workout_id, WorkoutExecution.user_id == current_user.id)
        .first()
    )
    if not w:
        raise HTTPException(status_code=404, detail="Workout session not found.")

    # Anti-duplicate guard: if this exact session was already finalized & logged, return cleanly
    if w.status == "Completed" and w.completed_at:
        existing_hist = (
            db.query(WorkoutHistory)
            .filter(
                WorkoutHistory.user_id == current_user.id,
                WorkoutHistory.plan_id == w.plan_id,
                WorkoutHistory.day_number == w.day_number,
            )
            .order_by(WorkoutHistory.created_at.desc())
            .first()
        )
        return {
            "workout": serialize_workout(w),
            "alreadyCompleted": True,
            "completedDayNumber": w.day_number,
            "historyRecord": (
                {
                    "id": existing_hist.id,
                    "planId": existing_hist.plan_id,
                    "dayNumber": existing_hist.day_number,
                    "date": existing_hist.date,
                    "name": existing_hist.name,
                    "duration": existing_hist.duration,
                    "exercisesCount": existing_hist.exercises_count,
                    "tonnage": existing_hist.tonnage,
                    "status": existing_hist.status,
                    "trainerName": existing_hist.trainer_name,
                    "memberNotes": existing_hist.member_notes,
                }
                if existing_hist
                else None
            ),
        }

    exercises = json.loads(w.exercises_json)
    total_tonnage = 0.0
    for ex in exercises:
        for s in ex.get("prescribedSets", []):
            if s.get("completed"):
                reps = _parse_first_number(
                    s.get("loggedReps") if s.get("loggedReps") is not None else s.get("prescribedReps")
                )
                weight_raw = _parse_first_number(
                    s.get("loggedWeight") if s.get("loggedWeight") is not None else s.get("prescribedWeight")
                )
                total_tonnage += reps * weight_raw

    total_tonnage_int = int(round(total_tonnage))
    now_time = datetime.now().strftime("%I:%M %p")
    completed_day_number = w.day_number
    completed_title = w.title

    w.status = "Completed"
    w.progress_percent = 100
    w.completed_at = now_time
    w.actual_duration_minutes = body.durationMinutes
    w.member_notes = body.memberNotes

    hist = WorkoutHistory(
        id=f"hist-{secrets.token_hex(4)}",
        user_id=current_user.id,
        plan_id=w.plan_id,
        day_number=completed_day_number,
        date=f"Today, {now_time}",
        name=completed_title,
        duration=f"{body.durationMinutes} mins",
        exercises_count=len(exercises),
        tonnage=f"{total_tonnage_int:,} lbs Total Volume" if total_tonnage_int > 0 else "Bodyweight Volume",
        status="Completed",
        trainer_name=w.trainer_name or current_user.assigned_trainer_name or "Coach Marcus Vance",
        member_notes=body.memberNotes,
    )
    db.add(hist)
    db.flush()

    # Cross-portal sync: increment TrainerClient & OwnerMember workout counters and notify Trainer
    tc = db.query(TrainerClient).filter(TrainerClient.id == current_user.id).first()
    if tc:
        tc.completed_workouts_count = (tc.completed_workouts_count or 0) + 1
        tc.last_session_date = "Today"
    om = db.query(OwnerMember).filter(OwnerMember.id == current_user.id).first()
    if om:
        om.completed_workouts_count = (om.completed_workouts_count or 0) + 1

    trainer_id = current_user.assigned_trainer_id or w.trainer_id
    if trainer_id:
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=trainer_id,
                title=f"Workout Completed: {current_user.name}",
                message=f"{current_user.name} finished Day {completed_day_number}: {completed_title} ({hist.tonnage} in {body.durationMinutes} mins).",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/clients",
            )
        )

    # Auto-advance todayWorkout to the next uncompleted training day in the active plan
    advanced_to_next_day = False
    plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.id == w.plan_id, WorkoutPlan.status == "Active")
        .first()
    )
    if plan:
        plan_days = json.loads(plan.days_json or "[]")
        training_days = [d for d in plan_days if not d.get("isRestDay")]
        completed_day_nums = {
            int(row[0])
            for row in db.query(WorkoutHistory.day_number)
            .filter(
                WorkoutHistory.user_id == current_user.id,
                WorkoutHistory.plan_id == plan.id,
                WorkoutHistory.status == "Completed",
            )
            .all()
            if row[0] is not None
        }
        next_day = next(
            (
                d
                for d in training_days
                if int(d.get("dayNumber", 0)) > completed_day_number
                and int(d.get("dayNumber", 0)) not in completed_day_nums
            ),
            None,
        )
        if not next_day:
            next_day = next(
                (
                    d
                    for d in training_days
                    if int(d.get("dayNumber", 0)) not in completed_day_nums
                ),
                None,
            )
        if next_day:
            _load_day_into_execution(w, plan, next_day)
            advanced_to_next_day = True

    db.commit()
    db.refresh(w)
    return {
        "workout": serialize_workout(w),
        "completedDayNumber": completed_day_number,
        "advancedToNextDay": advanced_to_next_day,
        "historyRecord": {
            "id": hist.id,
            "planId": hist.plan_id,
            "dayNumber": hist.day_number,
            "date": hist.date,
            "name": hist.name,
            "duration": hist.duration,
            "exercisesCount": hist.exercises_count,
            "tonnage": hist.tonnage,
            "status": hist.status,
            "trainerName": hist.trainer_name,
            "memberNotes": hist.member_notes,
        },
    }


@router.get("/bookings")
def get_bookings(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id, Booking.status != "Cancelled")
        .all()
    )
    return {"bookings": [serialize_booking(b) for b in rows]}


def _to_24h_time(raw: str | None, fallback: str = "09:00") -> str:
    text = (raw or "").strip()
    if not text:
        return fallback
    for fmt in ("%I:%M %p", "%H:%M"):
        try:
            return datetime.strptime(text, fmt).strftime("%H:%M")
        except ValueError:
            continue
    return fallback


def _resolve_trainer_id_by_name(db: Session, trainer_name: str, fallback_id: str) -> str:
    clean = (trainer_name or "").strip().lower()
    if clean:
        u = db.query(User).filter(User.role == "TRAINER").all()
        for row in u:
            if row.name.strip().lower() == clean or clean in row.name.strip().lower():
                return row.id
        s = db.query(StaffMember).filter(StaffMember.role == "Trainer").all()
        for row in s:
            if row.name.strip().lower() == clean or clean in row.name.strip().lower():
                return row.id
    return fallback_id


@router.delete("/bookings/{booking_id}")
def cancel_booking(
    booking_id: str,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id, Booking.user_id == current_user.id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")

    if booking.class_id:
        cls = db.query(ClassSession).filter(ClassSession.id == booking.class_id).first()
        if cls and cls.spots_remaining < cls.spots_total:
            cls.spots_remaining += 1
        # Remove linked TrainerSession created when client booked the class
        linked_sess = db.query(TrainerSession).filter(TrainerSession.id == f"sess-bk-{booking.id}").first()
        if linked_sess:
            db.delete(linked_sess)
        instructor_id = _resolve_trainer_id_by_name(
            db, booking.trainer_name, current_user.assigned_trainer_id or "tr-marcus"
        )
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=instructor_id,
                title=f"Class Spot Cancelled: {current_user.name}",
                message=f"{current_user.name} ({current_user.member_number}) cancelled their spot in {booking.session_title}.",
                category="booking",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/schedule",
            )
        )
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id="usr-owner-01",
                title=f"Class Cancellation: {current_user.name}",
                message=f"{current_user.name} cancelled their reservation for {booking.session_title} ({booking.trainer_name}).",
                category="booking",
                timestamp="Just now",
                read=False,
                action_url="/portal/owner/schedule",
            )
        )

    db.delete(booking)
    db.commit()
    return {"ok": True}


@router.get("/classes")
def get_classes(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id, Booking.status != "Cancelled")
        .all()
    )
    booked_ids = {b.class_id for b in bookings if b.class_id}
    classes = db.query(ClassSession).all()
    return {"classes": [serialize_class(c, booked_ids) for c in classes]}


@router.post("/classes/{class_id}/book")
def book_class(
    class_id: str,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    cls = db.query(ClassSession).filter(ClassSession.id == class_id).first()
    if not cls:
        return {"success": False, "message": "Class session not found."}

    existing = (
        db.query(Booking)
        .filter(
            Booking.user_id == current_user.id,
            Booking.class_id == class_id,
            Booking.status != "Cancelled",
        )
        .first()
    )
    if existing:
        return {"success": False, "message": "You have already reserved a spot in this class."}
    if cls.spots_remaining <= 0:
        return {"success": False, "message": "Sorry, this class is fully booked."}

    cls.spots_remaining -= 1
    booking = Booking(
        id=f"bk-{random.randint(1000, 9999)}",
        user_id=current_user.id,
        class_id=cls.id,
        session_title=cls.title,
        type="Group Class",
        date=cls.date,
        start_time=cls.start_time,
        end_time=cls.end_time,
        trainer_name=cls.trainer_name,
        location=cls.location,
        status="Confirmed",
        can_cancel=True,
    )
    db.add(booking)

    # Cross-portal sync: reflect class reservation on Instructor's Trainer Schedule + notify Trainer & Owner
    instructor_id = _resolve_trainer_id_by_name(
        db, cls.trainer_name, current_user.assigned_trainer_id or "tr-marcus"
    )
    db.add(
        TrainerSession(
            id=f"sess-bk-{booking.id}",
            title=cls.title,
            type="Group Class",
            focus_tags_json=json.dumps([cls.type]),
            date=datetime.now().strftime("%Y-%m-%d"),
            start_time=_to_24h_time(cls.start_time, "09:00"),
            end_time=_to_24h_time(cls.end_time, "10:00"),
            duration_minutes=60,
            location=cls.location,
            trainer_id=instructor_id,
            trainer_name=cls.trainer_name,
            client_id=current_user.id,
            client_name=current_user.name,
            client_member_number=current_user.member_number,
            client_goal=cls.type,
            booking_status="Confirmed",
            attendance_status="Pending",
            notes=f"Reserved by {current_user.name} ({current_user.member_number}) via Client Portal — {cls.date} ({cls.start_time} – {cls.end_time}).",
        )
    )
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id=instructor_id,
            title=f"Class Spot Reserved: {current_user.name}",
            message=f"{current_user.name} ({current_user.member_number}) reserved a spot in {cls.title} ({cls.date}, {cls.start_time}).",
            category="booking",
            timestamp="Just now",
            read=False,
            action_url="/portal/trainer/schedule",
        )
    )
    if current_user.assigned_trainer_id and current_user.assigned_trainer_id != instructor_id:
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=current_user.assigned_trainer_id,
                title=f"Athlete Booked Class: {current_user.name}",
                message=f"{current_user.name} reserved {cls.title} with {cls.trainer_name} ({cls.date}, {cls.start_time}).",
                category="booking",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/clients",
            )
        )
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"Class Reservation: {current_user.name}",
            message=f"{current_user.name} ({current_user.member_number}) reserved {cls.title} ({cls.trainer_name}). {cls.spots_remaining} of {cls.spots_total} spots left.",
            category="booking",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/schedule",
        )
    )

    db.commit()
    db.refresh(booking)
    db.refresh(cls)
    return {
        "success": True,
        "message": f"Reservation confirmed for {cls.title}!",
        "booking": serialize_booking(booking),
        "classSession": serialize_class(cls, {cls.id}),
    }


@router.get("/attendance")
def get_attendance(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(AttendanceRecord)
        .filter(AttendanceRecord.user_id == current_user.id)
        .order_by(AttendanceRecord.created_at.desc())
        .all()
    )
    return {
        "attendance": [
            {
                "id": a.id,
                "date": a.date,
                "time": a.time,
                "type": a.type,
                "location": a.location,
                "status": a.status,
            }
            for a in rows
        ]
    }


@router.get("/membership")
def get_membership(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    mem = db.query(Membership).filter(Membership.user_id == current_user.id).first()
    return {"membership": serialize_membership(mem, current_user)}


class PauseMembershipPayload(BaseModel):
    startDate: str
    resumeDate: str
    reason: str


@router.post("/membership/pause")
def pause_membership(
    body: PauseMembershipPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    mem = db.query(Membership).filter(Membership.user_id == current_user.id).first()
    if not mem:
        raise HTTPException(status_code=404, detail="Membership record not found.")

    mem.status = "Pending Approval"
    mem.pause_request_json = json.dumps(
        {
            "startDate": body.startDate,
            "resumeDate": body.resumeDate,
            "reason": body.reason,
            "status": "Pending Approval",
        }
    )

    om = db.query(OwnerMember).filter(OwnerMember.id == current_user.id).first()
    if om:
        om.status = "Pending"

    req = ServiceRequest(
        id=f"REQ-{secrets.token_hex(3).upper()}",
        user_id=current_user.id,
        type="Membership Pause",
        subject=f"Membership Freeze ({body.startDate} → {body.resumeDate})",
        status="Submitted",
        created_at_label=datetime.now().strftime("%b %d, %Y"),
        details_json=json.dumps({
            "Client Name": current_user.name,
            "Member Number": current_user.member_number,
            "startDate": body.startDate,
            "resumeDate": body.resumeDate,
            "reason": body.reason,
        }),
    )
    db.add(req)
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"Membership Pause Request: {current_user.name}",
            message=f"{current_user.name} ({current_user.member_number}) requested a freeze from {body.startDate} to {body.resumeDate}.",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/members",
        )
    )
    db.commit()
    db.refresh(mem)
    db.refresh(req)
    return {
        "membership": serialize_membership(mem, current_user),
        "request": serialize_request(req),
    }


@router.post("/membership/cancel")
def cancel_membership(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    mem = db.query(Membership).filter(Membership.user_id == current_user.id).first()
    if not mem:
        raise HTTPException(status_code=404, detail="Membership record not found.")
    mem.status = "Pending Approval"

    om = db.query(OwnerMember).filter(OwnerMember.id == current_user.id).first()
    if om:
        om.status = "Pending"

    req = ServiceRequest(
        id=f"REQ-{secrets.token_hex(3).upper()}",
        user_id=current_user.id,
        type="Membership Cancellation",
        subject=f"30-Day Cancellation Notice — {current_user.name}",
        status="Submitted",
        created_at_label=datetime.now().strftime("%b %d, %Y"),
        details_json=json.dumps({
            "Client Name": current_user.name,
            "Member Number": current_user.member_number,
            "reason": "Member initiated 30-day written cancellation notice via Client Portal.",
        }),
    )
    db.add(req)
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"Cancellation Notice: {current_user.name}",
            message=f"{current_user.name} ({current_user.member_number}) submitted a membership cancellation notice.",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/members",
        )
    )
    db.commit()
    db.refresh(mem)
    db.refresh(req)
    return {
        "membership": serialize_membership(mem, current_user),
        "request": serialize_request(req),
    }


class UpdatePlanPayload(BaseModel):
    planTier: str
    planName: str
    monthlyRate: str
    billingCycle: str | None = None
    benefits: list[str] | None = None


@router.patch("/membership/plan")
def update_membership_plan(
    body: UpdatePlanPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    mem = db.query(Membership).filter(Membership.user_id == current_user.id).first()
    if not mem:
        raise HTTPException(status_code=404, detail="Membership record not found.")

    mem.plan_tier = body.planTier
    mem.plan_name = body.planName
    mem.monthly_rate = body.monthlyRate
    if body.billingCycle:
        mem.billing_cycle = body.billingCycle
    if body.benefits:
        mem.benefits_json = json.dumps(body.benefits)

    om = db.query(OwnerMember).filter(OwnerMember.id == current_user.id).first()
    if om:
        om.plan_tier = body.planTier
        om.plan_name = body.planName
        om.monthly_rate = _parse_rate_int(body.monthlyRate)

    rate_num = _parse_rate_int(body.monthlyRate)
    payment = PaymentReceipt(
        id=f"pay-{secrets.token_hex(4)}",
        user_id=current_user.id,
        invoice_number=f"INV-{datetime.now().strftime('%Y-%m')}-{random.randint(100, 999)}",
        date=datetime.now().strftime("%b %d, %Y"),
        description=f"Plan Update — {body.planName} ({body.billingCycle or mem.billing_cycle})",
        amount=f"${rate_num}.00",
        payment_method="Visa ending in •••• 4242",
        status="Paid",
    )
    db.add(payment)

    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id=current_user.id,
            title=f"Plan Changed to {body.planName}",
            message=f"Your membership tier was updated to {body.planName} at {body.monthlyRate}.",
            category="membership",
            timestamp=datetime.now().strftime("%b %d, %Y"),
            read=False,
            action_url="/portal/client/membership",
        )
    )
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"Plan Switched: {current_user.name}",
            message=f"{current_user.name} ({current_user.member_number}) updated their plan to {body.planName} ({body.monthlyRate}).",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/members",
        )
    )
    db.commit()
    db.refresh(mem)
    return {
        "membership": serialize_membership(mem, current_user),
        "payment": {
            "id": payment.id,
            "invoiceNumber": payment.invoice_number,
            "date": payment.date,
            "description": payment.description,
            "amount": payment.amount,
            "paymentMethod": payment.payment_method,
            "status": payment.status,
        },
    }


@router.get("/payments")
def get_payments(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(PaymentReceipt)
        .filter(PaymentReceipt.user_id == current_user.id)
        .order_by(PaymentReceipt.created_at.desc())
        .all()
    )
    return {
        "payments": [
            {
                "id": p.id,
                "invoiceNumber": p.invoice_number,
                "date": p.date,
                "description": p.description,
                "amount": p.amount,
                "paymentMethod": p.payment_method,
                "status": p.status,
            }
            for p in rows
        ]
    }


@router.get("/requests")
def get_requests(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ServiceRequest)
        .filter(ServiceRequest.user_id == current_user.id)
        .order_by(ServiceRequest.created_at.desc())
        .all()
    )
    return {"requests": [serialize_request(r) for r in rows]}


class CreateServiceRequestPayload(BaseModel):
    type: str
    subject: str
    details: dict[str, str]


@router.post("/requests", status_code=201)
def create_request(
    body: CreateServiceRequestPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    enriched_details = dict(body.details)
    enriched_details.setdefault("Client Name", current_user.name)
    enriched_details.setdefault("Member Number", current_user.member_number)

    req = ServiceRequest(
        id=f"REQ-{secrets.token_hex(3).upper()}",
        user_id=current_user.id,
        type=body.type,
        subject=body.subject,
        status="Submitted",
        created_at_label=datetime.now().strftime("%b %d, %Y"),
        details_json=json.dumps(enriched_details),
    )
    db.add(req)

    # Notify Owner for every member service request
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"New {body.type} Request: {current_user.name}",
            message=f"{current_user.name} ({current_user.member_number}) submitted: {body.subject}",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/members",
        )
    )

    # Health Checkup requests also route directly to the assigned Trainer
    if body.type == "Health Checkup":
        trainer_id = current_user.assigned_trainer_id or "tr-marcus"
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=trainer_id,
                title=f"Assessment Requested: {current_user.name}",
                message=f"{current_user.name} ({current_user.member_number}) requested: {body.subject}",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/assessments",
            )
        )

    db.commit()
    db.refresh(req)
    return {"request": serialize_request(req)}


@router.get("/tickets")
def get_tickets(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(IssueTicket)
        .filter(IssueTicket.user_id == current_user.id)
        .order_by(IssueTicket.created_at.desc())
        .all()
    )
    return {"tickets": [serialize_ticket(t) for t in rows]}


class CreateTicketPayload(BaseModel):
    equipmentOrLocation: str
    qrCode: str | None = None
    category: str
    priority: str = "Medium"
    description: str = Field(min_length=2)


@router.post("/tickets", status_code=201)
def create_ticket(
    body: CreateTicketPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    branch_id = current_user.branch_id or "br-downtown"
    ticket = IssueTicket(
        id=f"TKT-{secrets.token_hex(3).upper()}",
        user_id=current_user.id,
        branch_id=branch_id,
        equipment_or_location=body.equipmentOrLocation,
        qr_code=body.qrCode,
        category=body.category,
        priority=body.priority,
        description=body.description,
        status="Submitted",
        created_at_label=datetime.now().strftime("%b %d, %Y"),
    )
    db.add(ticket)

    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if branch:
        branch.open_tickets_count = (branch.open_tickets_count or 0) + 1
    if body.qrCode:
        eq = db.query(Equipment).filter(Equipment.qr_code == body.qrCode.strip()).first()
        if eq:
            eq.open_issues_count = (eq.open_issues_count or 0) + 1
            if body.priority == "Urgent":
                eq.condition = "Needs Maintenance"

    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"Facility Ticket ({body.priority}): {body.equipmentOrLocation}",
            message=f"{current_user.name} reported a {body.category} issue: {body.description[:120]}",
            category="service",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/maintenance",
        )
    )
    db.commit()
    db.refresh(ticket)
    return {"ticket": serialize_ticket(ticket)}


class CheckInPayload(BaseModel):
    type: str = "Facility Check-in"
    location: str = "Front Desk Turnstile A"


@router.post("/attendance/checkin", status_code=201)
def checkin_attendance(
    body: CheckInPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    rec = AttendanceRecord(
        id=f"att-{secrets.token_hex(4)}",
        user_id=current_user.id,
        date=datetime.now().strftime("%b %d, %Y"),
        time=datetime.now().strftime("%I:%M %p"),
        type=body.type,
        location=body.location,
        status="Attended",
    )
    db.add(rec)
    om = db.query(OwnerMember).filter(OwnerMember.id == current_user.id).first()
    if om:
        om.attendance_count_this_month = (om.attendance_count_this_month or 0) + 1
    db.commit()
    return {
        "record": {
            "id": rec.id,
            "date": rec.date,
            "time": rec.time,
            "type": rec.type,
            "location": rec.location,
            "status": rec.status,
        }
    }


@router.post("/workouts/reset")
def reset_today_workout(
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    w = db.query(WorkoutExecution).filter(WorkoutExecution.user_id == current_user.id).first()
    if not w:
        raise HTTPException(status_code=404, detail="Workout session not found.")
    exercises = json.loads(w.exercises_json or "[]")
    for ex in exercises:
        for s in ex.get("prescribedSets", []):
            s["completed"] = False
            s["loggedReps"] = None
            s["loggedWeight"] = None
    w.status = "Not Started"
    w.progress_percent = 0
    w.exercises_json = json.dumps(exercises)
    db.commit()
    db.refresh(w)
    return {"workout": serialize_workout(w)}


class WeeklyCheckupPayload(BaseModel):
    currentWeight: str
    energyLevel: str
    sleepQuality: str
    sorenessStatus: str
    sorenessDetails: str | None = None
    workoutAdherence: str
    athleteNotes: str | None = None


@router.post("/checkups/weekly", status_code=201)
def submit_weekly_checkup(
    body: WeeklyCheckupPayload,
    current_user: User = Depends(require_role("CLIENT")),
    db: Session = Depends(get_db),
):
    # Strictly match a pending Weekly Health Checkup (never accidentally complete an in-person movement screen)
    candidates = (
        db.query(ServiceRequest)
        .filter(
            ServiceRequest.user_id == current_user.id,
            ServiceRequest.type == "Health Checkup",
            ServiceRequest.status == "Scheduled",
        )
        .order_by(ServiceRequest.created_at.desc())
        .all()
    )
    req = None
    for c in candidates:
        c_details = json.loads(c.details_json or "{}")
        if c_details.get("Assessment Protocol") == "Weekly Health Checkup":
            req = c
            break

    trainer_id = current_user.assigned_trainer_id or "tr-marcus"
    trainer_name = current_user.assigned_trainer_name or "Coach Marcus Vance"

    if req:
        details = json.loads(req.details_json or "{}")
        details["Current Weight"] = f"{body.currentWeight} lbs"
        details["Energy Level"] = f"{body.energyLevel}/10"
        details["Sleep & Recovery"] = body.sleepQuality
        details["Soreness / Pain"] = body.sorenessDetails if body.sorenessStatus == "Yes" else "None"
        details["Weekly Adherence"] = body.workoutAdherence
        details["Athlete Notes"] = body.athleteNotes or "None"
        details["Form Status"] = "Completed by Athlete"
        req.status = "Completed"
        req.details_json = json.dumps(details)
        req.staff_notes_visible_to_member = f"Report received and submitted to {trainer_name}."
    else:
        req = ServiceRequest(
            id=f"req-chk-{secrets.token_hex(4)}",
            user_id=current_user.id,
            type="Health Checkup",
            subject="Weekly Health & Progress Checkup",
            status="Completed",
            created_at_label=datetime.now().strftime("%b %d, %Y"),
            details_json=json.dumps({
                "Client Name": current_user.name,
                "Member Number": current_user.member_number,
                "Assessment Protocol": "Weekly Health Checkup",
                "Current Weight": f"{body.currentWeight} lbs",
                "Energy Level": f"{body.energyLevel}/10",
                "Sleep & Recovery": body.sleepQuality,
                "Soreness / Pain": body.sorenessDetails if body.sorenessStatus == "Yes" else "None",
                "Weekly Adherence": body.workoutAdherence,
                "Athlete Notes": body.athleteNotes or "None",
                "Form Status": "Completed by Athlete",
            }),
            staff_notes_visible_to_member=f"Report received and submitted to {trainer_name}.",
        )
        db.add(req)

    weekly_metrics = enrich_metrics_with_benchmarks(
        db,
        current_user.id,
        [
            {"name": "Current Weight", "value": body.currentWeight, "unit": "lbs"},
            {"name": "Energy Level", "value": body.energyLevel, "unit": "/10"},
            {"name": "Sleep & Recovery", "value": body.sleepQuality, "unit": "Quality"},
            {"name": "Soreness / Pain", "value": body.sorenessDetails if body.sorenessStatus == "Yes" else "None", "unit": "Status"},
            {"name": "Weekly Adherence", "value": body.workoutAdherence, "unit": "Rating"},
        ],
    )
    asmt = Assessment(
        id=f"asmt-chk-{secrets.token_hex(4)}",
        client_id=current_user.id,
        client_name=current_user.name,
        client_member_number=current_user.member_number,
        trainer_id=trainer_id,
        trainer_name=trainer_name,
        date=datetime.now().strftime("%Y-%m-%d"),
        type="Weekly Health Checkup",
        metrics_json=json.dumps(weekly_metrics),
        observations=f"Weekly checkup submitted by {current_user.name}. Notes: {body.athleteNotes or 'None'}",
        member_visible_summary=f"Weekly checkup recorded. Energy: {body.energyLevel}/10, Bodyweight: {body.currentWeight} lbs.",
        private_trainer_notes=f"Self-reported weight {body.currentWeight} lbs. Adherence: {body.workoutAdherence}.",
    )
    db.add(asmt)
    db.add(
        Notification(
            id=f"notif-tr-{secrets.token_hex(4)}",
            user_id=trainer_id,
            title=f"Health Checkup Submitted: {current_user.name}",
            message=f"{current_user.name} submitted their Weekly Health Checkup ({body.currentWeight} lbs, Energy {body.energyLevel}/10).",
            category="workout",
            timestamp="Just now",
            read=False,
            action_url="/portal/trainer/assessments",
        )
    )
    db.commit()
    return {
        "ok": True,
        "assessmentId": asmt.id,
        "request": serialize_request(req),
        "assessment": serialize_client_assessment(asmt),
    }
