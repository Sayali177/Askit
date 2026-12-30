
import re


def clean_text(text: str) -> str:

    # Remove soft hyphens
    text = text.replace("\u00ad", "")

    # Remove unnecessary whitespace
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def create_chunks(
    pages: list,
    chunk_size: int = 300,
    overlap: int = 50
):

    if chunk_size <= 0:
        raise ValueError("Chunk size must be positive.")

    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("Invalid chunk overlap.")

    chunks = []
    chunk_id = 0

    for page in pages:

        text = clean_text(page["text"])

        words = text.split()

        start = 0

        while start < len(words):

            end = min(start + chunk_size, len(words))

            chunk_text = " ".join(words[start:end])

            chunks.append({
                "chunk_id": chunk_id,
                "page_number": page["page_number"],
                "text": chunk_text,
                "word_count": end - start
            })

            chunk_id += 1

            if end == len(words):
                break

            start = end - overlap

    return chunks
