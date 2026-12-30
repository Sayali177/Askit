
import chromadb

from pathlib import Path
from functools import lru_cache
from ai.embedding_service import generate_query_embedding


BASE_DIR = Path(__file__).resolve().parent.parent


@lru_cache(maxsize=1)
def get_collection():

    client = chromadb.PersistentClient(
        path=str(BASE_DIR / "chroma_data")
    )

    return client.get_or_create_collection(
        name="Askit_documents",
        embedding_function=None,
        metadata={"hnsw:space": "cosine"}
    )


def store_document_embeddings(
    user_id,
    document_id,
    chunks,
    embeddings
):

    if len(chunks) != len(embeddings):
        raise ValueError("Embedding count mismatch")

    if not chunks:
        return 0

    collection = get_collection()

    collection.upsert(

        ids=[
            f"user_{user_id}_doc_{document_id}_chunk_{c['chunk_id']}"
            for c in chunks
        ],

        documents=[
            c["text"] for c in chunks
        ],

        embeddings=embeddings,

        metadatas=[
            {
                "user_id": user_id,
                "document_id": document_id,
                "page_number": c["page_number"],
                "chunk_id": c["chunk_id"]
            }
            for c in chunks
        ]
    )

    return len(chunks)


def search_documents(
    user_id,
    question,
    document_id=None,
    top_k=3
):

    collection = get_collection()

    filters = {"user_id": user_id}

    if document_id is not None:

        filters = {
            "$and": [
                {"user_id": user_id},
                {"document_id": document_id}
            ]
        }

    query_embedding = generate_query_embedding(
        question
    )

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=top_k,
        where=filters,
        include=[
            "documents",
            "metadatas",
            "distances"
        ]
    )

    matches = []

    for text, metadata, distance in zip(
        results["documents"][0],
        results["metadatas"][0],
        results["distances"][0]
    ):

        matches.append({
            "text": text,
            "document_id": metadata["document_id"],
            "page_number": metadata["page_number"],
            "similarity": round(1 - distance, 4)
        })

    return matches


def delete_document_embeddings(
    user_id,
    document_id
):

    get_collection().delete(
        where={
            "$and": [
                {"user_id": user_id},
                {"document_id": document_id}
            ]
        }
    )


def count_embeddings():

    return get_collection().count()
