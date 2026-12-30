# AskIt – AI-Powered Document Assistant

> Upload it. Ask it. Know it.

AskIt is a full-stack AI-powered document management platform
that allows users to upload, organize and interact with PDF
documents through natural language questions.

It uses Retrieval-Augmented Generation (RAG) to retrieve
relevant information from documents and generate context-aware
answers using a Large Language Model.

## Features

- Secure user registration and login using JWT authentication
- Personal document management dashboard
- PDF upload, preview, download and deletion
- Drag-and-drop file upload
- S3-compatible object storage
- Automated PDF text extraction and chunking
- Vector embeddings and semantic similarity search
- RAG-based question answering
- AI-powered document summarization
- Interactive AI chat interface
- Document-specific question answering

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite, CSS |
| Backend | Python, FastAPI |
| Database | PostgreSQL, SQLAlchemy |
| Authentication | JWT |
| Vector Database | ChromaDB |
| Artificial Intelligence | Ollama, Llama 3.2 |
| AI Architecture | Retrieval-Augmented Generation |
| Object Storage | SeaweedFS, S3-compatible API |
| Containerization | Docker |
| API Testing | Swagger UI |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[JWT Authentication]
    C --> E[(PostgreSQL)]
    C --> F[S3 Object Storage]
    C --> G[PDF Text Extraction]
    G --> H[Text Chunking]
    H --> I[Embedding Model]
    I --> J[(ChromaDB)]
    B --> K[AI Question]
    K --> C
    C --> L[Semantic Search]
    J --> L
    L --> M[Retrieved Context]
    M --> N[Ollama Llama 3.2]
    N --> O[Generated Answer]
    O --> B
```

## How It Works

1. The user registers and logs into the application.
2. PDF documents are uploaded through the dashboard.
3. Documents are stored in S3-compatible object storage.
4. Text is extracted and divided into smaller chunks.
5. Text chunks are converted into vector embeddings.
6. Embeddings are stored in ChromaDB.
7. When a user asks a question, relevant chunks are retrieved
   using semantic similarity search.
8. The retrieved context and question are passed to the LLM.
9. The generated answer is displayed in the AI Assistant.

## Project Structure

```text
AskIt/
├── backend/
│   ├── ai/
│   ├── routers/
│   ├── auth.py
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── schemas.py
│   ├── s3_service.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   └── services/
│   └── package.json
├── .gitignore
└── README.md
```

## Local Installation

### Clone the repository

```bash
git clone https://github.com/Sayali177/Askit.git
cd Askit
```

### Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

Configure PostgreSQL, S3-compatible storage and the required
environment variables in a local `.env` file.

Install Ollama and download the language model:

```bash
ollama pull llama3.2:1b
```

Start the backend:

```bash
python -m uvicorn main:app --reload
```

### Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

### Application URLs

- Frontend: http://localhost:5173
- Backend: http://localhost:8000
- API Documentation: http://localhost:8000/docs

## Future Enhancements

- Complete cloud deployment
- Persistent cloud vector storage
- AI conversation history
- Support for additional document formats
- Automated testing and CI/CD

## Project Status

The application is developed and tested in a local environment.
Cloud deployment is currently in progress.

## Developer

Developed by Sayali Narwade

Artificial Intelligence and Data Science Engineering

GitHub: https://github.com/Sayali177
