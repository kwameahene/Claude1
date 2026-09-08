from pathlib import Path


def extract_text(path: str) -> str:
    ext = Path(path).suffix.lower()
    if ext == ".pdf":
        import pdfplumber

        with pdfplumber.open(path) as pdf:
            return "\n".join(page.extract_text() or "" for page in pdf.pages)
    elif ext == ".docx":
        import docx

        return "\n".join(p.text for p in docx.Document(path).paragraphs)
    elif ext in (".txt", ".md"):
        return Path(path).read_text(encoding="utf-8")
    raise ValueError(f"Unsupported resume format: {ext}")
