
import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.extensions.assistant.rag_engine import (
    AssistantConfigurationError,
    KnowledgeRetrievalError,
)
from app.extensions.assistant.service import ask_assistant

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/assistant", tags=["AI Assistant"])


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)


class AssistantChatResponse(BaseModel):
    answer: str
    sources: list[dict]
    household_data_date: str


@router.post("/chat", response_model=AssistantChatResponse)
def chat_with_assistant(
    request: AssistantChatRequest,
    db: Session = Depends(get_db),
):
    try:
        return ask_assistant(db, request.message)

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except AssistantConfigurationError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        ) from exc

    except KnowledgeRetrievalError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except RuntimeError as exc:
        logger.exception("Assistant request failed.")
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        logger.exception("Unexpected assistant route error.")
        raise HTTPException(
            status_code=500,
            detail="Something went wrong while processing your question.",
        ) from exc
