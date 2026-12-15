import json
import secrets
from datetime import datetime
from typing import Any
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import or_
from sqlalchemy.orm import Session
from ..assessment_utils import enrich_metrics_with_benchmarks
from ..auth_utils import require_role
from ..database import get_db
from ..models import (
    Assessment,
    AttendanceRecord,
    Booking,
    FollowUpTask,
    Notification,
    OwnerMember,
    ServiceRequest,
    TrainerClient,
    TrainerSession,
    User,
    WorkoutExecution,
    WorkoutHistory,
    WorkoutPlan,
)
from .client import serialize_plan, serialize_request
from .notifications import serialize_notification

router = APIRouter(prefix="/api/trainer", tags=["Trainer Portal"])


def serialize_followup(f: FollowUpTask) -> dict:
    return {
        "id": f.id,
        "trainerId": f.trainer_id,
        "clientId": f.client_id,
        "clientName": f.client_name,
        "clientMemberNumber": f.client_member_number,
        "title": f.title,
        "description": f.description,
        "dueDate": f.due_date,
        "priority": f.priority,
        "status": f.status,
        "category": f.category,
        "createdAt": f.created_at_label,
        "completedAt": f.completed_at,
    }


def _sync_day1_workout_execution(db: Session, client_id: str, plan: WorkoutPlan):
    days = json.loads(plan.days_json or "[]")
    first_training = next((d for d in days if not d.get("isRestDay")), None)
    if not first_training:
        return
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
        for ex in first_training.get("exercises", [])
    ]
    existing_exec = db.query(WorkoutExecution).filter(WorkoutExecution.user_id == client_id).first()
    if existing_exec:
        existing_exec.plan_id = plan.id
        existing_exec.plan_version = plan.version
        existing_exec.day_number = first_training.get("dayNumber", 1)
        existing_exec.title = first_training.get("sessionTitle", plan.name)
        existing_exec.category = first_training.get("category", "Strength")
        existing_exec.target_area = first_training.get("targetArea", "Full Body")
        existing_exec.estimated_duration = first_training.get("estimatedDuration", "60 mins")
        existing_exec.difficulty = plan.difficulty
        existing_exec.status = "Not Started"
        existing_exec.progress_percent = 0
        existing_exec.trainer_notes = first_training.get("trainerNotes") or first_training.get("trainerDayNotes")
        existing_exec.trainer_name = plan.trainer_name
        existing_exec.trainer_id = plan.trainer_id
        existing_exec.exercises_json = json.dumps(exercises)
        existing_exec.is_rest_day = False
    else:
        db.add(
            WorkoutExecution(
                id=f"wk-{secrets.token_hex(4)}",
                user_id=client_id,
                plan_id=plan.id,
                plan_version=plan.version,
                day_number=first_training.get("dayNumber", 1),
                title=first_training.get("sessionTitle", plan.name),
                category=first_training.get("category", "Strength"),
                target_area=first_training.get("targetArea", "Full Body"),
                estimated_duration=first_training.get("estimatedDuration", "60 mins"),
                difficulty=plan.difficulty,
                status="Not Started",
                progress_percent=0,
                trainer_notes=first_training.get("trainerNotes") or first_training.get("trainerDayNotes"),
                trainer_name=plan.trainer_name,
                trainer_id=plan.trainer_id,
                exercises_json=json.dumps(exercises),
                is_rest_day=False,
            )
        )


def _create_client_booking_for_session(db: Session, sess: TrainerSession):
    if not sess.client_id:
        return
    # Verify user exists before creating FK booking
    user = db.query(User).filter(User.id == sess.client_id).first()
    if not user:
        return
    db.add(
        Booking(
            id=f"bk-{secrets.token_hex(4)}",
            user_id=sess.client_id,
            class_id=None,
            session_title=sess.title,
            type="Personal Training" if "Personal" in sess.type else sess.type,
            date=sess.date,
            start_time=sess.start_time,
            end_time=sess.end_time,
            trainer_name=sess.trainer_name,
            location=sess.location,
            status=sess.booking_status or "Confirmed",
            can_cancel=True,
        )
    )
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id=sess.client_id,
            title=f"Session Scheduled: {sess.title}",
            message=f"{sess.trainer_name} scheduled {sess.title} on {sess.date} ({sess.start_time} – {sess.end_time}) at {sess.location}.",
            category="booking",
            timestamp="Just now",
            read=False,
            action_url="/portal/client/schedule",
        )
    )


def serialize_trainer_client(c: TrainerClient) -> dict:
    return {
        "id": c.id,
        "memberNumber": c.member_number,
        "name": c.name,
        "email": c.email,
        "avatarUrl": c.avatar_url,
        "goal": c.goal,
        "currentPlanId": c.current_plan_id,
        "currentPlanName": c.current_plan_name,
        "planStatus": c.plan_status,
        "lastSessionDate": c.last_session_date,
        "nextSessionDate": c.next_session_date,
        "attendanceAdherence": c.attendance_adherence,
        "completedWorkoutsCount": c.completed_workouts_count,
        "needsFollowUp": c.needs_follow_up,
        "followUpReason": c.follow_up_reason,
        "healthConsentGiven": c.health_consent_given,
        "assignedTrainerId": c.assigned_trainer_id,
        "assignedTrainerName": c.assigned_trainer_name,
        "coachingNotes": json.loads(c.coaching_notes_json or "[]"),
    }


def serialize_trainer_session(s: TrainerSession) -> dict:
    return {
        "id": s.id,
        "title": s.title,
        "type": s.type,
        "focusTags": json.loads(s.focus_tags_json) if s.focus_tags_json else [],
        "date": s.date,
        "startTime": s.start_time,
        "endTime": s.end_time,
        "durationMinutes": s.duration_minutes,
        "location": s.location,
        "trainerId": s.trainer_id,
        "trainerName": s.trainer_name,
        "clientId": s.client_id,
        "clientName": s.client_name,
        "clientMemberNumber": s.client_member_number,
        "clientGoal": s.client_goal,
        "roster": json.loads(s.roster_json) if s.roster_json else None,
        "bookingStatus": s.booking_status,
        "attendanceStatus": s.attendance_status,
        "notes": s.notes,
    }


def serialize_assessment(a: Assessment) -> dict:
    return {
        "id": a.id,
        "clientId": a.client_id,
        "clientName": a.client_name,
        "clientMemberNumber": a.client_member_number,
        "trainerId": a.trainer_id,
        "trainerName": a.trainer_name,
        "date": a.date,
        "type": a.type,
        "metrics": json.loads(a.metrics_json),
        "observations": a.observations,
        "memberVisibleSummary": a.member_visible_summary,
        "privateTrainerNotes": a.private_trainer_notes,
        "nextReviewDate": a.next_review_date,
        "consentStatus": a.consent_status,
    }


@router.get("/bootstrap")
def get_trainer_bootstrap(
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    clients = (
        db.query(TrainerClient)
        .filter(TrainerClient.assigned_trainer_id == current_user.id)
        .all()
    )
    client_ids = [c.id for c in clients]

    if client_ids:
        sessions = (
            db.query(TrainerSession)
            .filter(
                or_(
                    TrainerSession.trainer_id == current_user.id,
                    (TrainerSession.client_id.in_(client_ids)) & (TrainerSession.type == "Group Class"),
                )
            )
            .order_by(TrainerSession.date.asc(), TrainerSession.start_time.asc())
            .all()
        )
    else:
        sessions = (
            db.query(TrainerSession)
            .filter(TrainerSession.trainer_id == current_user.id)
            .order_by(TrainerSession.date.asc(), TrainerSession.start_time.asc())
            .all()
        )
    plans = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.trainer_id == current_user.id)
        .order_by(WorkoutPlan.version.desc())
        .all()
    )
    status_order = {"Active": 0, "Draft": 1, "Archived": 2}
    plans.sort(key=lambda p: (status_order.get(p.status, 3), -(p.version or 0)))
    assessments = (
        db.query(Assessment)
        .filter(Assessment.trainer_id == current_user.id)
        .order_by(Assessment.created_at.desc())
        .all()
    )
    followups = (
        db.query(FollowUpTask)
        .filter(FollowUpTask.trainer_id == current_user.id)
        .all()
    )
    if client_ids:
        requests = (
            db.query(ServiceRequest)
            .filter(
                ServiceRequest.type == "Health Checkup",
                ServiceRequest.user_id.in_(client_ids),
            )
            .order_by(ServiceRequest.created_at.desc())
            .all()
        )
        history_rows = (
            db.query(WorkoutHistory)
            .filter(WorkoutHistory.user_id.in_(client_ids))
            .order_by(WorkoutHistory.created_at.desc())
            .all()
        )
    else:
        requests = []
        history_rows = []

    client_workout_history: dict[str, list[dict]] = {cid: [] for cid in client_ids}
    for h in history_rows:
        client_workout_history.setdefault(h.user_id, []).append(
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
        )

    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    return {
        "clients": [serialize_trainer_client(c) for c in clients],
        "sessions": [serialize_trainer_session(s) for s in sessions],
        "plans": [serialize_plan(p) for p in plans],
        "assessments": [serialize_assessment(a) for a in assessments],
        "followUps": [serialize_followup(f) for f in followups],
        "serviceRequests": [serialize_request(r) for r in requests],
        "clientWorkoutHistory": client_workout_history,
        "notifications": [serialize_notification(n) for n in notifications],
    }


class CoachingNotePayload(BaseModel):
    text: str
    isPrivate: bool = False


@router.post("/clients/{client_id}/notes", status_code=201)
def add_coaching_note(
    client_id: str,
    body: CoachingNotePayload,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    client = db.query(TrainerClient).filter(TrainerClient.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found.")
    if client.assigned_trainer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Client is not assigned to you.")

    notes = json.loads(client.coaching_notes_json or "[]")
    new_note = {
        "id": f"note-{secrets.token_hex(4)}",
        "authorName": current_user.name,
        "timestamp": datetime.now().strftime("%b %d, %Y, %I:%M %p"),
        "text": body.text.strip(),
        "isPrivate": body.isPrivate,
    }
    notes.insert(0, new_note)
    client.coaching_notes_json = json.dumps(notes)

    if not body.isPrivate:
        user_exists = db.query(User).filter(User.id == client.id).first()
        if user_exists:
            db.add(
                Notification(
                    id=f"notif-{secrets.token_hex(5)}",
                    user_id=client.id,
                    title=f"New Coaching Note from {current_user.name}",
                    message=body.text.strip()[:160],
                    category="workout",
                    timestamp="Just now",
                    read=False,
                    action_url="/portal/client/dashboard",
                )
            )

    db.commit()
    return {"note": new_note}


class AttendancePayload(BaseModel):
    status: str


@router.patch("/sessions/{session_id}/attendance")
def update_session_attendance(
    session_id: str,
    body: AttendancePayload,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    sess = (
        db.query(TrainerSession)
        .filter(TrainerSession.id == session_id, TrainerSession.trainer_id == current_user.id)
        .first()
    )
    if not sess:
        raise HTTPException(status_code=404, detail="Session not found.")
    prev_status = sess.attendance_status
    sess.attendance_status = body.status

    if body.status == "Attended" and prev_status != "Attended" and sess.client_id:
        user_exists = db.query(User).filter(User.id == sess.client_id).first()
        if user_exists:
            db.add(
                AttendanceRecord(
                    id=f"att-{secrets.token_hex(4)}",
                    user_id=sess.client_id,
                    date=datetime.now().strftime("%b %d, %Y"),
                    time=sess.start_time,
                    type="PT Session" if "Personal" in sess.type else sess.type,
                    location=sess.location,
                    status="Attended",
                )
            )
        om = db.query(OwnerMember).filter(OwnerMember.id == sess.client_id).first()
        if om:
            om.attendance_count_this_month = (om.attendance_count_this_month or 0) + 1
        tc = db.query(TrainerClient).filter(TrainerClient.id == sess.client_id).first()
        if tc:
            tc.last_session_date = "Today"

    db.commit()
    return {"session": serialize_trainer_session(sess)}


@router.post("/sessions", status_code=201)
def create_session(
    body: dict[str, Any],
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    sess = TrainerSession(
        id=f"sess-{secrets.token_hex(4)}",
        title=body.get("title", "Training Session"),
        type=body.get("type", "Personal Training"),
        focus_tags_json=json.dumps(body.get("focusTags", [])),
        date=body.get("date", datetime.now().strftime("%Y-%m-%d")),
        start_time=body.get("startTime", "09:00"),
        end_time=body.get("endTime", "10:00"),
        duration_minutes=int(body.get("durationMinutes", 60)),
        location=body.get("location", "Main Floor"),
        trainer_id=current_user.id,
        trainer_name=current_user.name,
        client_id=body.get("clientId"),
        client_name=body.get("clientName"),
        client_member_number=body.get("clientMemberNumber"),
        client_goal=body.get("clientGoal"),
        booking_status=body.get("bookingStatus", "Confirmed"),
        attendance_status=body.get("attendanceStatus", "Pending"),
        notes=body.get("notes"),
    )
    db.add(sess)
    _create_client_booking_for_session(db, sess)
    db.commit()
    return {"session": serialize_trainer_session(sess)}


@router.post("/plans", status_code=201)
def save_workout_plan(
    body: dict[str, Any],
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    plan_id = body.get("id") or f"plan-{secrets.token_hex(4)}"
    existing = db.query(WorkoutPlan).filter(WorkoutPlan.id == plan_id).first()

    target_client_id = (body.get("clientUserId") or "").strip()
    target_client_name = body.get("clientName") or ("Template Library" if not target_client_id else "Member")
    target_client_member_number = body.get("clientMemberNumber") or ""

    client_row = None
    if target_client_id:
        client_row = db.query(TrainerClient).filter(TrainerClient.id == target_client_id).first()
        if client_row:
            target_client_name = client_row.name
            target_client_member_number = client_row.member_number

    target_status = body.get("status", existing.status if existing else "Draft")

    # Ensure newly published active plan supersedes any prior Active plan for this client
    next_version = int(body.get("version", existing.version if existing else 1))
    if target_status == "Active" and target_client_id:
        prior_active = (
            db.query(WorkoutPlan)
            .filter(
                WorkoutPlan.client_user_id == target_client_id,
                WorkoutPlan.status == "Active",
                WorkoutPlan.id != plan_id,
            )
            .all()
        )
        for p in prior_active:
            p.status = "Archived"
            if (p.version or 1) >= next_version:
                next_version = (p.version or 1) + 1

    if existing:
        existing.version = next_version
        existing.name = body.get("name", existing.name)
        existing.description = body.get("description", existing.description)
        existing.coaching_objective = body.get("coachingObjective")
        existing.fitness_goal = body.get("fitnessGoal")
        existing.difficulty = body.get("difficulty", "Intermediate")
        existing.training_frequency = body.get("trainingFrequency", existing.training_frequency)
        existing.client_user_id = target_client_id
        existing.client_member_number = target_client_member_number
        existing.client_name = target_client_name
        existing.duration_weeks = int(body.get("durationWeeks", existing.duration_weeks))
        existing.weekly_split_name = body.get("weeklySplitName", existing.weekly_split_name)
        if body.get("startDate"):
            existing.start_date = body["startDate"]
        if body.get("endDate"):
            existing.end_date = body["endDate"]
        existing.status = target_status
        existing.days_json = json.dumps(body.get("days", []))
        existing.phases_json = json.dumps(body["phases"]) if body.get("phases") else None
        existing.updated_at = datetime.now().strftime("%b %d, %Y")
        plan = existing
    else:
        plan = WorkoutPlan(
            id=plan_id,
            version=next_version,
            name=body.get("name", "Custom Training Plan"),
            description=body.get("description", ""),
            coaching_objective=body.get("coachingObjective"),
            fitness_goal=body.get("fitnessGoal"),
            difficulty=body.get("difficulty", "Intermediate"),
            training_frequency=body.get("trainingFrequency"),
            client_user_id=target_client_id,
            client_member_number=target_client_member_number,
            client_name=target_client_name,
            trainer_id=current_user.id,
            trainer_name=current_user.name,
            duration_weeks=int(body.get("durationWeeks", 8)),
            current_week=int(body.get("currentWeek", 1)),
            weekly_split_name=body.get("weeklySplitName", "Custom Split"),
            start_date=body.get("startDate", datetime.now().strftime("%Y-%m-%d")),
            end_date=body.get("endDate", datetime.now().strftime("%Y-%m-%d")),
            status=target_status,
            days_json=json.dumps(body.get("days", [])),
            phases_json=json.dumps(body["phases"]) if body.get("phases") else None,
            assigned_at=datetime.now().strftime("%b %d, %Y"),
            updated_at=datetime.now().strftime("%b %d, %Y"),
        )
        db.add(plan)

    if plan.status == "Active" and plan.client_user_id:
        if client_row:
            client_row.current_plan_id = plan.id
            client_row.current_plan_name = plan.name
            client_row.plan_status = "Active"
        _sync_day1_workout_execution(db, plan.client_user_id, plan)
        user_exists = db.query(User).filter(User.id == plan.client_user_id).first()
        if user_exists:
            db.add(
                Notification(
                    id=f"notif-{secrets.token_hex(5)}",
                    user_id=plan.client_user_id,
                    title="New Workout Plan Assigned",
                    message=f"{current_user.name} published and assigned \"{plan.name}\" to your My Fitness workspace.",
                    category="workout",
                    timestamp="Just now",
                    read=False,
                    action_url="/portal/client/fitness",
                )
            )

    db.commit()
    return {"plan": serialize_plan(plan)}


@router.delete("/plans/{plan_id}")
def delete_workout_plan(
    plan_id: str,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    plan = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.id == plan_id, WorkoutPlan.trainer_id == current_user.id)
        .first()
    )
    if plan:
        db.delete(plan)
        db.commit()
    return {"ok": True}


class AssignPlanPayload(BaseModel):
    clientId: str
    startDate: str
    endDate: str


@router.post("/plans/{plan_id}/assign")
def assign_plan_to_client(
    plan_id: str,
    body: AssignPlanPayload,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    source = db.query(WorkoutPlan).filter(WorkoutPlan.id == plan_id).first()
    client = db.query(TrainerClient).filter(TrainerClient.id == body.clientId).first()
    if not source or not client:
        raise HTTPException(status_code=404, detail="Plan or client not found.")

    # Deactivate any prior Active plans for this client so the new plan becomes authoritative
    prior_active = (
        db.query(WorkoutPlan)
        .filter(WorkoutPlan.client_user_id == client.id, WorkoutPlan.status == "Active")
        .all()
    )
    max_version = source.version or 1
    for p in prior_active:
        p.status = "Archived"
        if (p.version or 1) >= max_version:
            max_version = p.version or 1

    assigned_id = f"plan-{client.member_number.lower()}-{secrets.token_hex(2)}"
    assigned_plan = WorkoutPlan(
        id=assigned_id,
        version=max_version + 1,
        name=source.name,
        description=source.description,
        coaching_objective=source.coaching_objective,
        fitness_goal=source.fitness_goal,
        difficulty=source.difficulty,
        training_frequency=source.training_frequency,
        client_user_id=client.id,
        client_member_number=client.member_number,
        client_name=client.name,
        trainer_id=current_user.id,
        trainer_name=current_user.name,
        duration_weeks=source.duration_weeks,
        current_week=1,
        weekly_split_name=source.weekly_split_name,
        start_date=body.startDate,
        end_date=body.endDate,
        status="Active",
        days_json=source.days_json,
        phases_json=source.phases_json,
        assigned_at=datetime.now().strftime("%b %d, %Y"),
        updated_at=datetime.now().strftime("%b %d, %Y"),
    )
    db.add(assigned_plan)

    # Cross-portal sync: update TrainerClient & client's active WorkoutExecution + Notification
    client.current_plan_id = assigned_id
    client.current_plan_name = source.name
    client.plan_status = "Active"

    _sync_day1_workout_execution(db, client.id, assigned_plan)

    user_exists = db.query(User).filter(User.id == client.id).first()
    if user_exists:
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=client.id,
                title="New Workout Plan Assigned",
                message=f"{current_user.name} assigned {source.name} to your My Fitness workspace.",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/fitness",
            )
        )
    db.commit()
    return {"plan": serialize_plan(assigned_plan)}


@router.post("/assessments", status_code=201)
def record_assessment(
    body: dict[str, Any],
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    client_id = body.get("clientId", "")
    enriched_metrics = enrich_metrics_with_benchmarks(db, client_id, body.get("metrics", []))
    asmt = Assessment(
        id=f"asmt-{secrets.token_hex(4)}",
        client_id=client_id,
        client_name=body.get("clientName", "Member"),
        client_member_number=body.get("clientMemberNumber", ""),
        trainer_id=current_user.id,
        trainer_name=current_user.name,
        date=body.get("date", datetime.now().strftime("%Y-%m-%d")),
        type=body.get("type", "General Fitness"),
        metrics_json=json.dumps(enriched_metrics),
        observations=body.get("observations", ""),
        member_visible_summary=body.get("memberVisibleSummary", ""),
        private_trainer_notes=body.get("privateTrainerNotes", ""),
        next_review_date=body.get("nextReviewDate"),
    )
    db.add(asmt)

    # Mark linked Health Checkup request Completed if provided (or latest open in-person checkup)
    request_id = body.get("requestId")
    linked_req = None
    if request_id:
        linked_req = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    elif client_id:
        open_reqs = (
            db.query(ServiceRequest)
            .filter(
                ServiceRequest.user_id == client_id,
                ServiceRequest.type == "Health Checkup",
                ServiceRequest.status.in_(["Submitted", "Scheduled", "Under Review"]),
            )
            .order_by(ServiceRequest.created_at.desc())
            .all()
        )
        for r in open_reqs:
            r_details = json.loads(r.details_json or "{}")
            if r_details.get("Assessment Protocol") != "Weekly Health Checkup":
                linked_req = r
                break
    if linked_req:
        linked_req.status = "Completed"
        if body.get("memberVisibleSummary"):
            linked_req.staff_notes_visible_to_member = body["memberVisibleSummary"]

    user_exists = db.query(User).filter(User.id == client_id).first()
    if user_exists:
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=client_id,
                title=f"Assessment Recorded: {asmt.type}",
                message=asmt.member_visible_summary or f"{current_user.name} logged your {asmt.type} assessment results.",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/member-services",
            )
        )

    db.commit()
    return {
        "assessment": serialize_assessment(asmt),
        "updatedRequest": serialize_request(linked_req) if linked_req else None,
    }


class CheckupDispatchPayload(BaseModel):
    clientId: str
    clientName: str
    memberNumber: str
    coachNotes: str | None = None
    checkupCycle: str | None = None


@router.post("/checkups/request", status_code=201)
def dispatch_weekly_checkup(
    body: CheckupDispatchPayload,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    cycle_label = (body.checkupCycle or "Weekly Health & Recovery Checkup — Week 4").strip()
    req = ServiceRequest(
        id=f"req-chk-{secrets.token_hex(4)}",
        user_id=body.clientId,
        type="Health Checkup",
        subject=cycle_label,
        status="Scheduled",
        created_at_label=datetime.now().strftime("%b %d, %Y"),
        details_json=json.dumps({
            "Client ID": body.clientId,
            "Client Name": body.clientName,
            "Member Number": body.memberNumber,
            "Assessment Protocol": "Weekly Health Checkup",
            "Requested By": current_user.name,
            "Coach Instructions": body.coachNotes or "Please submit your weekly weight, energy, sleep, and soreness.",
            "Form Status": "Pending Client Submission",
            "Cycle": cycle_label,
        }),
        staff_notes_visible_to_member=body.coachNotes or f"Weekly checkup dispatched by {current_user.name}.",
    )
    db.add(req)
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id=body.clientId,
            title="Weekly Health Checkup Form Sent",
            message=f"{current_user.name} requested your Weekly Health Checkup.",
            category="workout",
            timestamp="Just now",
            read=False,
            action_url="/portal/client/dashboard",
        )
    )
    db.commit()
    return {"request": serialize_request(req)}


@router.post("/sessions/batch", status_code=201)
def create_batch_sessions(
    body: dict[str, Any],
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    items = body.get("sessions", [])
    created = []
    for item in items:
        sess = TrainerSession(
            id=f"sess-{secrets.token_hex(4)}",
            title=item.get("title", "Training Session"),
            type=item.get("type", "Personal Training"),
            focus_tags_json=json.dumps(item.get("focusTags", [])),
            date=item.get("date", datetime.now().strftime("%Y-%m-%d")),
            start_time=item.get("startTime", "09:00"),
            end_time=item.get("endTime", "10:00"),
            duration_minutes=int(item.get("durationMinutes", 60)),
            location=item.get("location", "Main Floor"),
            trainer_id=current_user.id,
            trainer_name=current_user.name,
            client_id=item.get("clientId"),
            client_name=item.get("clientName"),
            client_member_number=item.get("clientMemberNumber"),
            client_goal=item.get("clientGoal"),
            booking_status=item.get("bookingStatus", "Confirmed"),
            attendance_status=item.get("attendanceStatus", "Pending"),
            notes=item.get("notes"),
        )
        db.add(sess)
        _create_client_booking_for_session(db, sess)
        created.append(sess)
    db.commit()
    return {"sessions": [serialize_trainer_session(s) for s in created]}


class TrainerRequestStatusPayload(BaseModel):
    status: str
    staffNotes: str | None = None


def _extract_metrics_from_request_details(details: dict[str, Any]) -> list[dict[str, str]]:
    metrics: list[dict[str, str]] = []
    field_specs = [
        ("Height", ["Height"], ""),
        ("Body Weight", ["Weight", "Current Weight", "Body Weight"], ""),
        ("Primary Goal", ["Primary Fitness Goal", "Fitness Goal"], "Goal"),
        ("Activity Level", ["Activity Level"], "Level"),
        ("Weekly Frequency", ["Weekly Frequency"], "Schedule"),
        ("Energy Level", ["Energy Level"], "/10"),
        ("Sleep Quality", ["Sleep Quality"], "/10"),
        ("Soreness / Pain", ["Injury / Pain Status", "Muscle Soreness"], "Status"),
    ]
    for label, keys, default_unit in field_specs:
        raw_val = None
        for k in keys:
            val = details.get(k)
            if val is not None and str(val).strip() and str(val).strip().lower() not in ("none provided", "n/a"):
                raw_val = str(val).strip()
                break
        if not raw_val:
            continue
        value = raw_val
        unit = default_unit
        if not unit:
            parts = raw_val.split()
            if len(parts) == 2 and any(ch.isdigit() for ch in parts[0]):
                value, unit = parts[0], parts[1]
            else:
                unit = "Recorded"
        metrics.append({"name": label, "value": value, "unit": unit})

    if not metrics:
        metrics.append({"name": "Screening Status", "value": "Completed", "unit": "Verified"})
    return metrics


def _sync_assessment_for_completed_request(
    db: Session,
    req: ServiceRequest,
    current_user: User,
    staff_notes: str | None = None,
) -> Assessment:
    auto_id = f"asmt-req-{req.id}"
    existing = db.query(Assessment).filter(Assessment.id == auto_id).first()
    if not existing:
        # Also check if trainer already logged a protocol assessment linked to this request
        existing = (
            db.query(Assessment)
            .filter(
                Assessment.client_id == req.user_id,
                Assessment.observations.contains(f"#{req.id}"),
            )
            .first()
        )
    if existing:
        if staff_notes and existing.id == auto_id:
            existing.member_visible_summary = staff_notes
        return existing

    details = json.loads(req.details_json or "{}")
    client_row = db.query(TrainerClient).filter(TrainerClient.id == req.user_id).first()
    user_row = db.query(User).filter(User.id == req.user_id).first()

    client_name = (
        (client_row.name if client_row else None)
        or (user_row.name if user_row else None)
        or details.get("Client Name")
        or "FitClub Member"
    )
    client_member_number = (
        (client_row.member_number if client_row else None)
        or (user_row.member_number if user_row else None)
        or details.get("Member Number")
        or "FC-00000"
    )

    if details.get("Assessment Protocol") == "Weekly Health Checkup":
        asmt_type = "Weekly Health Checkup"
    else:
        asmt_type = details.get("Assessment Type") or "Health Checkup"

    injury = details.get("Injury / Pain Status") or details.get("Injuries / Limitations") or "None reported"
    goal = details.get("Primary Fitness Goal") or details.get("Fitness Goal") or "General Fitness"
    extra_notes = details.get("Additional Notes")
    obs_parts = [
        f"Completed incoming health checkup #{req.id} ({req.subject}).",
        f"Goal: {goal}.",
        f"Injury / Pain Status: {injury}.",
    ]
    if extra_notes and str(extra_notes).strip().lower() not in ("none", "none provided"):
        obs_parts.append(f"Client Notes: {extra_notes}.")
    if staff_notes:
        obs_parts.append(f"Coach Note: {staff_notes}")

    summary = (
        staff_notes
        or f"{asmt_type} completed and verified by {current_user.name}. Your intake profile and baseline metrics have been logged to your official assessment history."
    )

    raw_metrics = _extract_metrics_from_request_details(details)
    enriched_metrics = enrich_metrics_with_benchmarks(
        db, req.user_id, raw_metrics, exclude_assessment_id=auto_id
    )
    asmt = Assessment(
        id=auto_id,
        client_id=req.user_id,
        client_name=client_name,
        client_member_number=client_member_number,
        trainer_id=current_user.id,
        trainer_name=current_user.name,
        date=datetime.now().strftime("%Y-%m-%d"),
        type=asmt_type,
        metrics_json=json.dumps(enriched_metrics),
        observations=" ".join(obs_parts),
        member_visible_summary=summary,
        private_trainer_notes=f"Auto-logged upon marking Incoming Health Checkup #{req.id} as Completed.",
        next_review_date=None,
        consent_status="Consented & Verified",
    )
    db.add(asmt)
    return asmt


@router.patch("/requests/{request_id}")
def update_request_status(
    request_id: str,
    body: TrainerRequestStatusPayload,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    req = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Service request not found.")
    req.status = body.status
    if body.staffNotes:
        req.staff_notes_visible_to_member = body.staffNotes

    synced_assessment: Assessment | None = None
    removed_assessment_id: str | None = None

    if req.type == "Health Checkup":
        if body.status == "Completed":
            synced_assessment = _sync_assessment_for_completed_request(
                db, req, current_user, body.staffNotes
            )
        else:
            auto_id = f"asmt-req-{req.id}"
            existing_auto = db.query(Assessment).filter(Assessment.id == auto_id).first()
            if existing_auto:
                db.delete(existing_auto)
                removed_assessment_id = auto_id

    user_exists = db.query(User).filter(User.id == req.user_id).first()
    if user_exists:
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=req.user_id,
                title=f"Assessment {body.status}: {req.subject}",
                message=body.staffNotes or f"{current_user.name} updated your assessment request status to {body.status}.",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/member-services",
            )
        )
    db.commit()
    return {
        "request": serialize_request(req),
        "assessment": serialize_assessment(synced_assessment) if synced_assessment else None,
        "removedAssessmentId": removed_assessment_id,
    }


@router.post("/followups", status_code=201)
def create_followup(
    body: dict[str, Any],
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    task = FollowUpTask(
        id=f"tsk-{secrets.token_hex(4)}",
        trainer_id=current_user.id,
        client_id=body.get("clientId", ""),
        client_name=body.get("clientName", ""),
        client_member_number=body.get("clientMemberNumber", ""),
        title=body.get("title", "Follow-up"),
        description=body.get("description", ""),
        due_date=body.get("dueDate", "Today"),
        priority=body.get("priority", "Normal"),
        status="Open",
        category=body.get("category", "Check-in"),
        created_at_label=datetime.now().strftime("%b %d, %Y"),
    )
    db.add(task)
    db.commit()
    return {"ok": True, "id": task.id, "task": serialize_followup(task)}


@router.patch("/followups/{task_id}/toggle")
def toggle_followup(
    task_id: str,
    current_user: User = Depends(require_role("TRAINER")),
    db: Session = Depends(get_db),
):
    task = (
        db.query(FollowUpTask)
        .filter(FollowUpTask.id == task_id, FollowUpTask.trainer_id == current_user.id)
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    task.status = "Completed" if task.status == "Open" else "Open"
    task.completed_at = datetime.now().strftime("%b %d, %Y") if task.status == "Completed" else None
    db.commit()
    return {"ok": True, "status": task.status, "task": serialize_followup(task)}
