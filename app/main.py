import os
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from google.genai import types

from app.core.ai_client import client, DEFAULT_MODEL
from app.schemas.chat import (
    PromptRequest, 
    PromptResponse,
    IngestDocumentRequest,
    IngestDocumentResponse,
    SearchRequest,
    SearchResponse,
    RAGRequest,
    RAGResponse,
    StructuredRAGResponse
)
from app.services.chunker import chunk_text
from app.services.vector_store import add_chunks_to_vector_store, search_similar_chunks
from app.services.rag import generate_rag_answer, generate_structured_rag_answer

# FastAPI অ্যাপ ইনিশিয়ালাইজেশন
app = FastAPI(
    title="DocuSense AI API",
    description="Ground-Up RAG & AI Engineering System",
    version="1.0.0"
)

# CORS Middleware (যাতে যেকোনো ফ্রন্টএন্ড বা ক্লায়েন্ট নির্বিঘ্নে কল করতে পারে)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# স্ট্যাটিক ফোল্ডারের পাথ নির্ধারণ ও মাউন্ট
STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
os.makedirs(STATIC_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


@app.get("/")
def health_check():
    return {
        "status": "online",
        "service": "DocuSense AI Studio",
        "frontend_url": "/app",
        "docs_url": "/docs"
    }


# ফ্রন্টএন্ড ওয়েব অ্যাপ রুট
@app.get("/app")
def serve_frontend():
    index_file = os.path.join(STATIC_DIR, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "Frontend UI is being initialized. Please refresh in a moment."}


# ৩. সাধারণ AI কল এন্ডপয়েন্ট
@app.post("/api/generate", response_model=PromptResponse)
def generate_text(request: PromptRequest):
    try:
        config = types.GenerateContentConfig(
            system_instruction=(
                "You are DocuSense, an expert AI Engineering Mentor. "
                "Explain concepts clearly, concisely, and practically."
            ),
            temperature=request.temperature,
            max_output_tokens=1000
        )

        response = client.models.generate_content(
            model=DEFAULT_MODEL,
            contents=request.prompt,
            config=config
        )

        return PromptResponse(
            model=DEFAULT_MODEL,
            temperature=request.temperature,
            response_text=response.text or "No response generated."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ৪. টোকেন বাই টোকেন রিয়েলটাইম স্ট্রিমিং এন্ডপয়েন্ট (SSE)
@app.post("/api/generate-stream")
def generate_text_stream(request: PromptRequest):
    def token_stream_generator():
        try:
            config = types.GenerateContentConfig(
                system_instruction="You are DocuSense, a helpful AI Engineering Mentor.",
                temperature=request.temperature,
                max_output_tokens=1000
            )

            response_stream = client.models.generate_content_stream(
                model=DEFAULT_MODEL,
                contents=request.prompt,
                config=config
            )

            for chunk in response_stream:
                if chunk.text:
                    yield f"data: {chunk.text}\n\n"
        except Exception as e:
            yield f"data: [ERROR: {str(e)}]\n\n"

    return StreamingResponse(token_stream_generator(), media_type="text/event-stream")


# ৫. ডকুমেন্ট ইনজেস্ট এন্ডপয়েন্ট
@app.post("/api/documents/ingest", response_model=IngestDocumentResponse)
def ingest_document(request: IngestDocumentRequest):
    try:
        chunks = chunk_text(
            text=request.content,
            chunk_size=request.chunk_size,
            chunk_overlap=request.chunk_overlap
        )
        added_count = add_chunks_to_vector_store(chunks=chunks, source_name=request.title)

        return IngestDocumentResponse(
            status="success",
            document_title=request.title,
            chunks_created=added_count
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ৬. সেমান্টিক ভেক্টর সার্চ এন্ডপয়েন্ট
@app.post("/api/documents/search", response_model=SearchResponse)
def search_documents(request: SearchRequest):
    try:
        results = search_similar_chunks(query=request.query, n_results=request.top_k)
        return SearchResponse(
            query=request.query,
            results=results
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ৭. RAG কোশ্চেন-অ্যান্সারিং এন্ডপয়েন্ট
@app.post("/api/rag/ask", response_model=RAGResponse)
def ask_rag(request: RAGRequest):
    try:
        result = generate_rag_answer(
            question=request.question,
            top_k=request.top_k,
            temperature=request.temperature
        )
        return RAGResponse(
            question=request.question,
            answer=result["answer"],
            sources=result["sources"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ৮. স্ট্রাকচার্ড RAG এন্ডপয়েন্ট
@app.post("/api/rag/ask-structured", response_model=StructuredRAGResponse)
def ask_rag_structured(request: RAGRequest):
    try:
        result = generate_structured_rag_answer(
            question=request.question,
            top_k=request.top_k,
            temperature=request.temperature
        )
        return StructuredRAGResponse(
            question=request.question,
            data=result["data"],
            retrieved_sources=result["sources"]
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
