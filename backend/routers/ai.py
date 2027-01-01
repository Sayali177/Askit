import traceback
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from auth import get_current_user
from ai.rag_service import ask_document


router = APIRouter(
    prefix="/ai",
    tags=["AI Assistant"]
)


class QuestionRequest(BaseModel):

    question: str = Field(
        min_length=1,
        max_length=2000
    )

    document_id: int | None = None


@router.post("/ask")
def ask_ai(
    request: QuestionRequest,
    current_user=Depends(get_current_user)
):

    if not request.question.strip():

        raise HTTPException(
            status_code=400,
            detail="Question cannot be empty."
        )

    try:

        result = ask_document(
            user_id=current_user.id,
            question=request.question,
            document_id=request.document_id
        )

        return result

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail="Unable to generate an AI response."
        )
