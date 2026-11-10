import logging
from datetime import datetime, timedelta, timezone
from typing import List
from fastapi import APIRouter, HTTPException, Depends, Query
from app.schemas.analytics import (
    AnalyticsDashboardResponse,
    CollectedResponse,
    EventTurnoutStat,
    RegularParticipantStat,
    RevenueSummary
)
from app.core.supabase import get_supabase_admin
from app.core.auth import require_role

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/collected", response_model=CollectedResponse, dependencies=[Depends(require_role("organizer"))])
def get_amount_collected(days: int = Query(7, ge=1, le=365)):
    """Total of payments received in the last `days` days.

    Counts only payments still in the 'succeeded' state, by when they were paid, so money
    refunded after a cancellation is not counted. Amounts are in paise (INR).
    """
    since = datetime.now(timezone.utc) - timedelta(days=days)
    try:
        res = get_supabase_admin().table("payments")\
            .select("amount_cents, currency")\
            .eq("status", "succeeded")\
            .gte("paid_at", since.isoformat())\
            .execute()
    except Exception as e:
        logger.error(f"Failed to load collected amount: {e}")
        raise HTTPException(status_code=500, detail="Failed to load collections")

    rows = [r for r in (res.data or []) if (r.get("currency") or "INR").upper() == "INR"]
    return CollectedResponse(
        days=days,
        since=since,
        amount_cents=sum(int(r.get("amount_cents") or 0) for r in rows),
        currency="INR",
        payments_count=len(rows),
    )


@router.get("/dashboard", response_model=AnalyticsDashboardResponse, dependencies=[Depends(require_role("organizer"))])
def get_admin_dashboard_metrics():
    """Calculates turnout stats, regular participant frequencies, and revenue summaries."""
    supabase = get_supabase_admin()
    try:
        now_iso = datetime.utcnow().isoformat()
        
        # 1. Events statistics
        events_res = supabase.table("events").select("id, title, event_date, max_participants").execute()
        events = events_res.data or []
        
        total_events = len(events)
        upcoming_count = sum(1 for e in events if e.get("event_date", "") >= now_iso)
        past_count = total_events - upcoming_count

        # 2. Registrations & Attendance Turnout
        regs_res = supabase.table("registrations").select("event_id, user_id, status, attended, profiles(name, username, position)").execute()
        registrations = regs_res.data or []

        event_regs_map = {}
        user_stats_map = {}

        for reg in registrations:
            e_id = reg["event_id"]
            u_id = reg["user_id"]
            is_confirmed = reg["status"] == "confirmed"
            attended = reg.get("attended", False)

            if e_id not in event_regs_map:
                event_regs_map[e_id] = {"registered": 0, "attended": 0}
            if is_confirmed:
                event_regs_map[e_id]["registered"] += 1
            if attended:
                event_regs_map[e_id]["attended"] += 1

            if is_confirmed:
                prof = reg.get("profiles") or {}
                if u_id not in user_stats_map:
                    user_stats_map[u_id] = {
                        "user_id": u_id,
                        "name": prof.get("name", "Player"),
                        "username": prof.get("username"),
                        "position": prof.get("position", "Midfielder"),
                        "matches_registered": 0,
                        "matches_attended": 0,
                    }
                user_stats_map[u_id]["matches_registered"] += 1
                if attended:
                    user_stats_map[u_id]["matches_attended"] += 1

        turnout_stats: List[EventTurnoutStat] = []
        for e in events:
            e_id = e["id"]
            reg_info = event_regs_map.get(e_id, {"registered": 0, "attended": 0})
            reg_cnt = reg_info["registered"]
            att_cnt = reg_info["attended"]
            pct = (att_cnt / reg_cnt * 100.0) if reg_cnt > 0 else 0.0

            turnout_stats.append(EventTurnoutStat(
                event_id=e_id,
                title=e["title"],
                event_date=e["event_date"],
                max_participants=e.get("max_participants", 14),
                registered_count=reg_cnt,
                attended_count=att_cnt,
                turnout_percentage=round(pct, 1)
            ))

        top_regulars: List[RegularParticipantStat] = [
            RegularParticipantStat(**stats) for stats in sorted(
                user_stats_map.values(),
                key=lambda x: (x["matches_registered"], x["matches_attended"]),
                reverse=True
            )[:15]
        ]

        # 3. Revenue
        payments_res = supabase.table("payments").select("amount_cents").eq("status", "succeeded").execute()
        payments = payments_res.data or []
        total_rev_cents = sum(p.get("amount_cents", 0) for p in payments)

        revenue_summary = RevenueSummary(
            total_revenue_cents=total_rev_cents,
            total_revenue_formatted=f"GBP {total_rev_cents / 100:.2f}",
            currency="GBP",
            total_successful_payments=len(payments),
            revenue_last_30_days_cents=total_rev_cents # placeholder calculation
        )

        return AnalyticsDashboardResponse(
            total_events=total_events,
            upcoming_events_count=upcoming_count,
            past_events_count=past_count,
            total_players=len(user_stats_map),
            revenue=revenue_summary,
            turnout_stats=turnout_stats,
            top_regulars=top_regulars
        )
    except Exception as e:
        logger.error(f"Failed to generate dashboard analytics: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate dashboard analytics")
