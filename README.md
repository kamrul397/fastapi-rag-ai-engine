# DocuSense AI Studio

A ground-up Retrieval-Augmented Generation (RAG) and Semantic Search platform built with **FastAPI**, **Google GenAI SDK**, and **ChromaDB**—without high-level wrapper frameworks.

- **Live App:** https://fastapi-rag-ai-engine.onrender.com/app
- **API Docs (Swagger):** https://fastapi-rag-ai-engine.onrender.com/docs
- **Repository:** https://github.com/kamrul397/fastapi-rag-ai-engine

## Features

- **Document Ingestion & Chunking:** Splits text using a sliding window with configurable overlap and stores 3,072-dimensional vector embeddings in ChromaDB (`gemini-embedding-001`).
- **Semantic Vector Search:** Searches stored chunks using cosine similarity.
- **Grounded RAG Q&A:** Answers questions strictly from retrieved context with anti-hallucination guardrails (`gemini-3.5-flash-lite`).
- **Structured JSON Outputs:** Enforces type-safe responses with `found_in_context`, `confidence`, and `cited_chunk_ids` using Pydantic.
- **Real-Time Token Streaming:** Streams LLM responses over Server-Sent Events (SSE).
- **Integrated Web UI:** Interactive single-page studio served at `/app` with a built-in User Manual.

## Tech Stack

- **Backend:** Python, FastAPI, Uvicorn, Pydantic
- **AI & Vector DB:** Google GenAI SDK (`google-genai`), ChromaDB
- **Frontend:** HTML, CSS, JavaScript

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/app` | DocuSense AI Studio web interface |
| `POST` | `/api/documents/ingest` | Chunk text, generate embeddings, and store in ChromaDB |
| `POST` | `/api/documents/search` | Semantic vector search over stored chunks |
| `POST` | `/api/rag/ask` | Grounded RAG answer with source references |
| `POST` | `/api/rag/ask-structured` | RAG answer with strict Pydantic JSON schema |
| `POST` | `/api/generate` | Direct LLM generation |
| `POST` | `/api/generate-stream` | Real-time token streaming via SSE |

## Local Setup

1. Clone the repository:
   ```cmd
   git clone https://github.com/kamrul397/fastapi-rag-ai-engine.git
   cd fastapi-rag-ai-engine
   ```

2. Create and activate a virtual environment:
   ```cmd
   python -m venv .venv
   .venv\Scripts\activate.bat
   ```

3. Install dependencies:
   ```cmd
   pip install -r requirements.txt
   ```

4. Configure environment variables (copy `.env.example` to `.env` and add your Gemini API key):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

5. Run the server:
   ```cmd
   uvicorn app.main:app --reload
   ```
   Open http://localhost:8000/app in your browser.
