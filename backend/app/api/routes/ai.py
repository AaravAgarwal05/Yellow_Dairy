from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.core.rate_limit import rate_limit
from app.db.session import get_db
from app.schemas.ai import (
    IssueTriageRequest,
    IssueTriageResponse,
    ReviewInsightsResponse,
    SmartSearchRequest,
    SmartSearchResponse,
)
from app.services.ai_service import (
    get_provider_review_insights,
    parse_natural_language_search,
    triage_issue_and_safety,
)

router = APIRouter(prefix="/ai", tags=["AI Assistant"])


@router.post(
    "/parse-search",
    response_model=SmartSearchResponse,
    dependencies=[Depends(rate_limit("ai-parse", max_requests=30, window_seconds=60))],
)
def smart_search_parse(
    payload: SmartSearchRequest,
    db: Session = Depends(get_db),
):
    return parse_natural_language_search(db=db, query=payload.query)


@router.get(
    "/providers/{provider_id}/review-insights",
    response_model=ReviewInsightsResponse,
    dependencies=[Depends(rate_limit("ai-insights", max_requests=40, window_seconds=60))],
)
def provider_review_insights(
    provider_id: int = Path(..., gt=0),
    db: Session = Depends(get_db),
):
    return get_provider_review_insights(db=db, provider_id=provider_id)


@router.post(
    "/triage",
    response_model=IssueTriageResponse,
    dependencies=[Depends(rate_limit("ai-triage", max_requests=30, window_seconds=60))],
)
def issue_triage(
    payload: IssueTriageRequest,
    db: Session = Depends(get_db),
):
    return triage_issue_and_safety(db=db, issue=payload.issue)
