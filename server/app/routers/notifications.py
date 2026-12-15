from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from ..auth_utils import get_current_user
from ..database import get_db
from ..models import Notification, User

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


def _format_relative_timestamp(created_at: datetime | None, fallback: str) -> tuple[str, str | None]:
    if not created_at:
        return fallback or "Just now", None
    dt = created_at
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    iso_utc = dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")
    now = datetime.now(timezone.utc)
    delta_seconds = max(0, int((now - dt).total_seconds()))

    if delta_seconds < 45:
        rel = "Just now"
    elif delta_seconds < 3600:
        rel = f"{max(1, delta_seconds // 60)}m ago"
    elif delta_seconds < 86400:
        rel = f"{delta_seconds // 3600}h ago"
    elif delta_seconds < 172800:
        rel = "Yesterday"
    else:
        rel = dt.strftime("%b %d")
    return rel, iso_utc


def serialize_notification(n: Notification) -> dict:
    rel_ts, iso_utc = _format_relative_timestamp(n.created_at, n.timestamp)
    return {
        "id": n.id,
        "title": n.title,
        "message": n.message,
        "category": n.category,
        "timestamp": rel_ts,
        "createdAt": iso_utc,
        "read": n.read,
        "actionUrl": n.action_url,
    }


@router.get("")
def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .all()
    )
    return {"notifications": [serialize_notification(n) for n in rows]}


@router.post("/read-all")
def mark_all_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.query(Notification).filter(Notification.user_id == current_user.id).update(
        {"read": True}
    )
    db.commit()
    return {"ok": True}


@router.patch("/{notification_id}/read")
def mark_one_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    n = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if n:
        n.read = True
        db.commit()
    return {"ok": True}
