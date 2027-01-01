import json

from sqlalchemy import text
from database import engine
from ai.embedding_service import generate_query_embedding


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

    with engine.begin() as conn:
        for chunk, embedding in zip(chunks, embeddings):

            conn.execute(
                text("""
                    INSERT INTO document_embeddings (
                        id, user_id, document_id,
                        page_number, chunk_id,
                        content, embedding
                    )
                    VALUES (
                        :id, :user_id, :document_id,
                        :page_number, :chunk_id,
                        :content, CAST(:embedding AS vector)
                    )
                    ON CONFLICT (id) DO UPDATE SET
                        content = EXCLUDED.content,
                        embedding = EXCLUDED.embedding
                """),
                {
                    "id": (
                        f"user_{user_id}_doc_{document_id}"
                        f"_chunk_{chunk['chunk_id']}"
                    ),
                    "user_id": user_id,
                    "document_id": document_id,
                    "page_number": chunk["page_number"],
                    "chunk_id": chunk["chunk_id"],
                    "content": chunk["text"],
                    "embedding": json.dumps(
                        [float(x) for x in embedding]
                    )
                }
            )

    return len(chunks)


def search_documents(
    user_id,
    question,
    document_id=None,
    top_k=3
):
    query_embedding = generate_query_embedding(question)

    query = """
        SELECT
            content,
            document_id,
            page_number,
            1 - (
                embedding <=> CAST(:embedding AS vector)
            ) AS similarity
        FROM document_embeddings
        WHERE user_id = :user_id
    """

    params = {
        "user_id": user_id,
        "embedding": json.dumps(
            [float(x) for x in query_embedding]
        ),
        "top_k": top_k
    }

    if document_id is not None:
        query += " AND document_id = :document_id"
        params["document_id"] = document_id

    query += """
        ORDER BY embedding <=> CAST(:embedding AS vector)
        LIMIT :top_k
    """

    with engine.connect() as conn:
        results = conn.execute(
            text(query), params
        ).mappings().all()

    return [
        {
            "text": row["content"],
            "document_id": row["document_id"],
            "page_number": row["page_number"],
            "similarity": round(float(row["similarity"]), 4)
        }
        for row in results
    ]


def delete_document_embeddings(user_id, document_id):

    with engine.begin() as conn:
        conn.execute(
            text("""
                DELETE FROM document_embeddings
                WHERE user_id = :user_id
                AND document_id = :document_id
            """),
            {
                "user_id": user_id,
                "document_id": document_id
            }
        )


def count_embeddings():

    with engine.connect() as conn:
        return conn.execute(
            text("SELECT COUNT(*) FROM document_embeddings")
        ).scalar_one()