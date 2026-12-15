from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


def utc_now():
    return datetime.now(timezone.utc)


class Branch(Base):
    __tablename__ = "branches"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    code: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    address: Mapped[str] = mapped_column(String, nullable=False)
    city: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[str] = mapped_column(String, nullable=False)
    manager_name: Mapped[str] = mapped_column(String, nullable=False)
    active_members_count: Mapped[int] = mapped_column(Integer, default=0)
    monthly_revenue: Mapped[int] = mapped_column(Integer, default=0)
    open_tickets_count: Mapped[int] = mapped_column(Integer, default=0)
    capacity: Mapped[int] = mapped_column(Integer, default=300)
    operating_hours: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Active")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    email: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[str] = mapped_column(String, default="CLIENT")  # CLIENT | TRAINER | OWNER
    avatar_url: Mapped[str | None] = mapped_column(String, nullable=True)
    membership_id: Mapped[str | None] = mapped_column(String, nullable=True)
    member_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    phone: Mapped[str | None] = mapped_column(String, nullable=True)
    joined_date: Mapped[str] = mapped_column(String, nullable=False)
    is_activated: Mapped[bool] = mapped_column(Boolean, default=True)
    assigned_trainer_id: Mapped[str | None] = mapped_column(String, nullable=True)
    assigned_trainer_name: Mapped[str | None] = mapped_column(String, nullable=True)
    branch_id: Mapped[str | None] = mapped_column(ForeignKey("branches.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    membership: Mapped["Membership | None"] = relationship(back_populates="user", uselist=False)


class RefreshToken(Base):
    __tablename__ = "refresh_tokens"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    token: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class PasswordResetToken(Base):
    __tablename__ = "password_reset_tokens"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    token: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class MembershipPlan(Base):
    __tablename__ = "membership_plans"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    tagline: Mapped[str] = mapped_column(String, nullable=False)
    tier: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, default="membership")
    monthly_rate: Mapped[int] = mapped_column(Integer, nullable=False)
    quarterly_rate: Mapped[int] = mapped_column(Integer, nullable=False)
    annual_rate: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    recommended_for: Mapped[str] = mapped_column(Text, nullable=False)
    configuration_notice: Mapped[str] = mapped_column(Text, nullable=False)
    cta_text: Mapped[str] = mapped_column(String, default="View Plan")
    is_popular: Mapped[bool] = mapped_column(Boolean, default=False)
    specialty_badge: Mapped[str | None] = mapped_column(String, nullable=True)
    benefits_json: Mapped[str] = mapped_column(Text, nullable=False)
    eligible_branches_json: Mapped[str] = mapped_column(Text, nullable=False)
    pt_sessions_included: Mapped[int] = mapped_column(Integer, default=0)
    recovery_sessions_included: Mapped[int] = mapped_column(Integer, default=0)
    guest_passes_per_month: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Membership(Base):
    __tablename__ = "memberships"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    member_number: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    plan_id: Mapped[str | None] = mapped_column(ForeignKey("membership_plans.id"), nullable=True)
    branch_id: Mapped[str | None] = mapped_column(ForeignKey("branches.id"), nullable=True)
    plan_name: Mapped[str] = mapped_column(String, nullable=False)
    plan_tier: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Active")
    member_since: Mapped[str] = mapped_column(String, nullable=False)
    start_date: Mapped[str] = mapped_column(String, nullable=False)
    renewal_date: Mapped[str] = mapped_column(String, nullable=False)
    monthly_rate: Mapped[str] = mapped_column(String, nullable=False)
    billing_cycle: Mapped[str] = mapped_column(String, nullable=False)
    benefits_json: Mapped[str] = mapped_column(Text, nullable=False)
    access_restrictions: Mapped[str] = mapped_column(Text, nullable=False)
    pause_request_json: Mapped[str | None] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship(back_populates="membership")


class Lead(Base):
    __tablename__ = "leads"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[str | None] = mapped_column(String, nullable=True)
    branch_id: Mapped[str] = mapped_column(ForeignKey("branches.id"), nullable=False)
    branch_name: Mapped[str] = mapped_column(String, nullable=False)
    interested_plan: Mapped[str] = mapped_column(String, nullable=False)
    goal: Mapped[str | None] = mapped_column(String, nullable=True)
    source: Mapped[str] = mapped_column(String, default="Website Form")
    stage: Mapped[str] = mapped_column(String, default="New Enquiry")
    assigned_staff_name: Mapped[str] = mapped_column(String, default="Coach Marcus Vance")
    assigned_staff_id: Mapped[str | None] = mapped_column(String, nullable=True)
    trial_date: Mapped[str | None] = mapped_column(String, nullable=True)
    notes: Mapped[str] = mapped_column(Text, nullable=False)
    lost_reason: Mapped[str | None] = mapped_column(String, nullable=True)
    next_follow_up_date: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    timestamp: Mapped[str] = mapped_column(String, nullable=False)
    read: Mapped[bool] = mapped_column(Boolean, default=False)
    action_url: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    name: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    coaching_objective: Mapped[str | None] = mapped_column(Text, nullable=True)
    fitness_goal: Mapped[str | None] = mapped_column(String, nullable=True)
    difficulty: Mapped[str] = mapped_column(String, default="Intermediate")
    training_frequency: Mapped[str | None] = mapped_column(String, nullable=True)
    client_user_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    client_member_number: Mapped[str] = mapped_column(String, nullable=False)
    client_name: Mapped[str] = mapped_column(String, nullable=False)
    trainer_id: Mapped[str] = mapped_column(String, nullable=False)
    trainer_name: Mapped[str] = mapped_column(String, nullable=False)
    duration_weeks: Mapped[int] = mapped_column(Integer, default=8)
    current_week: Mapped[int] = mapped_column(Integer, default=1)
    weekly_split_name: Mapped[str] = mapped_column(String, nullable=False)
    start_date: Mapped[str] = mapped_column(String, nullable=False)
    end_date: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Active")
    days_json: Mapped[str] = mapped_column(Text, nullable=False)
    phases_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    assigned_at: Mapped[str] = mapped_column(String, nullable=False)
    updated_at: Mapped[str] = mapped_column(String, nullable=False)


class WorkoutExecution(Base):
    __tablename__ = "workout_executions"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    plan_id: Mapped[str | None] = mapped_column(String, nullable=True)
    plan_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    day_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    target_area: Mapped[str] = mapped_column(String, nullable=False)
    estimated_duration: Mapped[str] = mapped_column(String, nullable=False)
    difficulty: Mapped[str] = mapped_column(String, default="Intermediate")
    status: Mapped[str] = mapped_column(String, default="Not Started")
    progress_percent: Mapped[int] = mapped_column(Integer, default=0)
    trainer_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    trainer_name: Mapped[str | None] = mapped_column(String, nullable=True)
    trainer_id: Mapped[str | None] = mapped_column(String, nullable=True)
    exercises_json: Mapped[str] = mapped_column(Text, nullable=False)
    completed_at: Mapped[str | None] = mapped_column(String, nullable=True)
    actual_duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    member_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_rest_day: Mapped[bool] = mapped_column(Boolean, default=False)


class WorkoutHistory(Base):
    __tablename__ = "workout_history"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    plan_id: Mapped[str | None] = mapped_column(String, nullable=True)
    day_number: Mapped[int | None] = mapped_column(Integer, nullable=True)
    date: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    duration: Mapped[str] = mapped_column(String, nullable=False)
    exercises_count: Mapped[int] = mapped_column(Integer, default=0)
    tonnage: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Completed")
    trainer_name: Mapped[str | None] = mapped_column(String, nullable=True)
    member_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class ClassSession(Base):
    __tablename__ = "class_sessions"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)
    trainer_name: Mapped[str] = mapped_column(String, nullable=False)
    branch_id: Mapped[str] = mapped_column(String, default="br-downtown")
    branch_name: Mapped[str] = mapped_column(String, default="Downtown Metro Flagship")
    date: Mapped[str] = mapped_column(String, nullable=False)
    start_time: Mapped[str] = mapped_column(String, nullable=False)
    end_time: Mapped[str] = mapped_column(String, nullable=False)
    location: Mapped[str] = mapped_column(String, nullable=False)
    spots_total: Mapped[int] = mapped_column(Integer, default=12)
    spots_remaining: Mapped[int] = mapped_column(Integer, default=12)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    difficulty: Mapped[str] = mapped_column(String, default="All Levels")


class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    class_id: Mapped[str | None] = mapped_column(String, nullable=True)
    session_title: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)
    date: Mapped[str] = mapped_column(String, nullable=False)
    start_time: Mapped[str] = mapped_column(String, nullable=False)
    end_time: Mapped[str] = mapped_column(String, nullable=False)
    trainer_name: Mapped[str] = mapped_column(String, nullable=False)
    location: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Confirmed")
    can_cancel: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class AttendanceRecord(Base):
    __tablename__ = "attendance_records"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    date: Mapped[str] = mapped_column(String, nullable=False)
    time: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)
    location: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Attended")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class PaymentReceipt(Base):
    __tablename__ = "payment_receipts"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    invoice_number: Mapped[str] = mapped_column(String, nullable=False)
    date: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(String, nullable=False)
    amount: Mapped[str] = mapped_column(String, nullable=False)
    payment_method: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Paid")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)
    subject: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Submitted")
    created_at_label: Mapped[str] = mapped_column(String, nullable=False)
    details_json: Mapped[str] = mapped_column(Text, nullable=False)
    staff_notes_visible_to_member: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class IssueTicket(Base):
    __tablename__ = "issue_tickets"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    branch_id: Mapped[str] = mapped_column(String, default="br-downtown")
    equipment_or_location: Mapped[str] = mapped_column(String, nullable=False)
    qr_code: Mapped[str | None] = mapped_column(String, nullable=True)
    category: Mapped[str] = mapped_column(String, nullable=False)
    priority: Mapped[str] = mapped_column(String, default="Medium")
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Submitted")
    created_at_label: Mapped[str] = mapped_column(String, nullable=False)
    admin_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    staff_notes_visible_to_member: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class TrainerClient(Base):
    __tablename__ = "trainer_clients"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    member_number: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    avatar_url: Mapped[str] = mapped_column(String, nullable=False)
    goal: Mapped[str] = mapped_column(String, nullable=False)
    current_plan_id: Mapped[str | None] = mapped_column(String, nullable=True)
    current_plan_name: Mapped[str | None] = mapped_column(String, nullable=True)
    plan_status: Mapped[str] = mapped_column(String, default="Active")
    last_session_date: Mapped[str] = mapped_column(String, nullable=False)
    next_session_date: Mapped[str] = mapped_column(String, nullable=False)
    attendance_adherence: Mapped[int] = mapped_column(Integer, default=90)
    completed_workouts_count: Mapped[int] = mapped_column(Integer, default=0)
    needs_follow_up: Mapped[bool] = mapped_column(Boolean, default=False)
    follow_up_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    health_consent_given: Mapped[bool] = mapped_column(Boolean, default=True)
    assigned_trainer_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    assigned_trainer_name: Mapped[str] = mapped_column(String, nullable=False)
    coaching_notes_json: Mapped[str] = mapped_column(Text, default="[]")


class TrainerSession(Base):
    __tablename__ = "trainer_sessions"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)
    focus_tags_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    date: Mapped[str] = mapped_column(String, index=True, nullable=False)
    start_time: Mapped[str] = mapped_column(String, nullable=False)
    end_time: Mapped[str] = mapped_column(String, nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, default=60)
    location: Mapped[str] = mapped_column(String, nullable=False)
    trainer_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    trainer_name: Mapped[str] = mapped_column(String, nullable=False)
    client_id: Mapped[str | None] = mapped_column(String, nullable=True)
    client_name: Mapped[str | None] = mapped_column(String, nullable=True)
    client_member_number: Mapped[str | None] = mapped_column(String, nullable=True)
    client_goal: Mapped[str | None] = mapped_column(String, nullable=True)
    roster_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    booking_status: Mapped[str] = mapped_column(String, default="Confirmed")
    attendance_status: Mapped[str] = mapped_column(String, default="Pending")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)


class Assessment(Base):
    __tablename__ = "assessments"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    client_name: Mapped[str] = mapped_column(String, nullable=False)
    client_member_number: Mapped[str] = mapped_column(String, nullable=False)
    trainer_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    trainer_name: Mapped[str] = mapped_column(String, nullable=False)
    date: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)
    metrics_json: Mapped[str] = mapped_column(Text, nullable=False)
    observations: Mapped[str] = mapped_column(Text, nullable=False)
    member_visible_summary: Mapped[str] = mapped_column(Text, nullable=False)
    private_trainer_notes: Mapped[str] = mapped_column(Text, nullable=False)
    next_review_date: Mapped[str | None] = mapped_column(String, nullable=True)
    consent_status: Mapped[str] = mapped_column(String, default="Consented & Verified")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)


class FollowUpTask(Base):
    __tablename__ = "follow_up_tasks"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    trainer_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    client_id: Mapped[str] = mapped_column(String, nullable=False)
    client_name: Mapped[str] = mapped_column(String, nullable=False)
    client_member_number: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    due_date: Mapped[str] = mapped_column(String, nullable=False)
    priority: Mapped[str] = mapped_column(String, default="Normal")
    status: Mapped[str] = mapped_column(String, default="Open")
    category: Mapped[str] = mapped_column(String, default="Check-in")
    created_at_label: Mapped[str] = mapped_column(String, nullable=False)
    completed_at: Mapped[str | None] = mapped_column(String, nullable=True)


class StaffMember(Base):
    __tablename__ = "staff_members"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[str] = mapped_column(String, nullable=False)
    role: Mapped[str] = mapped_column(String, nullable=False)
    branch_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    branch_name: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="On Duty")
    assigned_clients_count: Mapped[int] = mapped_column(Integer, default=0)
    weekly_hours: Mapped[int] = mapped_column(Integer, default=40)
    specialization: Mapped[str | None] = mapped_column(String, nullable=True)
    joined_date: Mapped[str] = mapped_column(String, nullable=False)


class OwnerMember(Base):
    __tablename__ = "owner_members"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    member_number: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[str] = mapped_column(String, nullable=False)
    branch_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    branch_name: Mapped[str] = mapped_column(String, nullable=False)
    plan_name: Mapped[str] = mapped_column(String, nullable=False)
    plan_tier: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Active")
    assigned_trainer_id: Mapped[str | None] = mapped_column(String, nullable=True)
    assigned_trainer_name: Mapped[str | None] = mapped_column(String, nullable=True)
    expiry_date: Mapped[str] = mapped_column(String, nullable=False)
    renewal_due: Mapped[str] = mapped_column(String, nullable=False)
    monthly_rate: Mapped[int] = mapped_column(Integer, default=79)
    joined_date: Mapped[str] = mapped_column(String, nullable=False)
    attendance_count_this_month: Mapped[int] = mapped_column(Integer, default=0)
    completed_workouts_count: Mapped[int] = mapped_column(Integer, default=0)


class Expense(Base):
    __tablename__ = "expenses"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    branch_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    branch_name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    vendor: Mapped[str] = mapped_column(String, nullable=False)
    amount: Mapped[int] = mapped_column(Integer, nullable=False)
    date: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(String, default="Paid")
    description: Mapped[str] = mapped_column(Text, nullable=False)
    receipt_number: Mapped[str | None] = mapped_column(String, nullable=True)


class Equipment(Base):
    __tablename__ = "equipment"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    qr_code: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    branch_id: Mapped[str] = mapped_column(String, index=True, nullable=False)
    branch_name: Mapped[str] = mapped_column(String, nullable=False)
    location: Mapped[str] = mapped_column(String, nullable=False)
    condition: Mapped[str] = mapped_column(String, default="Optimal")
    purchase_date: Mapped[str] = mapped_column(String, nullable=False)
    last_inspection_date: Mapped[str] = mapped_column(String, nullable=False)
    next_service_date: Mapped[str] = mapped_column(String, nullable=False)
    open_issues_count: Mapped[int] = mapped_column(Integer, default=0)


class ChatThread(Base):
    __tablename__ = "chat_threads"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title: Mapped[str] = mapped_column(String, default="New Chat")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, onupdate=utc_now)

    messages: Mapped[list["ChatMessage"]] = relationship(
        back_populates="thread",
        cascade="all, delete-orphan",
        order_by="ChatMessage.created_at.asc()",
    )


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    thread_id: Mapped[str] = mapped_column(ForeignKey("chat_threads.id", ondelete="CASCADE"), index=True, nullable=False)
    role: Mapped[str] = mapped_column(String, nullable=False)  # user | assistant
    content: Mapped[str] = mapped_column(Text, nullable=False)
    actions_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    timestamp: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now)

    thread: Mapped["ChatThread"] = relationship(back_populates="messages")
