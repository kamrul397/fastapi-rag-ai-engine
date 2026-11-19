from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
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
from app.services.rag import generate_rag_answer, generate_structured_rag_answer    

from app.services.chunker import chunk_text
from app.services.vector_store import add_chunks_to_vector_store, search_similar_chunks

# FastAPI অ্যাপ ইনিশিয়ালাইজেশন
app = FastAPI(
    title="DocuSense AI API",
    description="Ground-Up RAG & AI Engineering System",
    version="0.1.0"
)


@app.get("/")
def health_check():
    return {
        "status": "online",
        "service": "DocuSense AI",
        "message": "AI Engineering Environment is ready!"
    }


# ৩. আমাদের প্রথম AI কল এন্ডপয়েন্ট
@app.post("/api/generate", response_model=PromptResponse)
def generate_text(request: PromptRequest):
    """
    Direct LLM generation using Google GenAI SDK.
    Demonstrates System Instructions and Temperature control.
    """
    try:
        # মডেলের জন্য কনফিগারেশন তৈরি করছি
        config = types.GenerateContentConfig(
            system_instruction=(
                "You are DocuSense, an expert AI Engineering Mentor. "
                "Explain concepts clearly, concisely, and practically."
            ),
            temperature=request.temperature,
            max_output_tokens=1000
        )

        # গুগলের মডেলে সরাসরি API কল পাঠাচ্ছি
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
        # কোনো কারণে API কী ভুল বা লিমিট শেষ হলে স্পষ্ট এরর জানানো
        raise HTTPException(status_code=500, detail=str(e))


# ৪. টোকেন বাই টোকেন রিয়েলটাইম স্ট্রিমিং এন্ডপয়েন্ট (SSE)
@app.post("/api/generate-stream")
def generate_text_stream(request: PromptRequest):
    """
    Streams LLM output token-by-token in real time using Server-Sent Events (SSE).
    Uses client.models.generate_content_stream and Python's yield generator.
    """
    def token_stream_generator():
        try:
            config = types.GenerateContentConfig(
                system_instruction="You are DocuSense, a helpful AI Engineering Mentor.",
                temperature=request.temperature,
                max_output_tokens=1000
            )

            # লক্ষ্য করুন: generate_content এর জায়গায় generate_content_stream
            response_stream = client.models.generate_content_stream(
                model=DEFAULT_MODEL,
                contents=request.prompt,
                config=config
            )

            # প্রতিটি টোকেন পাওয়া মাত্রই SSE ফরম্যাটে ব্রাউজারে yield করছি
            for chunk in response_stream:
                if chunk.text:
                    # SSE এর স্ট্যান্ডার্ড ফরম্যাট হলো "data: <content>\n\n"
                    yield f"data: {chunk.text}\n\n"

        except Exception as e:
            yield f"data: [ERROR: {str(e)}]\n\n"

    # HTTP হেডার সেট করছি text/event-stream যাতে ব্রাউজার বুঝতে পারে এটি লাইভ স্ট্রিম
    return StreamingResponse(token_stream_generator(), media_type="text/event-stream")



# ৫. ডকুমেন্ট ইনজেস্ট এন্ডপয়েন্ট (টেক্সট -> চাঙ্কিং -> ভেক্টর -> ChromaDB)
@app.post("/api/documents/ingest", response_model=IngestDocumentResponse)
def ingest_document(request: IngestDocumentRequest):
    """
    Ingests raw text: breaks it into overlapping chunks, generates embeddings,
    and indexes them in ChromaDB vector store.
    """
    try:
        # ১. টেক্সট চাঙ্ক করছি
        chunks = chunk_text(
            text=request.content,
            chunk_size=request.chunk_size,
            chunk_overlap=request.chunk_overlap
        )

        # ২. ভেক্টর তৈরি করে ChromaDB-তে সেভ করছি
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
    """
    Takes a query, generates its embedding, and returns top-K nearest matching chunks.
    """
    try:
        results = search_similar_chunks(query=request.query, n_results=request.top_k)
        return SearchResponse(
            query=request.query,
            results=results
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ৭. RAG কোশ্চেন-অ্যান্সারিং এন্ডপয়েন্ট (Search + Context Injection + LLM Answer)
@app.post("/api/rag/ask", response_model=RAGResponse)
def ask_rag(request: RAGRequest):
    """
    Retrieval-Augmented Generation (RAG):
    Retrieves facts from ChromaDB and forces LLM to answer strictly from those facts.
    """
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
# ৮. স্ট্রাকচার্ড RAG এন্ডপয়েন্ট (Type-Safe JSON for Frontend Consumption)
@app.post("/api/rag/ask-structured", response_model=StructuredRAGResponse)
def ask_rag_structured(request: RAGRequest):
    """
    RAG with Guaranteed Structured JSON Output:
    Returns answer, found_in_context flag, confidence rating, and cited IDs.
    """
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