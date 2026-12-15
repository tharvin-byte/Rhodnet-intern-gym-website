import json
import random
import secrets
from datetime import datetime, timedelta
from typing import Any
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..auth_utils import require_role
from ..database import get_db
from ..models import (
    AttendanceRecord,
    Booking,
    Branch,
    ClassSession,
    Equipment,
    Expense,
    IssueTicket,
    Lead,
    Membership,
    MembershipPlan,
    Notification,
    OwnerMember,
    PaymentReceipt,
    ServiceRequest,
    StaffMember,
    TrainerClient,
    User,
)
from ..seed import hash_password
from .client import serialize_request, serialize_ticket
from .notifications import serialize_notification

router = APIRouter(prefix="/api/owner", tags=["Owner Portal"])


def serialize_branch(b: Branch) -> dict:
    return {
        "id": b.id,
        "name": b.name,
        "code": b.code,
        "address": b.address,
        "city": b.city,
        "phone": b.phone,
        "managerName": b.manager_name,
        "activeMembersCount": b.active_members_count,
        "monthlyRevenue": b.monthly_revenue,
        "openTicketsCount": b.open_tickets_count,
        "capacity": b.capacity,
        "operatingHours": b.operating_hours,
        "status": b.status,
    }


def serialize_staff(s: StaffMember) -> dict:
    return {
        "id": s.id,
        "name": s.name,
        "email": s.email,
        "phone": s.phone,
        "role": s.role,
        "branchId": s.branch_id,
        "branchName": s.branch_name,
        "status": s.status,
        "assignedClientsCount": s.assigned_clients_count,
        "weeklyHours": s.weekly_hours,
        "specialization": s.specialization,
        "joinedDate": s.joined_date,
    }


def serialize_member(m: OwnerMember) -> dict:
    return {
        "id": m.id,
        "memberNumber": m.member_number,
        "name": m.name,
        "email": m.email,
        "phone": m.phone,
        "branchId": m.branch_id,
        "branchName": m.branch_name,
        "planName": m.plan_name,
        "planTier": m.plan_tier,
        "status": m.status,
        "assignedTrainerId": m.assigned_trainer_id,
        "assignedTrainerName": m.assigned_trainer_name,
        "expiryDate": m.expiry_date,
        "renewalDue": m.renewal_due,
        "monthlyRate": m.monthly_rate,
        "joinedDate": m.joined_date,
        "attendanceCountThisMonth": m.attendance_count_this_month,
        "completedWorkoutsCount": m.completed_workouts_count,
    }


def serialize_lead(l: Lead) -> dict:
    return {
        "id": l.id,
        "name": l.name,
        "email": l.email,
        "phone": l.phone or "",
        "branchId": l.branch_id,
        "branchName": l.branch_name,
        "interestedPlan": l.interested_plan,
        "source": l.source,
        "stage": l.stage,
        "assignedStaffName": l.assigned_staff_name,
        "assignedStaffId": l.assigned_staff_id,
        "trialDate": l.trial_date,
        "notes": l.notes,
        "lostReason": l.lost_reason,
        "createdAt": l.created_at.strftime("%Y-%m-%d") if l.created_at else "",
        "nextFollowUpDate": l.next_follow_up_date,
    }


def serialize_expense(e: Expense) -> dict:
    return {
        "id": e.id,
        "branchId": e.branch_id,
        "branchName": e.branch_name,
        "category": e.category,
        "vendor": e.vendor,
        "amount": e.amount,
        "date": e.date,
        "status": e.status,
        "description": e.description,
        "receiptNumber": e.receipt_number,
    }


def serialize_equipment(eq: Equipment) -> dict:
    return {
        "id": eq.id,
        "qrCode": eq.qr_code,
        "name": eq.name,
        "category": eq.category,
        "branchId": eq.branch_id,
        "branchName": eq.branch_name,
        "location": eq.location,
        "condition": eq.condition,
        "purchaseDate": eq.purchase_date,
        "lastInspectionDate": eq.last_inspection_date,
        "nextServiceDate": eq.next_service_date,
        "openIssuesCount": eq.open_issues_count,
    }


def serialize_plan_config(p: MembershipPlan, member_count: int) -> dict:
    return {
        "id": p.id,
        "name": p.name,
        "tier": p.tier,
        "monthlyRate": p.monthly_rate,
        "quarterlyRate": p.quarterly_rate,
        "annualRate": p.annual_rate,
        "description": p.description,
        "benefits": json.loads(p.benefits_json or "[]"),
        "eligibleBranches": json.loads(p.eligible_branches_json or '["all"]'),
        "ptSessionsIncluded": p.pt_sessions_included,
        "recoverySessionsIncluded": p.recovery_sessions_included,
        "guestPassesPerMonth": p.guest_passes_per_month,
        "isActive": p.is_active,
        "memberCount": member_count,
    }


def serialize_owner_class(c: ClassSession, enrolled_members: list[dict] | None = None) -> dict:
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
        "enrolledMembers": enrolled_members or [],
    }


def _resolve_trainer(db: Session, trainer_id: str | None, trainer_name: str | None) -> tuple[str | None, str | None]:
    """Resolves canonical trainer (StaffMember.id == User.id) and clean trainer name."""
    if trainer_id:
        st = db.query(StaffMember).filter(StaffMember.id == trainer_id).first()
        if st:
            return st.id, st.name
        usr = db.query(User).filter(User.id == trainer_id, User.role == "TRAINER").first()
        if usr:
            return usr.id, usr.name

    if trainer_name:
        clean_name = trainer_name.split("(")[0].strip()
        trainers = db.query(StaffMember).filter(StaffMember.role == "Trainer").all()
        for t in trainers:
            if t.name.lower() == clean_name.lower() or clean_name.lower() in t.name.lower() or t.name.lower() in clean_name.lower():
                return t.id, t.name
        users = db.query(User).filter(User.role == "TRAINER").all()
        for u in users:
            if u.name.lower() == clean_name.lower() or clean_name.lower() in u.name.lower() or u.name.lower() in clean_name.lower():
                return u.id, u.name
        return trainer_id, clean_name

    return trainer_id, trainer_name


def _recalculate_trainer_client_counts(db: Session):
    trainers = db.query(StaffMember).filter(StaffMember.role == "Trainer").all()
    members = db.query(OwnerMember).all()
    counts: dict[str, int] = {}
    for m in members:
        if m.assigned_trainer_id:
            counts[m.assigned_trainer_id] = counts.get(m.assigned_trainer_id, 0) + 1
    for t in trainers:
        t.assigned_clients_count = counts.get(t.id, 0)


def _assign_member_to_trainer(
    db: Session,
    member_id: str,
    raw_trainer_id: str | None,
    raw_trainer_name: str | None,
    reason: str | None = None,
) -> tuple[str | None, str | None]:
    trainer_id, trainer_name = _resolve_trainer(db, raw_trainer_id, raw_trainer_name)
    if not trainer_name:
        return None, None

    member = db.query(OwnerMember).filter(OwnerMember.id == member_id).first()
    user = db.query(User).filter(User.id == member_id).first()
    tc = db.query(TrainerClient).filter(TrainerClient.id == member_id).first()

    old_trainer_id = (
        (user.assigned_trainer_id if user else None)
        or (member.assigned_trainer_id if member else None)
        or (tc.assigned_trainer_id if tc else None)
    )
    member_name = (member.name if member else None) or (user.name if user else "Member")
    member_number = (member.member_number if member else None) or (user.member_number if user else "")

    if member:
        if trainer_id:
            member.assigned_trainer_id = trainer_id
        member.assigned_trainer_name = trainer_name

    if user:
        if trainer_id:
            user.assigned_trainer_id = trainer_id
        user.assigned_trainer_name = trainer_name

    if tc:
        if trainer_id:
            tc.assigned_trainer_id = trainer_id
        tc.assigned_trainer_name = trainer_name
    elif trainer_id and (member or user):
        db.add(
            TrainerClient(
                id=member_id,
                member_number=member_number,
                name=member_name,
                email=(member.email if member else user.email),  # type: ignore[union-attr]
                avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80",
                goal="General Fitness & Strength",
                plan_status="Needs Review",
                last_session_date="New Transfer",
                next_session_date="Unscheduled",
                attendance_adherence=90,
                completed_workouts_count=member.completed_workouts_count if member else 0,
                needs_follow_up=True,
                follow_up_reason=reason or "Newly assigned via Owner Portal.",
                health_consent_given=True,
                assigned_trainer_id=trainer_id,
                assigned_trainer_name=trainer_name,
                coaching_notes_json=json.dumps([]),
            )
        )

    db.flush()
    _recalculate_trainer_client_counts(db)

    # Notify Client
    if user:
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=user.id,
                title=f"Coach Reassigned to {trainer_name}",
                message=f"Your primary coach is now {trainer_name}." + (f" Note: {reason}" if reason else ""),
                category="membership",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/dashboard",
            )
        )

    # Notify New Trainer
    if trainer_id and db.query(User).filter(User.id == trainer_id).first():
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=trainer_id,
                title=f"New Client Assigned: {member_name}",
                message=f"{member_name} ({member_number}) has been assigned to your coaching roster.",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/clients",
            )
        )

    # Notify Previous Trainer if reassigned away
    if old_trainer_id and old_trainer_id != trainer_id and db.query(User).filter(User.id == old_trainer_id).first():
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=old_trainer_id,
                title=f"Client Reassigned: {member_name}",
                message=f"{member_name} ({member_number}) was transferred to {trainer_name}.",
                category="service",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/clients",
            )
        )

    return trainer_id, trainer_name


def _provision_member_records(
    db: Session,
    *,
    name: str,
    email: str,
    phone: str,
    branch_id: str,
    branch_name: str,
    plan_name: str,
    plan_tier: str,
    monthly_rate: int,
    status: str = "Active",
    member_number: str | None = None,
    assigned_trainer_id: str | None = None,
    assigned_trainer_name: str | None = None,
    expiry_date: str | None = None,
    renewal_due: str | None = None,
    goal: str = "Strength & Conditioning",
) -> OwnerMember:
    clean_email = email.strip().lower()
    existing_user = db.query(User).filter(User.email == clean_email).first()
    member_id = existing_user.id if existing_user else f"usr-client-{secrets.token_hex(4)}"
    final_member_number = (
        existing_user.member_number
        if existing_user
        else (member_number or f"FC-{random.randint(10000, 99999)}")
    )

    resolved_tr_id, resolved_tr_name = _resolve_trainer(
        db,
        assigned_trainer_id or "tr-marcus",
        assigned_trainer_name or "Coach Marcus Vance",
    )
    resolved_tr_id = resolved_tr_id or "tr-marcus"
    resolved_tr_name = resolved_tr_name or "Coach Marcus Vance"

    today_iso = datetime.now().strftime("%Y-%m-%d")
    today_label = datetime.now().strftime("%b %d, %Y")
    final_expiry = expiry_date or (datetime.now() + timedelta(days=365)).strftime("%Y-%m-%d")
    final_renewal = renewal_due or (datetime.now() + timedelta(days=350)).strftime("%Y-%m-%d")

    matched_plan = (
        db.query(MembershipPlan)
        .filter(MembershipPlan.name.ilike(f"%{plan_name.split('(')[0].strip()}%"))
        .first()
    )
    plan_benefits = json.loads(matched_plan.benefits_json) if matched_plan else [
        "24/7 Unlimited Facility Access",
        "Digital Workout Logging & AI Concierge",
    ]
    membership_id = f"mem-{final_member_number.replace('FC-', '').lower()}"

    if not existing_user:
        user = User(
            id=member_id,
            email=clean_email,
            password_hash=hash_password("Password123!"),
            name=name.strip(),
            role="CLIENT",
            membership_id=membership_id,
            member_number=final_member_number,
            phone=phone,
            joined_date=today_label,
            is_activated=False,
            assigned_trainer_id=resolved_tr_id,
            assigned_trainer_name=resolved_tr_name,
            branch_id=branch_id,
        )
        db.add(user)
    else:
        existing_user.assigned_trainer_id = resolved_tr_id
        existing_user.assigned_trainer_name = resolved_tr_name
        existing_user.branch_id = branch_id

    existing_mem = db.query(Membership).filter(Membership.user_id == member_id).first()
    if not existing_mem:
        db.add(
            Membership(
                id=membership_id,
                member_number=final_member_number,
                user_id=member_id,
                plan_id=matched_plan.id if matched_plan else None,
                branch_id=branch_id,
                plan_name=plan_name,
                plan_tier=plan_tier,
                status=status,
                member_since=today_label,
                start_date=today_label,
                renewal_date=(datetime.now() + timedelta(days=365)).strftime("%b %d, %Y"),
                monthly_rate=f"${monthly_rate} / month",
                billing_cycle="Monthly Autopay",
                benefits_json=json.dumps(plan_benefits),
                access_restrictions="Full Keycard & Mobile QR Access.",
            )
        )

    existing_tc = db.query(TrainerClient).filter(TrainerClient.id == member_id).first()
    if not existing_tc:
        db.add(
            TrainerClient(
                id=member_id,
                member_number=final_member_number,
                name=name.strip(),
                email=clean_email,
                avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80",
                goal=goal,
                plan_status="Needs Review",
                last_session_date="Just Joined",
                next_session_date="Unscheduled",
                attendance_adherence=100,
                completed_workouts_count=0,
                needs_follow_up=True,
                follow_up_reason="New member onboarded from Executive Portal — schedule initial movement screen.",
                health_consent_given=True,
                assigned_trainer_id=resolved_tr_id,
                assigned_trainer_name=resolved_tr_name,
                coaching_notes_json=json.dumps([]),
            )
        )

    member = OwnerMember(
        id=member_id,
        member_number=final_member_number,
        name=name.strip(),
        email=clean_email,
        phone=phone,
        branch_id=branch_id,
        branch_name=branch_name,
        plan_name=plan_name,
        plan_tier=plan_tier,
        status=status,
        assigned_trainer_id=resolved_tr_id,
        assigned_trainer_name=resolved_tr_name,
        expiry_date=final_expiry,
        renewal_due=final_renewal,
        monthly_rate=monthly_rate,
        joined_date=today_iso,
        attendance_count_this_month=0,
        completed_workouts_count=0,
    )
    db.add(member)

    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if branch:
        branch.active_members_count = (branch.active_members_count or 0) + 1

    db.flush()
    _recalculate_trainer_client_counts(db)

    if db.query(User).filter(User.id == resolved_tr_id).first():
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=resolved_tr_id,
                title=f"New Athlete Added: {member.name}",
                message=f"{member.name} ({final_member_number}) enrolled in {plan_name} and was assigned to your roster.",
                category="workout",
                timestamp="Just now",
                read=False,
                action_url="/portal/trainer/clients",
            )
        )

    return member


@router.get("/bootstrap")
def get_owner_bootstrap(
    branchId: str = Query(default="all"),
    current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branches = db.query(Branch).all()
    branches_by_id = {b.id: b for b in branches}

    all_members = db.query(OwnerMember).all()
    plan_member_counts: dict[str, int] = {}
    for m in all_members:
        key = m.plan_name.lower()
        plan_member_counts[key] = plan_member_counts.get(key, 0) + 1

    staff_q = db.query(StaffMember)
    members_q = db.query(OwnerMember)
    leads_q = db.query(Lead)
    expenses_q = db.query(Expense)
    equipment_q = db.query(Equipment)
    classes_q = db.query(ClassSession)
    tickets_q = db.query(IssueTicket)

    if branchId != "all":
        staff_q = staff_q.filter(StaffMember.branch_id == branchId)
        members_q = members_q.filter(OwnerMember.branch_id == branchId)
        leads_q = leads_q.filter(Lead.branch_id == branchId)
        expenses_q = expenses_q.filter(Expense.branch_id == branchId)
        equipment_q = equipment_q.filter(Equipment.branch_id == branchId)
        classes_q = classes_q.filter(ClassSession.branch_id == branchId)
        tickets_q = tickets_q.filter(IssueTicket.branch_id == branchId)

    plans = db.query(MembershipPlan).all()
    users_by_id = {u.id: u for u in db.query(User).all()}

    requests = db.query(ServiceRequest).order_by(ServiceRequest.created_at.desc()).all()
    if branchId != "all":
        requests = [
            r
            for r in requests
            if (users_by_id.get(r.user_id) and users_by_id[r.user_id].branch_id == branchId)
        ]

    attendance = db.query(AttendanceRecord).order_by(AttendanceRecord.created_at.desc()).all()
    if branchId != "all":
        attendance = [
            a
            for a in attendance
            if (users_by_id.get(a.user_id) and users_by_id[a.user_id].branch_id == branchId)
        ]

    payments = db.query(PaymentReceipt).order_by(PaymentReceipt.created_at.desc()).all()
    if branchId != "all":
        payments = [
            p
            for p in payments
            if (users_by_id.get(p.user_id) and users_by_id[p.user_id].branch_id == branchId)
        ]

    class_bookings = (
        db.query(Booking)
        .filter(Booking.class_id.isnot(None), Booking.status != "Cancelled")
        .order_by(Booking.created_at.desc())
        .all()
    )
    enrolled_by_class: dict[str, list[dict]] = {}
    for bk in class_bookings:
        if not bk.class_id:
            continue
        u = users_by_id.get(bk.user_id)
        enrolled_by_class.setdefault(bk.class_id, []).append(
            {
                "bookingId": bk.id,
                "clientId": bk.user_id,
                "clientName": u.name if u else "FitClub Member",
                "memberNumber": u.member_number if u else "FC-00000",
                "status": bk.status,
            }
        )

    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    return {
        "branches": [serialize_branch(b) for b in branches],
        "staff": [serialize_staff(s) for s in staff_q.all()],
        "members": [serialize_member(m) for m in members_q.all()],
        "plans": [
            serialize_plan_config(
                p,
                plan_member_counts.get(p.name.lower(), 0)
                or sum(1 for m in all_members if p.tier.lower() == m.plan_tier.lower() and p.category == "membership"),
            )
            for p in plans
        ],
        "leads": [serialize_lead(l) for l in leads_q.order_by(Lead.created_at.desc()).all()],
        "expenses": [serialize_expense(e) for e in expenses_q.all()],
        "equipment": [serialize_equipment(eq) for eq in equipment_q.all()],
        "requests": [serialize_request(r) for r in requests],
        "tickets": [serialize_ticket(t) for t in tickets_q.order_by(IssueTicket.created_at.desc()).all()],
        "classes": [serialize_owner_class(c, enrolled_by_class.get(c.id, [])) for c in classes_q.all()],
        "attendance": [
            {
                "id": a.id,
                "memberName": users_by_id[a.user_id].name if a.user_id in users_by_id else "Member",
                "memberNumber": users_by_id[a.user_id].member_number if a.user_id in users_by_id else "FC-00000",
                "branchId": users_by_id[a.user_id].branch_id if a.user_id in users_by_id else "br-downtown",
                "branchName": (
                    branches_by_id[users_by_id[a.user_id].branch_id].name  # type: ignore[index]
                    if a.user_id in users_by_id and users_by_id[a.user_id].branch_id in branches_by_id
                    else "Downtown Metro Flagship"
                ),
                "date": a.date,
                "time": a.time,
                "type": a.type,
                "location": a.location,
                "status": a.status,
            }
            for a in attendance
        ],
        "transactions": [
            {
                "id": p.id,
                "invoiceNumber": p.invoice_number,
                "date": p.date,
                "memberName": users_by_id[p.user_id].name if p.user_id in users_by_id else "Member",
                "memberNumber": users_by_id[p.user_id].member_number if p.user_id in users_by_id else "FC-00000",
                "branchId": users_by_id[p.user_id].branch_id if p.user_id in users_by_id else "br-downtown",
                "branchName": (
                    branches_by_id[users_by_id[p.user_id].branch_id].name  # type: ignore[index]
                    if p.user_id in users_by_id and users_by_id[p.user_id].branch_id in branches_by_id
                    else "Downtown Metro Flagship"
                ),
                "description": p.description,
                "amount": float(str(p.amount).replace("$", "").replace(",", "").strip() or 0),
                "paymentMethod": p.payment_method,
                "status": p.status,
            }
            for p in payments
        ],
        "notifications": [serialize_notification(n) for n in notifications],
    }


@router.post("/staff", status_code=201)
def add_staff(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    role = body.get("role", "Trainer")
    clean_email = str(body.get("email", "")).strip().lower()
    name = str(body.get("name", "New Staff")).strip()
    branch_id = body.get("branchId", "br-downtown")
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    branch_name = body.get("branchName") or (branch.name if branch else "Downtown Metro Flagship")

    staff_id = f"tr-{secrets.token_hex(3)}" if role == "Trainer" else f"st-{secrets.token_hex(3)}"
    staff = StaffMember(
        id=staff_id,
        name=name,
        email=clean_email,
        phone=body.get("phone", ""),
        role=role,
        branch_id=branch_id,
        branch_name=branch_name,
        status=body.get("status", "On Duty"),
        assigned_clients_count=int(body.get("assignedClientsCount", 0)),
        weekly_hours=int(body.get("weeklyHours", 40)),
        specialization=body.get("specialization"),
        joined_date=datetime.now().strftime("%Y-%m-%d"),
    )
    db.add(staff)

    # If adding a Trainer, also provision a canonical TRAINER User account so they can sign in and receive clients
    if role == "Trainer" and clean_email and not db.query(User).filter(User.email == clean_email).first():
        db.add(
            User(
                id=staff_id,
                email=clean_email,
                password_hash=hash_password("Password123!"),
                name=name,
                role="TRAINER",
                member_number=f"TR-{random.randint(1000, 9999)}",
                phone=body.get("phone", ""),
                joined_date=datetime.now().strftime("%b %d, %Y"),
                is_activated=True,
                branch_id=branch_id,
            )
        )

    db.commit()
    return {"staff": serialize_staff(staff)}


class ReassignTrainerPayload(BaseModel):
    trainerId: str
    trainerName: str
    reason: str | None = None


@router.post("/members/{member_id}/reassign-trainer")
def reassign_trainer(
    member_id: str,
    body: ReassignTrainerPayload,
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    trainer_id, trainer_name = _assign_member_to_trainer(
        db,
        member_id,
        body.trainerId,
        body.trainerName,
        body.reason,
    )

    # Auto-resolve open Change Coach request for THIS member
    open_req = (
        db.query(ServiceRequest)
        .filter(
            ServiceRequest.user_id == member_id,
            ServiceRequest.type == "Change Coach",
            ServiceRequest.status == "Submitted",
        )
        .order_by(ServiceRequest.created_at.desc())
        .first()
    )
    if open_req:
        open_req.status = "Completed"
        open_req.staff_notes_visible_to_member = (
            f"Reassigned to {trainer_name or body.trainerName}. Reason: {body.reason or 'Executive reassignment'}"
        )

    db.commit()
    member = db.query(OwnerMember).filter(OwnerMember.id == member_id).first()
    return {
        "ok": True,
        "trainerId": trainer_id,
        "trainerName": trainer_name,
        "member": serialize_member(member) if member else None,
    }


@router.post("/expenses", status_code=201)
def add_expense(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branch_id = body.get("branchId", "br-downtown")
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    exp = Expense(
        id=f"exp-{secrets.token_hex(3)}",
        branch_id=branch_id,
        branch_name=body.get("branchName") or (branch.name if branch else "Downtown Metro Flagship"),
        category=body.get("category", "Maintenance & Repairs"),
        vendor=body.get("vendor", "Vendor"),
        amount=int(body.get("amount", 0)),
        date=body.get("date", datetime.now().strftime("%Y-%m-%d")),
        status=body.get("status", "Paid"),
        description=body.get("description", ""),
        receipt_number=body.get("receiptNumber"),
    )
    db.add(exp)
    db.commit()
    return {"ok": True, "id": exp.id, "expense": serialize_expense(exp)}


@router.post("/leads", status_code=201)
def add_lead(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branch_id = body.get("branchId", "br-downtown")
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    lead = Lead(
        id=f"lead-{secrets.token_hex(3)}",
        name=body.get("name", "Prospective Member"),
        email=str(body.get("email", "")).strip().lower(),
        phone=body.get("phone", ""),
        branch_id=branch_id,
        branch_name=body.get("branchName") or (branch.name if branch else "Downtown Metro Flagship"),
        interested_plan=body.get("interestedPlan", "Premium Plan"),
        source=body.get("source", "Walk-in"),
        stage=body.get("stage", "New Enquiry"),
        assigned_staff_name=body.get("assignedStaffName", "Coach Marcus Vance"),
        assigned_staff_id=body.get("assignedStaffId"),
        trial_date=body.get("trialDate"),
        notes=body.get("notes", ""),
        next_follow_up_date=body.get(
            "nextFollowUpDate", (datetime.now() + timedelta(days=1)).strftime("%Y-%m-%d")
        ),
    )
    db.add(lead)
    db.commit()
    return {"lead": serialize_lead(lead)}


@router.post("/leads/{lead_id}/convert")
def convert_lead(
    lead_id: str,
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found.")

    lead.stage = "Converted"
    plan_name = body.get("planName") or lead.interested_plan or "Premium Plan"
    matched_plan = (
        db.query(MembershipPlan)
        .filter(MembershipPlan.name.ilike(f"%{plan_name.split('(')[0].strip()}%"))
        .first()
    )
    if matched_plan:
        plan_name = matched_plan.name
        tier = matched_plan.tier
        monthly_rate = int(body.get("monthlyRate") or matched_plan.monthly_rate)
    else:
        tier = (
            "Elite"
            if "elite" in plan_name.lower()
            else "Premium"
            if "premium" in plan_name.lower()
            else "Specialized"
            if any(k in plan_name.lower() for k in ("specialized", "prenatal", "calisthenics", "aging", "competitive"))
            else "Basic"
        )
        monthly_rate = int(body.get("monthlyRate") or (189 if tier == "Elite" else 149 if tier == "Premium" else 79))

    member = _provision_member_records(
        db,
        name=lead.name,
        email=lead.email,
        phone=lead.phone or "",
        branch_id=lead.branch_id,
        branch_name=lead.branch_name,
        plan_name=plan_name,
        plan_tier=tier,
        monthly_rate=monthly_rate,
        assigned_trainer_id=lead.assigned_staff_id,
        assigned_trainer_name=lead.assigned_staff_name,
        goal=lead.goal or "Strength & Conditioning",
    )
    db.commit()
    return {"member": serialize_member(member), "lead": serialize_lead(lead)}


@router.post("/equipment", status_code=201)
def add_equipment(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branch_id = body.get("branchId", "br-downtown")
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    eq = Equipment(
        id=f"eq-{secrets.token_hex(3)}",
        qr_code=body.get("qrCode") or f"EQ-{random.randint(100, 999)}",
        name=body.get("name", "Equipment Unit"),
        category=body.get("category", "Free Weights"),
        branch_id=branch_id,
        branch_name=body.get("branchName") or (branch.name if branch else "Downtown Metro Flagship"),
        location=body.get("location", "Main Floor"),
        condition=body.get("condition", "Optimal"),
        purchase_date=body.get("purchaseDate", datetime.now().strftime("%Y-%m-%d")),
        last_inspection_date=body.get("lastInspectionDate", datetime.now().strftime("%Y-%m-%d")),
        next_service_date=body.get("nextServiceDate", datetime.now().strftime("%Y-%m-%d")),
        open_issues_count=int(body.get("openIssuesCount", 0)),
    )
    db.add(eq)
    db.commit()
    return {"ok": True, "id": eq.id, "equipment": serialize_equipment(eq)}


class TicketUpdatePayload(BaseModel):
    status: str
    staffNotes: str | None = None


@router.patch("/tickets/{ticket_id}")
def update_ticket(
    ticket_id: str,
    body: TicketUpdatePayload,
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    ticket = db.query(IssueTicket).filter(IssueTicket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found.")

    was_open = ticket.status not in ("Resolved", "Closed")
    now_closed = body.status in ("Resolved", "Closed")

    ticket.status = body.status
    if body.staffNotes:
        ticket.admin_notes = body.staffNotes
        ticket.staff_notes_visible_to_member = body.staffNotes

    # Decrement open issue counters when resolving/closing
    if was_open and now_closed:
        branch = db.query(Branch).filter(Branch.id == ticket.branch_id).first()
        if branch and (branch.open_tickets_count or 0) > 0:
            branch.open_tickets_count -= 1
        if ticket.qr_code:
            eq = db.query(Equipment).filter(Equipment.qr_code == ticket.qr_code).first()
            if eq and (eq.open_issues_count or 0) > 0:
                eq.open_issues_count -= 1
                if eq.open_issues_count == 0 and eq.condition == "Needs Maintenance":
                    eq.condition = "Optimal"

    if db.query(User).filter(User.id == ticket.user_id).first():
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=ticket.user_id,
                title=f"Facility Ticket {body.status}: {ticket.equipment_or_location}",
                message=body.staffNotes or f"Your report for {ticket.equipment_or_location} is now {body.status}.",
                category="service",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/member-services",
            )
        )

    db.commit()
    return {"ticket": serialize_ticket(ticket)}


class RequestActionPayload(BaseModel):
    action: str
    notes: str = ""


@router.patch("/requests/{request_id}")
def handle_request(
    request_id: str,
    body: RequestActionPayload,
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    req = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Request not found.")

    is_approved = body.action == "Approve"
    req.status = "Completed" if is_approved else "Declined"
    if body.notes:
        req.staff_notes_visible_to_member = body.notes

    details = json.loads(req.details_json or "{}")

    if req.type == "Change Coach" and is_approved:
        requested_coach_id = details.get("requestedCoachId") or details.get("Requested Coach ID")
        requested_coach_name = details.get("requestedCoach") or details.get("Requested Coach")
        if requested_coach_id or requested_coach_name:
            _assign_member_to_trainer(
                db,
                req.user_id,
                requested_coach_id,
                requested_coach_name,
                body.notes or "Approved coach change request.",
            )
    elif req.type == "Membership Pause":
        mem = db.query(Membership).filter(Membership.user_id == req.user_id).first()
        om = db.query(OwnerMember).filter(OwnerMember.id == req.user_id).first()
        if mem:
            mem.status = "Paused" if is_approved else "Active"
            pause_data = json.loads(mem.pause_request_json or "{}")
            if pause_data:
                pause_data["status"] = "Approved" if is_approved else "Declined"
                mem.pause_request_json = json.dumps(pause_data)
        if om:
            om.status = "Paused" if is_approved else "Active"
    elif req.type == "Membership Cancellation":
        mem = db.query(Membership).filter(Membership.user_id == req.user_id).first()
        om = db.query(OwnerMember).filter(OwnerMember.id == req.user_id).first()
        if mem:
            mem.status = "Cancelled" if is_approved else "Active"
        if om:
            om.status = "Inactive" if is_approved else "Active"

    # Always send client notification for request outcome (avoid duplicate if _assign_member_to_trainer already sent one? Keep distinct status notification!)
    if db.query(User).filter(User.id == req.user_id).first():
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=req.user_id,
                title=f"Request {req.status}: {req.type}",
                message=body.notes or f"Your {req.type} request ({req.subject}) was marked {req.status}.",
                category="membership",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/member-services" if req.type != "Membership Pause" else "/portal/client/membership",
            )
        )

    db.commit()
    return {"request": serialize_request(req)}


@router.patch("/branches/{branch_id}")
def update_branch(
    branch_id: str,
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    if not branch:
        raise HTTPException(status_code=404, detail="Branch not found.")
    for field, attr in [
        ("name", "name"),
        ("address", "address"),
        ("phone", "phone"),
        ("managerName", "manager_name"),
        ("operatingHours", "operating_hours"),
        ("status", "status"),
    ]:
        if field in body:
            setattr(branch, attr, body[field])
    db.commit()
    return {"branch": serialize_branch(branch)}


@router.patch("/staff/{staff_id}")
def update_staff(
    staff_id: str,
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    st = db.query(StaffMember).filter(StaffMember.id == staff_id).first()
    if not st:
        raise HTTPException(status_code=404, detail="Staff member not found.")
    for field, attr in [
        ("name", "name"),
        ("email", "email"),
        ("phone", "phone"),
        ("role", "role"),
        ("branchId", "branch_id"),
        ("branchName", "branch_name"),
        ("status", "status"),
        ("specialization", "specialization"),
    ]:
        if field in body:
            setattr(st, attr, body[field])
    # Propagate name/branch updates to Trainer User if present
    usr = db.query(User).filter(User.id == staff_id).first()
    if usr:
        if "name" in body:
            usr.name = body["name"]
        if "branchId" in body:
            usr.branch_id = body["branchId"]
    db.commit()
    return {"staff": serialize_staff(st)}


@router.delete("/staff/{staff_id}")
def delete_staff(
    staff_id: str,
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    st = db.query(StaffMember).filter(StaffMember.id == staff_id).first()
    if st:
        db.delete(st)
        db.commit()
    return {"ok": True}


@router.post("/members", status_code=201)
def add_member(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branch_id = body.get("branchId", "br-downtown")
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    branch_name = body.get("branchName") or (branch.name if branch else "Downtown Metro Flagship")

    member = _provision_member_records(
        db,
        name=body.get("name", "New Member"),
        email=body.get("email", f"member-{secrets.token_hex(3)}@fitclub.com"),
        phone=body.get("phone", ""),
        branch_id=branch_id,
        branch_name=branch_name,
        plan_name=body.get("planName", "Premium Plan"),
        plan_tier=body.get("planTier", "Premium"),
        monthly_rate=int(body.get("monthlyRate", 149)),
        status=body.get("status", "Active"),
        member_number=body.get("memberNumber"),
        assigned_trainer_id=body.get("assignedTrainerId"),
        assigned_trainer_name=body.get("assignedTrainerName"),
        expiry_date=body.get("expiryDate"),
        renewal_due=body.get("renewalDue"),
    )
    db.commit()
    return {"member": serialize_member(member)}


@router.patch("/members/{member_id}")
def update_member(
    member_id: str,
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    m = db.query(OwnerMember).filter(OwnerMember.id == member_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Member not found.")
    for field, attr in [
        ("name", "name"),
        ("email", "email"),
        ("phone", "phone"),
        ("branchId", "branch_id"),
        ("branchName", "branch_name"),
        ("planName", "plan_name"),
        ("planTier", "plan_tier"),
        ("status", "status"),
        ("expiryDate", "expiry_date"),
        ("renewalDue", "renewal_due"),
    ]:
        if field in body:
            setattr(m, attr, body[field])
    if "monthlyRate" in body:
        m.monthly_rate = int(body["monthlyRate"])

    # Cross-portal sync to User, Membership, and TrainerClient
    user = db.query(User).filter(User.id == member_id).first()
    if user:
        if "name" in body:
            user.name = body["name"]
        if "phone" in body:
            user.phone = body["phone"]
        if "branchId" in body:
            user.branch_id = body["branchId"]

    mem = db.query(Membership).filter(Membership.user_id == member_id).first()
    if mem:
        if "planName" in body:
            mem.plan_name = body["planName"]
        if "planTier" in body:
            mem.plan_tier = body["planTier"]
        if "status" in body:
            mem.status = body["status"]
        if "monthlyRate" in body:
            mem.monthly_rate = f"${int(body['monthlyRate'])} / month"
        if "expiryDate" in body:
            mem.renewal_date = body["expiryDate"]

    tc = db.query(TrainerClient).filter(TrainerClient.id == member_id).first()
    if tc:
        if "name" in body:
            tc.name = body["name"]
        if "email" in body:
            tc.email = body["email"]

    db.commit()
    return {"member": serialize_member(m)}


@router.post("/members/{member_id}/renew")
def renew_member(
    member_id: str,
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    m = db.query(OwnerMember).filter(OwnerMember.id == member_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Member not found.")
    next_year = datetime.now() + timedelta(days=365)
    m.expiry_date = next_year.strftime("%Y-%m-%d")
    m.renewal_due = (next_year - timedelta(days=15)).strftime("%Y-%m-%d")
    m.status = "Active"

    mem = db.query(Membership).filter(Membership.user_id == member_id).first()
    if mem:
        mem.status = "Active"
        mem.renewal_date = next_year.strftime("%b %d, %Y")

    user_exists = db.query(User).filter(User.id == member_id).first()
    if user_exists:
        db.add(
            PaymentReceipt(
                id=f"pay-{secrets.token_hex(4)}",
                user_id=member_id,
                invoice_number=f"INV-{datetime.now().strftime('%Y-%m')}-{random.randint(100, 999)}",
                date=datetime.now().strftime("%b %d, %Y"),
                description=f"Membership Renewal — {m.plan_name}",
                amount=f"${m.monthly_rate}.00",
                payment_method="Card on File (Autopay)",
                status="Paid",
            )
        )
        db.add(
            Notification(
                id=f"notif-{secrets.token_hex(5)}",
                user_id=member_id,
                title="Membership Renewed",
                message=f"Your {m.plan_name} membership has been renewed through {next_year.strftime('%b %d, %Y')}.",
                category="membership",
                timestamp="Just now",
                read=False,
                action_url="/portal/client/membership",
            )
        )

    db.commit()
    return {"member": serialize_member(m)}


@router.post("/plans", status_code=201)
def save_plan_config(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    plan_id = body.get("id") or f"plan-{secrets.token_hex(3)}"
    plan = db.query(MembershipPlan).filter(MembershipPlan.id == plan_id).first()
    if plan:
        plan.name = body.get("name", plan.name)
        plan.tier = body.get("tier", plan.tier)
        plan.monthly_rate = int(body.get("monthlyRate", plan.monthly_rate))
        plan.quarterly_rate = int(body.get("quarterlyRate", plan.quarterly_rate))
        plan.annual_rate = int(body.get("annualRate", plan.annual_rate))
        plan.description = body.get("description", plan.description)
        plan.benefits_json = json.dumps(body.get("benefits", []))
        plan.eligible_branches_json = json.dumps(body.get("eligibleBranches", ["all"]))
        plan.pt_sessions_included = int(body.get("ptSessionsIncluded", plan.pt_sessions_included))
        plan.recovery_sessions_included = int(body.get("recoverySessionsIncluded", plan.recovery_sessions_included))
        plan.guest_passes_per_month = int(body.get("guestPassesPerMonth", plan.guest_passes_per_month))
        plan.is_active = bool(body.get("isActive", True))
    else:
        name = body.get("name", "Custom Membership Plan")
        plan = MembershipPlan(
            id=plan_id,
            name=name,
            tagline=body.get("description", name),
            tier=body.get("tier", "Premium"),
            category="specialized" if body.get("tier") == "Specialized" else "membership",
            monthly_rate=int(body.get("monthlyRate", 149)),
            quarterly_rate=int(body.get("quarterlyRate", 419)),
            annual_rate=int(body.get("annualRate", 1499)),
            description=body.get("description", ""),
            recommended_for=body.get("description", ""),
            configuration_notice="Configured via Executive Owner Portal.",
            benefits_json=json.dumps(body.get("benefits", [])),
            eligible_branches_json=json.dumps(body.get("eligibleBranches", ["all"])),
            pt_sessions_included=int(body.get("ptSessionsIncluded", 0)),
            recovery_sessions_included=int(body.get("recoverySessionsIncluded", 0)),
            guest_passes_per_month=int(body.get("guestPassesPerMonth", 0)),
            is_active=bool(body.get("isActive", True)),
        )
        db.add(plan)
    db.commit()
    count = db.query(OwnerMember).filter(OwnerMember.plan_name == plan.name).count()
    return {"ok": True, "id": plan.id, "plan": serialize_plan_config(plan, count)}


@router.delete("/plans/{plan_id}")
def delete_plan_config(
    plan_id: str,
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    plan = db.query(MembershipPlan).filter(MembershipPlan.id == plan_id).first()
    if plan:
        db.delete(plan)
        db.commit()
    return {"ok": True}


@router.patch("/leads/{lead_id}")
def update_lead(
    lead_id: str,
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found.")
    for field, attr in [
        ("stage", "stage"),
        ("notes", "notes"),
        ("trialDate", "trial_date"),
        ("nextFollowUpDate", "next_follow_up_date"),
        ("assignedStaffName", "assigned_staff_name"),
        ("assignedStaffId", "assigned_staff_id"),
        ("lostReason", "lost_reason"),
    ]:
        if field in body:
            setattr(lead, attr, body[field])
    db.commit()
    return {"lead": serialize_lead(lead)}


@router.patch("/equipment/{equipment_id}")
def update_equipment(
    equipment_id: str,
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    eq = db.query(Equipment).filter(Equipment.id == equipment_id).first()
    if not eq:
        raise HTTPException(status_code=404, detail="Equipment not found.")
    for field, attr in [
        ("name", "name"),
        ("condition", "condition"),
        ("location", "location"),
        ("lastInspectionDate", "last_inspection_date"),
        ("nextServiceDate", "next_service_date"),
    ]:
        if field in body:
            setattr(eq, attr, body[field])
    if "openIssuesCount" in body:
        eq.open_issues_count = int(body["openIssuesCount"])
    db.commit()
    return {"ok": True, "equipment": serialize_equipment(eq)}


@router.post("/classes", status_code=201)
def create_owner_class(
    body: dict[str, Any],
    _current_user: User = Depends(require_role("OWNER")),
    db: Session = Depends(get_db),
):
    branch_id = body.get("branchId", "br-downtown")
    branch = db.query(Branch).filter(Branch.id == branch_id).first()
    branch_name = body.get("branchName") or (branch.name if branch else "Downtown Metro Flagship")

    cls = ClassSession(
        id=f"cls-{secrets.token_hex(3)}",
        title=body.get("title", "Group Training Class"),
        type=body.get("type", "Strength & Conditioning"),
        trainer_name=body.get("trainerName", "Coach Marcus Vance"),
        branch_id=branch_id,
        branch_name=branch_name,
        date=body.get("date", "Friday, Nov 02"),
        start_time=body.get("startTime", "09:00 AM"),
        end_time=body.get("endTime", "10:00 AM"),
        location=body.get("location", "Main Floor"),
        spots_total=int(body.get("spotsTotal", 16)),
        spots_remaining=int(body.get("spotsRemaining", body.get("spotsTotal", 16))),
        description=body.get("description", "Group training class scheduled from Executive Portal."),
        difficulty=body.get("difficulty", "All Levels"),
    )
    db.add(cls)
    db.commit()
    return {"ok": True, "id": cls.id, "classSession": serialize_owner_class(cls)}
