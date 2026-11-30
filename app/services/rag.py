from typing import Dict, Any, List
from google.genai import types

from app.core.ai_client import client, DEFAULT_MODEL
from app.services.vector_store import search_similar_chunks
from app.schemas.chat import StructuredRAGAnswer


def generate_rag_answer(question: str, top_k: int = 3, temperature: float = 0.1) -> Dict[str, Any]:
    """
    Complete RAG workflow:
    1. Retrieve relevant context chunks from ChromaDB using semantic search.
    2. Format the context into a grounded prompt with strict anti-hallucination guardrails.
    3. Generate the factual answer using Gemini LLM.
    """
    # Step 1: Retrieval (Fetch top matching chunks from ChromaDB)
    retrieved_chunks = search_similar_chunks(query=question, n_results=top_k)

    if not retrieved_chunks:
        return {
            "answer": "No relevant documents found in the database. Please ingest some documents first.",
            "sources": []
        }

    # Step 2: Augmentation (Format context chunks)
    context_blocks = []
    for chunk in retrieved_chunks:
        chunk_header = f"[Source: {chunk['metadata'].get('source', 'Unknown')} | ID: {chunk['id']}]"
        context_blocks.append(f"{chunk_header}\n{chunk['content']}")

    formatted_context = "\n\n---\n\n".join(context_blocks)

    # Step 3: Prompt Grounding & Guardrails
    system_instruction = (
        "You are DocuSense, a precise, factual AI Assistant.\n"
        "Your task is to answer the user's question STRICTLY based on the provided Context.\n\n"
        "STRICT RULES:\n"
        "1. Do NOT assume, invent, or extrapolate information outside the Context.\n"
        "2. If the Context does not contain the answer, say: 'I do not have enough information in the provided documents to answer this.'\n"
        "3. At the end of your answer, explicitly list the Chunk IDs you used as sources (e.g., Sources: chunk_1)."
    )

    user_prompt = (
        f"Context Information:\n"
        f"---------------------\n"
        f"{formatted_context}\n"
        f"---------------------\n\n"
        f"User Question: {question}\n\n"
        f"Grounded Answer:"
    )

    # Step 4: LLM Generation with Low Temperature
    config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        temperature=temperature,
        max_output_tokens=800
    )

    response = client.models.generate_content(
        model=DEFAULT_MODEL,
        contents=user_prompt,
        config=config
    )

    return {
        "answer": response.text or "No answer generated.",
        "sources": [
            {
                "id": chunk["id"],
                "source": chunk["metadata"].get("source", "Unknown"),
                "similarity_score": chunk["similarity_score"]
            }
            for chunk in retrieved_chunks
        ]
    }


def generate_structured_rag_answer(question: str, top_k: int = 3, temperature: float = 0.1) -> Dict[str, Any]:
    """
    RAG with Constrained JSON Decoding:
    Forces the LLM to output a validated StructuredRAGAnswer JSON object.
    """
    retrieved_chunks = search_similar_chunks(query=question, n_results=top_k)

    if not retrieved_chunks:
        return {
            "data": StructuredRAGAnswer(
                answer="No relevant documents found in the database. Please ingest some documents first.",
                found_in_context=False,
                confidence="low",
                cited_chunk_ids=[]
            ),
            "sources": []
        }

    context_blocks = []
    for chunk in retrieved_chunks:
        chunk_header = f"[Source: {chunk['metadata'].get('source', 'Unknown')} | ID: {chunk['id']}]"
        context_blocks.append(f"{chunk_header}\n{chunk['content']}")

    formatted_context = "\n\n---\n\n".join(context_blocks)

    system_instruction = (
        "You are DocuSense, a precise factual engine.\n"
        "Answer the question based ONLY on the provided context.\n"
        "If the answer is found in the context, set found_in_context=True, confidence='high', and cite the chunk IDs.\n"
        "If NOT found, set found_in_context=False, confidence='low', and cited_chunk_ids=[]."
    )

    user_prompt = f"Context:\n{formatted_context}\n\nQuestion: {question}"

    config = types.GenerateContentConfig(
        system_instruction=system_instruction,
        temperature=temperature,
        response_mime_type="application/json",
        response_schema=StructuredRAGAnswer,
        max_output_tokens=600
    )

    response = client.models.generate_content(
        model=DEFAULT_MODEL,
        contents=user_prompt,
        config=config
    )

    structured_data = StructuredRAGAnswer.model_validate_json(response.text)

    return {
        "data": structured_data,
        "sources": [
            {
                "id": chunk["id"],
                "source": chunk["metadata"].get("source", "Unknown"),
                "similarity_score": chunk["similarity_score"]
            }
            for chunk in retrieved_chunks
        ]
    }
