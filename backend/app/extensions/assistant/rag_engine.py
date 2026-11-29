
import json
import logging
from pathlib import Path
from threading import Lock

import numpy as np
from google import genai
from google.genai import types

from app.core.config import (
    GEMINI_API_KEY,
    GEMINI_EMBEDDING_MODEL,
)

logger = logging.getLogger(__name__)

KNOWLEDGE_FILE = Path(__file__).resolve().parent / "knowledge.json"

_client = None
_knowledge_vectors = None
_knowledge_documents = None

_client_lock = Lock()
_embedding_lock = Lock()


class AssistantConfigurationError(Exception):
    pass


class KnowledgeRetrievalError(Exception):
    pass


def get_gemini_client():
    global _client

    if not GEMINI_API_KEY:
        raise AssistantConfigurationError(
            "Gemini API key is not configured. Add GEMINI_API_KEY to backend .env."
        )

    if _client is None:
        with _client_lock:
            if _client is None:
                _client = genai.Client(api_key=GEMINI_API_KEY)

    return _client


def load_knowledge():
    if not KNOWLEDGE_FILE.exists():
        raise KnowledgeRetrievalError(
            "Assistant knowledge file was not found."
        )

    try:
        with KNOWLEDGE_FILE.open("r", encoding="utf-8") as file:
            documents = json.load(file)

        if not isinstance(documents, list) or not documents:
            raise ValueError("Knowledge base is empty or invalid.")

        for document in documents:
            if not all(
                document.get(field)
                for field in ("id", "title", "content", "source")
            ):
                raise ValueError("A knowledge document has missing fields.")

        return documents

    except (OSError, json.JSONDecodeError, ValueError) as exc:
        logger.exception("Could not load assistant knowledge base.")
        raise KnowledgeRetrievalError(
            "Could not load the assistant knowledge base."
        ) from exc


def generate_embeddings(texts, task_type):
    if not texts:
        return np.empty((0, 0), dtype=np.float32)

    client = get_gemini_client()

    try:
        response = client.models.embed_content(
            model=GEMINI_EMBEDDING_MODEL,
            contents=texts,
            config=types.EmbedContentConfig(
                task_type=task_type,
                output_dimensionality=768,
            ),
        )

        vectors = [
            np.asarray(item.values, dtype=np.float32)
            for item in response.embeddings
        ]

        matrix = np.vstack(vectors)

        if not np.isfinite(matrix).all():
            raise ValueError("Embedding contains invalid values.")

        norms = np.linalg.norm(matrix, axis=1, keepdims=True)

        if np.any(norms == 0):
            raise ValueError("Embedding contains a zero vector.")

        return matrix / norms

    except Exception as exc:
        logger.exception("Gemini embedding generation failed.")
        raise KnowledgeRetrievalError(
            "Could not generate embeddings. Check Gemini API configuration and availability."
        ) from exc


def initialize_knowledge_index():
    global _knowledge_vectors, _knowledge_documents

    if _knowledge_vectors is not None:
        return

    with _embedding_lock:
        if _knowledge_vectors is not None:
            return

        documents = load_knowledge()

        document_texts = [
            f"Title: {doc['title']}\nContent: {doc['content']}"
            for doc in documents
        ]

        vectors = generate_embeddings(
            document_texts,
            task_type="RETRIEVAL_DOCUMENT",
        )

        _knowledge_documents = documents
        _knowledge_vectors = vectors

        logger.info(
            "Assistant knowledge index initialized with %d documents.",
            len(documents),
        )


def retrieve_knowledge(question: str, top_k: int = 3) -> list[dict]:
    question = question.strip()

    if not question:
        return []

    try:
        initialize_knowledge_index()

        query_vector = generate_embeddings(
            [question],
            task_type="RETRIEVAL_QUERY",
        )[0]

        similarities = np.dot(_knowledge_vectors, query_vector)

        best_indices = np.argsort(similarities)[::-1][:top_k]

        results = []

        for index in best_indices:
            document = _knowledge_documents[int(index)]

            results.append({
                "id": document["id"],
                "title": document["title"],
                "content": document["content"],
                "source": document["source"],
                "similarity": round(float(similarities[index]), 4),
            })

        return results

    except (AssistantConfigurationError, KnowledgeRetrievalError):
        raise

    except Exception as exc:
        logger.exception("Knowledge retrieval failed.")
        raise KnowledgeRetrievalError(
            "An unexpected error occurred during knowledge retrieval."
        ) from exc
