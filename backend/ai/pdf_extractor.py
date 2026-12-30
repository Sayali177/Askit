
import pymupdf


def extract_pdf_text(pdf_bytes: bytes):

    extracted_pages = []

    with pymupdf.open(
        stream=pdf_bytes,
        filetype="pdf"
    ) as document:

        if document.needs_pass:
            raise ValueError("Password-protected PDF is not supported.")

        for page_number, page in enumerate(document):

            text = page.get_text("text").strip()

            if text:

                extracted_pages.append({
                    "page_number": page_number + 1,
                    "text": text
                })

        total_pages = len(document)

    return {
        "total_pages": total_pages,
        "extracted_pages": len(extracted_pages),
        "pages": extracted_pages
    }
