from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class EventTurnoutStat(BaseModel):
    event_id: str
    title: str
    event_date: datetime
    max_participants: int
    registered_count: int
    attended_count: int
    turnout_percentage: float

class RegularParticipantStat(BaseModel):
    user_id: str
    name: str
    username: Optional[str] = None
    position: str
    matches_registered: int
    matches_attended: int

class RevenueSummary(BaseModel):
    total_revenue_cents: int
    total_revenue_formatted: str
    currency: str
    total_successful_payments: int
    revenue_last_30_days_cents: int

class AnalyticsDashboardResponse(BaseModel):
    total_events: int
    upcoming_events_count: int
    past_events_count: int
    total_players: int
    revenue: RevenueSummary
    turnout_stats: List[EventTurnoutStat]
    top_regulars: List[RegularParticipantStat]


class CollectedResponse(BaseModel):
    """Money actually received in a recent window: succeeded payments only (refunds excluded)."""
    days: int
    since: datetime
    amount_cents: int
    currency: str
    payments_count: int
