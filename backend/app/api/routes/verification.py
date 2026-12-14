from datetime import datetime, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.audit_log import AuditLog
from app.models.enums import UserRole, VerificationStatus
from app.models.provider import ServiceProvider
from app.models.user import User
from app.models.verification import VerificationRequest
from app.schemas.verification import (
    VerificationDecision,
    VerificationRequestCreate,
    VerificationRequestResponse,
)

router = APIRouter(tags=["Verification"])


def _serialize_verification(vr: VerificationRequest) -> VerificationRequestResponse:
    return VerificationRequestResponse(
        id=vr.id,
        provider_id=vr.provider_id,
        provider_name=vr.provider.business_name if vr.provider else "Provider",
        category_name=vr.provider.category.name if (vr.provider and vr.provider.category) else "Service",
        city=vr.provider.city if vr.provider else "",
        description=vr.description,
        reference_number=vr.reference_number,
        additional_info=vr.additional_info,
        status=vr.status,
        admin_remarks=vr.admin_remarks,
        reviewed_by=vr.reviewed_by,
        submitted_at=vr.submitted_at,
        reviewed_at=vr.reviewed_at,
    )


@router.post(
    "/verification/requests",
    response_model=VerificationRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_verification_request(
    payload: VerificationRequestCreate,
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    provider = (
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category))
        .filter(ServiceProvider.user_id == current_user.id)
        .first()
    )
    if not provider:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Please create your provider profile before requesting verification.",
        )

    if provider.verification_status == VerificationStatus.VERIFIED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your provider profile is already verified.",
        )

    if provider.verification_status == VerificationStatus.PENDING_VERIFICATION:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a pending verification request under review.",
        )

    vr = VerificationRequest(
        provider_id=provider.id,
        description=payload.description.strip(),
        reference_number=payload.reference_number.strip() if payload.reference_number else None,
        additional_info=payload.additional_info.strip() if payload.additional_info else None,
        status=VerificationStatus.PENDING_VERIFICATION,
    )
    provider.verification_status = VerificationStatus.PENDING_VERIFICATION
    db.add(vr)
    db.commit()
    db.refresh(vr)

    vr = (
        db.query(VerificationRequest)
        .options(joinedload(VerificationRequest.provider).joinedload(ServiceProvider.category))
        .filter(VerificationRequest.id == vr.id)
        .first()
    )
    return _serialize_verification(vr)


@router.get("/verification/my-request", response_model=Optional[VerificationRequestResponse])
def get_my_verification_request(
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    provider = db.query(ServiceProvider).filter(ServiceProvider.user_id == current_user.id).first()
    if not provider:
        return None

    vr = (
        db.query(VerificationRequest)
        .options(joinedload(VerificationRequest.provider).joinedload(ServiceProvider.category))
        .filter(VerificationRequest.provider_id == provider.id)
        .order_by(VerificationRequest.submitted_at.desc())
        .first()
    )
    if not vr:
        return None
    return _serialize_verification(vr)


@router.get("/admin/verifications", response_model=List[VerificationRequestResponse])
def list_verification_requests(
    status_filter: Optional[VerificationStatus] = Query(default=None, alias="status"),
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    query = (
        db.query(VerificationRequest)
        .options(joinedload(VerificationRequest.provider).joinedload(ServiceProvider.category))
        .order_by(VerificationRequest.submitted_at.desc())
    )
    if status_filter is not None:
        query = query.filter(VerificationRequest.status == status_filter)
    requests = query.all()
    return [_serialize_verification(vr) for vr in requests]


@router.patch("/admin/verifications/{request_id}", response_model=VerificationRequestResponse)
def review_verification_request(
    request_id: int,
    payload: VerificationDecision,
    current_user: User = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    vr = (
        db.query(VerificationRequest)
        .options(joinedload(VerificationRequest.provider).joinedload(ServiceProvider.category))
        .filter(VerificationRequest.id == request_id)
        .first()
    )
    if not vr:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Verification request not found.",
        )

    new_status = VerificationStatus(payload.status)
    vr.status = new_status
    vr.admin_remarks = payload.admin_remarks.strip() if payload.admin_remarks else None
    vr.reviewed_by = current_user.id
    vr.reviewed_at = datetime.now(timezone.utc)

    if vr.provider:
        vr.provider.verification_status = new_status

    db.add(
        AuditLog(
            actor_id=current_user.id,
            action=f"VERIFICATION_{new_status.value}",
            target_entity="service_provider",
            target_id=vr.provider_id,
            details=vr.admin_remarks,
        )
    )
    db.commit()
    db.refresh(vr)
    return _serialize_verification(vr)
