
from ai.pdf_extractor import extract_pdf_text
from ai.text_processor import create_chunks
from ai.embedding_service import (
    generate_embeddings,
    get_embedding_model
)
from ai.vector_store import (
    store_document_embeddings,
    delete_document_embeddings
)


def process_document(
    pdf_bytes,
    user_id,
    document_id
):

    # Extract text from PDF
    result = extract_pdf_text(pdf_bytes)

    # Create initial chunks
    chunks = create_chunks(
        result["pages"],
        chunk_size=120,
        overlap=25
    )

    if not chunks:
        raise ValueError(
            "No readable text found in PDF."
        )

    # Load embedding model and tokenizer
    model = get_embedding_model()
    tokenizer = model.tokenizer

    max_tokens = model.max_seq_length
    safe_chunks = []

    # Automatically split oversized chunks
    def split_text(text):

        tokens = tokenizer.encode(
            text,
            add_special_tokens=True,
            verbose=False
        )

        if len(tokens) <= max_tokens:
            return [text]

        midpoint = len(text) // 2

        # Prefer splitting at a word boundary
        split_at = text.rfind(" ", 0, midpoint)

        if split_at <= 0:
            split_at = midpoint

        if split_at <= 0:
            raise ValueError(
                "Unable to split oversized text."
            )

        left = text[:split_at].strip()
        right = text[split_at:].strip()

        return (
            split_text(left) +
            split_text(right)
        )

    for chunk in chunks:

        parts = split_text(chunk["text"])

        for part in parts:

            if not part.strip():
                continue

            new_chunk = chunk.copy()

            new_chunk["chunk_id"] = len(safe_chunks)
            new_chunk["text"] = part
            new_chunk["word_count"] = len(part.split())

            safe_chunks.append(new_chunk)

    if not safe_chunks:
        raise ValueError("No valid chunks generated.")

    # Generate embeddings
    texts = [
        chunk["text"]
        for chunk in safe_chunks
    ]

    embeddings = generate_embeddings(texts)

    # Remove previous embeddings
    delete_document_embeddings(
        user_id,
        document_id
    )

    # Store new embeddings
    stored = store_document_embeddings(
        user_id=user_id,
        document_id=document_id,
        chunks=safe_chunks,
        embeddings=embeddings
    )

    print("PDF processed successfully!")
    print("Document ID:", document_id)
    print("Total pages:", result["total_pages"])
    print("Original chunks:", len(chunks))
    print("Safe chunks:", len(safe_chunks))

    return {
        "status": "processed",
        "total_pages": result["total_pages"],
        "total_chunks": len(safe_chunks),
        "stored_embeddings": stored
    }
