import logging

from io import BytesIO
from uuid import uuid4
from pathlib import Path

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    HTTPException
)

from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models import User, Document
from auth import get_current_user

from schemas import (
    DocumentResponse,
    DownloadResponse,
    DocumentStats
)

from s3_service import (
    upload_file,
    delete_file,
    generate_download_url
)

from ai.document_processor import process_document
from ai.vector_store import delete_document_embeddings

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/documents",
    tags=["Documents"]
)

MAX_FILE_SIZE = 10 * 1024 * 1024


# -----------------------------------
# UPLOAD DOCUMENT
# -----------------------------------

@router.post(
    "/upload",
    response_model=DocumentResponse,
    status_code=201
)
def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    filename = Path(
        (file.filename or "").replace("\\", "/")
    ).name

    if not filename.lower().endswith(".pdf"):

        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    if len(filename) > 255:

        raise HTTPException(
            status_code=400,
            detail="Filename is too long"
        )

    content = file.file.read(MAX_FILE_SIZE + 1)

    file_size = len(content)

    if file_size == 0:

        raise HTTPException(
            status_code=400,
            detail="File is empty"
        )

    if file_size > MAX_FILE_SIZE:

        raise HTTPException(
            status_code=413,
            detail="Maximum file size is 10 MB"
        )

    if not content.startswith(b"%PDF-"):

        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file"
        )

    object_key = (
        f"users/{current_user.id}/{uuid4().hex}.pdf"
    )

    try:

        upload_file(
            BytesIO(content),
            object_key,
            "application/pdf"
        )

    except Exception:

        logger.exception("Storage upload failed")

        raise HTTPException(
            status_code=502,
            detail="Unable to upload document"
        )

    document = Document(
        user_id=current_user.id,
        filename=filename,
        object_key=object_key,
        file_size=file_size,
        content_type="application/pdf"
    )

    try:

        db.add(document)
        db.commit()

    except Exception:

        db.rollback()

        try:
            delete_file(object_key)

        except Exception:
            logger.exception("Storage cleanup failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to save document information"
        )

    
    db.refresh(document)

    # Automatically process PDF for AI
    try:

        result = process_document(
            pdf_bytes=content,
            user_id=current_user.id,
            document_id=document.id
        )

        logger.info(
            "Document processed successfully: %s",
            result
        )

    except Exception:

        logger.exception(
            "AI processing failed for document %s",
            document.id
        )

        try:
            delete_document_embeddings(
                current_user.id,
                document.id
            )
        except Exception:
            logger.exception("Vector cleanup failed")

    return document



# -----------------------------------
# LIST USER DOCUMENTS
# -----------------------------------

@router.get(
    "/",
    response_model=list[DocumentResponse]
)
def get_documents(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    documents = db.query(Document).filter(
        Document.user_id == current_user.id
    ).order_by(
        Document.created_at.desc()
    ).all()

    return documents


# -----------------------------------
# DOCUMENT STATISTICS
# -----------------------------------

@router.get(
    "/stats",
    response_model=DocumentStats
)
def get_document_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    total_documents, total_storage = db.query(
        func.count(Document.id),
        func.coalesce(
            func.sum(Document.file_size),
            0
        )
    ).filter(
        Document.user_id == current_user.id
    ).one()

    return {
        "total_documents": total_documents,
        "total_storage_bytes": total_storage
    }


# -----------------------------------
# GET SINGLE DOCUMENT
# -----------------------------------

@router.get(
    "/{document_id}",
    response_model=DocumentResponse
)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    return document


# -----------------------------------
# DOWNLOAD DOCUMENT
# -----------------------------------

@router.get(
    "/{document_id}/download",
    response_model=DownloadResponse
)
def download_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    try:

        url = generate_download_url(
            document.object_key
        )

        return {
            "download_url": url,
            "expires_in": 300
        }

    except Exception:

        logger.exception("URL generation failed")

        raise HTTPException(
            status_code=502,
            detail="Unable to generate download link"
        )


# -----------------------------------
# DELETE DOCUMENT
# -----------------------------------

@router.delete("/{document_id}")
def remove_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = db.query(Document).filter(
        Document.id == document_id,
        Document.user_id == current_user.id
    ).first()

    if not document:

        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )
    
    # Delete associated AI embeddings
    try:

        delete_document_embeddings(
            user_id=current_user.id,
            document_id=document.id
        )

    except Exception:

        logger.exception("Vector deletion failed")

        raise HTTPException(
            status_code=500,
            detail="Unable to delete AI embeddings"
        )

    try:

        delete_file(document.object_key)

    except Exception:

        logger.exception("Storage deletion failed")

        raise HTTPException(
            status_code=502,
            detail="Unable to delete stored document"
        )

    try:

        db.delete(document)
        db.commit()

    except Exception:

        db.rollback()
        logger.exception("Metadata deletion failed")

        raise HTTPException(
            status_code=500,
            detail="File removed but metadata cleanup failed. Retry deletion."
        )

    return {
        "message": "Document deleted successfully"
    }