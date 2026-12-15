import json
import random
import secrets
from datetime import datetime, timedelta, timezone
from typing import Literal
from fastapi import APIRouter, Cookie, Depends, HTTPException, Response
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from ..auth_utils import create_access_token, get_current_user
from ..database import get_db
from ..models import (
    Branch,
    Membership,
    MembershipPlan,
    Notification,
    OwnerMember,
    PasswordResetToken,
    RefreshToken,
    StaffMember,
    TrainerClient,
    User,
)
from ..seed import hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

DEMO_EMAILS = {
    "alex.morgan@fitclub.com",
    "marcus.vance@fitclub.com",
    "owner@fitclub.com",
}


def serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role,
        "avatarUrl": user.avatar_url,
        "membershipId": user.membership_id or "",
        "memberNumber": user.member_number,
        "phone": user.phone,
        "joinedDate": user.joined_date,
        "assignedTrainerId": user.assigned_trainer_id,
        "assignedTrainerName": user.assigned_trainer_name,
    }


def issue_refresh_token(db: Session, user: User, response: Response):
    raw_token = secrets.token_hex(32)
    db.add(
        RefreshToken(
            id=f"rt-{secrets.token_hex(8)}",
            token=raw_token,
            user_id=user.id,
            expires_at=datetime.now(timezone.utc) + timedelta(days=7),
        )
    )
    db.commit()
    response.set_cookie(
        key="fitclub_refresh_token",
        value=raw_token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=7 * 24 * 60 * 60,
    )


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)
    requiredRole: Literal["CLIENT", "TRAINER", "OWNER"] | None = None


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2)
    email: EmailStr
    password: str = Field(min_length=6)
    phone: str | None = None
    preferredPlan: str | None = None


class ActivateMemberRequest(BaseModel):
    memberNumber: str = Field(min_length=3)
    email: EmailStr


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    newPassword: str = Field(min_length=8)
    token: str | None = None
    email: EmailStr | None = None


@router.post("/login")
def login(body: LoginRequest, response: Response, db: Session = Depends(get_db)):
    clean_email = body.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password. Please verify your credentials or use the demo login.",
        )

    is_demo = clean_email in DEMO_EMAILS and body.password == "demo"
    if not is_demo and not verify_password(body.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password. Please verify your credentials or use the demo login.",
        )

    if body.requiredRole and user.role != body.requiredRole:
        if user.role == "CLIENT":
            raise HTTPException(
                status_code=403,
                detail="Access denied. This account has member permissions. Please sign in via the Client Portal.",
            )
        if user.role == "TRAINER":
            raise HTTPException(
                status_code=403,
                detail="Trainer credentials detected. Please sign in via the Trainer Portal.",
            )
        raise HTTPException(
            status_code=403,
            detail="Owner credentials detected. Please sign in via the Gym Owner Portal.",
        )

    token, expires_at = create_access_token(user)
    issue_refresh_token(db, user, response)

    return {
        "user": serialize_user(user),
        "token": token,
        "expiresAt": expires_at,
    }


@router.post("/register", status_code=201)
def register(body: RegisterRequest, response: Response, db: Session = Depends(get_db)):
    clean_email = body.email.strip().lower()
    if db.query(User).filter(User.email == clean_email).first():
        raise HTTPException(
            status_code=409,
            detail="An account with this email address already exists. Please log in.",
        )

    random_num = random.randint(10000, 99999)
    user_id = f"usr-client-{secrets.token_hex(4)}"
    membership_id = f"mem-{random_num}"
    member_number = f"FC-{random_num}"
    joined_date = datetime.now().strftime("%b %d, %Y")

    user = User(
        id=user_id,
        email=clean_email,
        password_hash=hash_password(body.password),
        name=body.name.strip(),
        role="CLIENT",  # Strictly enforced: visitors cannot self-register as TRAINER or OWNER
        membership_id=membership_id,
        member_number=member_number,
        phone=body.phone,
        joined_date=joined_date,
        is_activated=True,
        assigned_trainer_id="tr-marcus",
        assigned_trainer_name="Coach Marcus Vance",
        branch_id="br-downtown",
    )
    db.add(user)

    plan_name = body.preferredPlan or "Elite Plan"
    matched_plan = (
        db.query(MembershipPlan)
        .filter(MembershipPlan.name.ilike(f"%{plan_name.split('(')[0].strip()}%"))
        .first()
    )
    if matched_plan:
        plan_name = matched_plan.name
        plan_tier = matched_plan.tier
        monthly_rate_int = matched_plan.monthly_rate
        plan_benefits = json.loads(matched_plan.benefits_json or "[]")
        plan_id = matched_plan.id
    else:
        plan_tier = (
            "Basic"
            if "basic" in plan_name.lower()
            else "Premium"
            if "premium" in plan_name.lower()
            else "Specialized"
            if any(k in plan_name.lower() for k in ("prenatal", "calisthenics", "aging", "competitive", "specialized"))
            else "Elite"
        )
        monthly_rate_int = 79 if plan_tier == "Basic" else 149 if plan_tier == "Premium" else 189
        plan_benefits = [
            "24/7 Unlimited Facility Access",
            "Digital Workout Logging & AI Concierge",
        ]
        plan_id = None

    branch = db.query(Branch).filter(Branch.id == "br-downtown").first()
    branch_name = branch.name if branch else "Downtown Metro Flagship"
    next_year_str = (datetime.now() + timedelta(days=365)).strftime("%Y-%m-%d")
    renewal_due_str = (datetime.now() + timedelta(days=350)).strftime("%Y-%m-%d")
    joined_iso = datetime.now().strftime("%Y-%m-%d")

    db.add(
        Membership(
            id=membership_id,
            member_number=member_number,
            user_id=user_id,
            plan_id=plan_id,
            branch_id="br-downtown",
            plan_name=plan_name,
            plan_tier=plan_tier,
            status="Active",
            member_since=joined_date,
            start_date=joined_date,
            renewal_date=(datetime.now() + timedelta(days=365)).strftime("%b %d, %Y"),
            monthly_rate=f"${monthly_rate_int} / month",
            billing_cycle="Monthly Autopay",
            benefits_json=json.dumps(plan_benefits),
            access_restrictions="Standard 24/7 Keycard & Mobile QR Access.",
        )
    )
    db.add(
        OwnerMember(
            id=user_id,
            member_number=member_number,
            name=user.name,
            email=clean_email,
            phone=body.phone or "",
            branch_id="br-downtown",
            branch_name=branch_name,
            plan_name=plan_name,
            plan_tier=plan_tier,
            status="Active",
            assigned_trainer_id="tr-marcus",
            assigned_trainer_name="Coach Marcus Vance",
            expiry_date=next_year_str,
            renewal_due=renewal_due_str,
            monthly_rate=monthly_rate_int,
            joined_date=joined_iso,
            attendance_count_this_month=0,
            completed_workouts_count=0,
        )
    )
    db.add(
        TrainerClient(
            id=user_id,
            member_number=member_number,
            name=user.name,
            email=clean_email,
            avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80",
            goal="Strength & Conditioning",
            plan_status="Needs Review",
            last_session_date="Just Joined",
            next_session_date="Unscheduled",
            attendance_adherence=100,
            completed_workouts_count=0,
            needs_follow_up=True,
            follow_up_reason="New self-registered member awaiting initial movement screen.",
            health_consent_given=True,
            assigned_trainer_id="tr-marcus",
            assigned_trainer_name="Coach Marcus Vance",
            coaching_notes_json=json.dumps([]),
        )
    )
    if branch:
        branch.active_members_count = (branch.active_members_count or 0) + 1
    marcus_staff = db.query(StaffMember).filter(StaffMember.id == "tr-marcus").first()
    if marcus_staff:
        marcus_staff.assigned_clients_count = (marcus_staff.assigned_clients_count or 0) + 1

    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(6)}",
            user_id=user_id,
            title="Welcome to FitClub!",
            message=f"Your member portal ({member_number}) is active. Explore your dashboard or ask the AI Concierge.",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/client/dashboard",
        )
    )
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(6)}",
            user_id="usr-owner-01",
            title=f"New Member Registered: {user.name}",
            message=f"{user.name} ({member_number}) signed up for {plan_name} at {branch_name}.",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/members",
        )
    )
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(6)}",
            user_id="tr-marcus",
            title=f"New Athlete Assigned: {user.name}",
            message=f"{user.name} ({member_number}) joined FitClub and is ready for onboarding.",
            category="workout",
            timestamp="Just now",
            read=False,
            action_url="/portal/trainer/clients",
        )
    )
    db.commit()
    db.refresh(user)

    token, expires_at = create_access_token(user)
    issue_refresh_token(db, user, response)

    return {
        "user": serialize_user(user),
        "token": token,
        "expiresAt": expires_at,
        "message": "Account created successfully. Welcome to FitClub!",
    }


@router.post("/activate-member")
def activate_member(
    body: ActivateMemberRequest, response: Response, db: Session = Depends(get_db)
):
    clean_number = body.memberNumber.strip().upper()
    clean_email = body.email.strip().lower()

    user = (
        db.query(User)
        .filter(User.member_number == clean_number, User.email == clean_email)
        .first()
    )
    if not user:
        raise HTTPException(
            status_code=404,
            detail="No matching membership record found. Please verify your member ID and registered email or visit the front desk.",
        )

    user.is_activated = True
    db.commit()
    db.refresh(user)

    token, expires_at = create_access_token(user)
    issue_refresh_token(db, user, response)

    return {
        "user": serialize_user(user),
        "token": token,
        "expiresAt": expires_at,
        "message": f"Membership {user.member_number} activated successfully. Welcome to your portal, {user.name}!",
    }


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {"user": serialize_user(current_user)}


@router.post("/refresh")
def refresh(
    response: Response,
    fitclub_refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    if not fitclub_refresh_token:
        raise HTTPException(status_code=401, detail="No refresh token provided.")

    record = (
        db.query(RefreshToken)
        .filter(RefreshToken.token == fitclub_refresh_token)
        .first()
    )
    now = datetime.now(timezone.utc)
    if not record or record.revoked or record.expires_at.replace(tzinfo=timezone.utc) < now:
        raise HTTPException(status_code=401, detail="Refresh token expired or revoked.")

    record.revoked = True
    db.commit()

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found.")

    token, expires_at = create_access_token(user)
    issue_refresh_token(db, user, response)

    return {
        "user": serialize_user(user),
        "token": token,
        "expiresAt": expires_at,
    }


@router.post("/logout")
def logout(
    response: Response,
    fitclub_refresh_token: str | None = Cookie(default=None),
    db: Session = Depends(get_db),
):
    if fitclub_refresh_token:
        db.query(RefreshToken).filter(RefreshToken.token == fitclub_refresh_token).update(
            {"revoked": True}
        )
        db.commit()
    response.delete_cookie("fitclub_refresh_token", path="/")
    return {"ok": True}


@router.post("/forgot-password")
def forgot_password(body: ForgotPasswordRequest, db: Session = Depends(get_db)):
    clean_email = body.email.strip().lower()
    user = db.query(User).filter(User.email == clean_email).first()
    if user:
        db.add(
            PasswordResetToken(
                id=f"prt-{secrets.token_hex(8)}",
                token=secrets.token_hex(24),
                user_id=user.id,
                expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
            )
        )
        db.commit()

    return {
        "message": "If an account exists for that email address, password recovery instructions have been dispatched."
    }


@router.post("/reset-password")
def reset_password(body: ResetPasswordRequest, db: Session = Depends(get_db)):
    if body.token:
        record = (
            db.query(PasswordResetToken)
            .filter(PasswordResetToken.token == body.token)
            .first()
        )
        now = datetime.now(timezone.utc)
        if not record or record.used or record.expires_at.replace(tzinfo=timezone.utc) < now:
            raise HTTPException(status_code=400, detail="Invalid or expired password reset token.")
        user = db.query(User).filter(User.id == record.user_id).first()
        if user:
            user.password_hash = hash_password(body.newPassword)
        record.used = True
        db.commit()
    elif body.email:
        user = db.query(User).filter(User.email == body.email.strip().lower()).first()
        if not user:
            raise HTTPException(status_code=404, detail="No account found for that email address.")
        user.password_hash = hash_password(body.newPassword)
        db.commit()

    return {"message": "Your password has been securely updated. You may now sign in."}
