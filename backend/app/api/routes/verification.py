from datetime import datetime, timedelta, timezone
import os
from pathlib import Path
from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session, joinedload

from app.api.deps import require_roles
from app.core.cache import cache_invalidate_prefix
from app.core.security import create_signed_doc_token, verify_signed_doc_token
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

PRIVATE_KYC_DIR = Path(__file__).resolve().parents[3] / "private_kyc"
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB


def _save_kyc_file(upload: Optional[UploadFile], provider_id: int, doc_type: str) -> Optional[str]:
    if not upload or not upload.filename:
        return None
    ext = Path(upload.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type for {doc_type}. Allowed: PDF, JPG, PNG.",
        )
    content = upload.file.read()
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"{doc_type} exceeds the 5 MB file size limit.",
        )
    PRIVATE_KYC_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = f"provider_{provider_id}_{doc_type}_{uuid.uuid4().hex[:10]}{ext}"
    target_path = PRIVATE_KYC_DIR / safe_name
    target_path.write_bytes(content)
    return str(target_path)


def _signed_url(req_id: int, doc_type: str, file_path: Optional[str]) -> Optional[str]:
    if not file_path or not os.path.exists(file_path):
        return None
    sig = create_signed_doc_token(req_id, doc_type, ttl_seconds=300)
    return f"/api/v1/admin/verifications/{req_id}/document/{doc_type}?sig={sig}"


def _serialize_verification(
    vr: VerificationRequest, include_signed_urls: bool = False
) -> VerificationRequestResponse:
    return VerificationRequestResponse(
        id=vr.id,
        provider_id=vr.provider_id,
        provider_name=vr.provider.business_name if vr.provider else "Provider",
        category_name=vr.provider.category.name if (vr.provider and vr.provider.category) else "Service",
        city=vr.provider.city if vr.provider else "",
        description=vr.description,
        reference_number=vr.reference_number,
        additional_info=vr.additional_info,
        id_proof_type=vr.id_proof_type,
        id_proof_url=_signed_url(vr.id, "id_proof", vr.id_proof_path) if include_signed_urls else None,
        address_proof_url=(
            _signed_url(vr.id, "address_proof", vr.address_proof_path) if include_signed_urls else None
        ),
        certificate_url=(
            _signed_url(vr.id, "certificate", vr.certificate_path) if include_signed_urls else None
        ),
        status=vr.status,
        admin_remarks=vr.admin_remarks,
        reviewed_by=vr.reviewed_by,
        submitted_at=vr.submitted_at,
        reviewed_at=vr.reviewed_at,
    )


def _validate_can_request_verification(provider: Optional[ServiceProvider]) -> ServiceProvider:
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
    return provider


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
    provider = _validate_can_request_verification(
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category))
        .filter(ServiceProvider.user_id == current_user.id)
        .first()
    )

    vr = VerificationRequest(
        provider_id=provider.id,
        description=payload.description.strip(),
        reference_number=payload.reference_number.strip() if payload.reference_number else None,
        additional_info=payload.additional_info.strip() if payload.additional_info else None,
        id_proof_type=payload.id_proof_type.strip() if payload.id_proof_type else None,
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


@router.post(
    "/verification/upload",
    response_model=VerificationRequestResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_verification_with_documents(
    description: str = Form(..., min_length=10, max_length=1000),
    reference_number: Optional[str] = Form(default=None),
    additional_info: Optional[str] = Form(default=None),
    id_proof_type: Optional[str] = Form(default="Masked Aadhaar"),
    id_proof: Optional[UploadFile] = File(default=None),
    address_proof: Optional[UploadFile] = File(default=None),
    certificate: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(require_roles(UserRole.PROVIDER)),
    db: Session = Depends(get_db),
):
    provider = _validate_can_request_verification(
        db.query(ServiceProvider)
        .options(joinedload(ServiceProvider.category))
        .filter(ServiceProvider.user_id == current_user.id)
        .first()
    )

    id_path = _save_kyc_file(id_proof, provider.id, "id_proof")
    addr_path = _save_kyc_file(address_proof, provider.id, "address_proof")
    cert_path = _save_kyc_file(certificate, provider.id, "certificate")

    vr = VerificationRequest(
        provider_id=provider.id,
        description=description.strip(),
        reference_number=reference_number.strip() if reference_number else None,
        additional_info=additional_info.strip() if additional_info else None,
        id_proof_type=id_proof_type.strip() if id_proof_type else None,
        id_proof_path=id_path,
        address_proof_path=addr_path,
        certificate_path=cert_path,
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
    return [_serialize_verification(vr, include_signed_urls=True) for vr in requests]


@router.get("/admin/verifications/{request_id}/document/{doc_type}")
def view_kyc_document(
    request_id: int,
    doc_type: str,
    sig: str = Query(...),
    db: Session = Depends(get_db),
):
    if doc_type not in {"id_proof", "address_proof", "certificate"}:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid document type.")

    if not verify_signed_doc_token(sig, request_id, doc_type):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Signed document link is invalid or expired.",
        )

    vr = db.query(VerificationRequest).filter(VerificationRequest.id == request_id).first()
    if not vr:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Request not found.")

    path_map = {
        "id_proof": vr.id_proof_path,
        "address_proof": vr.address_proof_path,
        "certificate": vr.certificate_path,
    }
    file_path = path_map.get(doc_type)
    if not file_path or not os.path.exists(file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file not found.")

    return FileResponse(file_path)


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
    if new_status in (VerificationStatus.REJECTED, VerificationStatus.REVOKED) and (
        not payload.admin_remarks or not payload.admin_remarks.strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Admin remarks are required when marking a request as {new_status.value}.",
        )

    now = datetime.now(timezone.utc)
    vr.status = new_status
    vr.admin_remarks = payload.admin_remarks.strip() if payload.admin_remarks else None
    vr.reviewed_by = current_user.id
    vr.reviewed_at = now

    if vr.provider:
        vr.provider.verification_status = new_status
        if new_status == VerificationStatus.VERIFIED:
            vr.provider.verified_at = now
            vr.provider.verification_expires_at = now + timedelta(days=365)
        else:
            vr.provider.verified_at = None
            vr.provider.verification_expires_at = None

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
    cache_invalidate_prefix("providers:")
    return _serialize_verification(vr, include_signed_urls=True)
