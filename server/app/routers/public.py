import json
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Branch, Lead, MembershipPlan, Notification

router = APIRouter(prefix="/api", tags=["Public"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {
        "status": "ok",
        "service": "fitclub-fastapi",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@router.get("/public/plans")
def get_public_plans(db: Session = Depends(get_db)):
    plans = (
        db.query(MembershipPlan)
        .filter(MembershipPlan.is_active == True)  # noqa: E712
        .order_by(MembershipPlan.monthly_rate.asc())
        .all()
    )
    return {
        "plans": [
            {
                "id": p.id,
                "name": p.name,
                "tagline": p.tagline,
                "tier": p.tier,
                "category": p.category,
                "monthlyRate": p.monthly_rate,
                "quarterlyRate": p.quarterly_rate,
                "annualRate": p.annual_rate,
                "description": p.description,
                "recommendedFor": p.recommended_for,
                "configurationNotice": p.configuration_notice,
                "ctaText": p.cta_text,
                "isPopular": p.is_popular,
                "specialtyBadge": p.specialty_badge,
                "features": json.loads(p.benefits_json),
            }
            for p in plans
        ]
    }


class LeadCreateRequest(BaseModel):
    fullName: str = Field(min_length=2)
    email: EmailStr
    phone: str | None = None
    goal: str | None = None
    preferredPlan: str | None = None
    message: str = Field(min_length=2)


@router.post("/public/leads", status_code=201)
def create_public_lead(body: LeadCreateRequest, db: Session = Depends(get_db)):
    branch = db.query(Branch).filter(Branch.id == "br-downtown").first()
    lead = Lead(
        id=f"lead-{secrets.token_hex(4)}",
        name=body.fullName.strip(),
        email=body.email.strip().lower(),
        phone=(body.phone or "").strip(),
        branch_id=branch.id if branch else "br-downtown",
        branch_name=branch.name if branch else "Downtown Metro Flagship",
        interested_plan=body.preferredPlan or "Premium Plan (Most Popular)",
        goal=body.goal or "General Fitness",
        source="Website Form",
        stage="New Enquiry",
        assigned_staff_name="Coach Marcus Vance",
        notes=body.message.strip(),
        next_follow_up_date=(datetime.now(timezone.utc) + timedelta(days=1)).strftime("%Y-%m-%d"),
    )
    db.add(lead)
    db.add(
        Notification(
            id=f"notif-{secrets.token_hex(5)}",
            user_id="usr-owner-01",
            title=f"New Website Lead: {lead.name}",
            message=f"{lead.name} inquired about {lead.interested_plan} ({lead.goal or 'General Fitness'}).",
            category="membership",
            timestamp="Just now",
            read=False,
            action_url="/portal/owner/leads",
        )
    )
    db.commit()
    db.refresh(lead)

    return {
        "lead": {
            "id": lead.id,
            "name": lead.name,
            "email": lead.email,
            "stage": lead.stage,
        },
        "message": "Your consultation inquiry has been received! Our coaching team will reach out shortly.",
    }
