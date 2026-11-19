from pydantic import BaseModel, Field

# ইনপুট রিকোয়েস্ট স্কিমা
class PromptRequest(BaseModel):
    prompt: str = Field(..., description="The question or prompt to send to the LLM", min_length=2)
    temperature: float = Field(0.2, ge=0.0, le=2.0, description="Randomness: 0.0 is deterministic, 1.0 is creative")

# আউটপুট রেসপন্স স্কিমা
class PromptResponse(BaseModel):
    model: str
    temperature: float
    response_text: str

from typing import List, Dict, Any

# ৩. ডকুমেন্ট ইনজেস্ট (আপলোড ও সেভ) রিকোয়েস্ট ও রেসপন্স
class IngestDocumentRequest(BaseModel):
    title: str = Field(..., description="Name or title of the document", min_length=2)
    content: str = Field(..., description="Full text content of the document", min_length=10)
    chunk_size: int = Field(300, ge=50, le=2000, description="Characters per chunk")
    chunk_overlap: int = Field(50, ge=0, le=500, description="Overlapping characters")

class IngestDocumentResponse(BaseModel):
    status: str
    document_title: str
    chunks_created: int


# ৪. সিমিলারিটি সার্চ রিকোয়েস্ট ও রেসপন্স
class SearchRequest(BaseModel):
    query: str = Field(..., description="Search query to match semantically", min_length=2)
    top_k: int = Field(3, ge=1, le=10, description="Number of relevant chunks to retrieve")

class SearchResultItem(BaseModel):
    id: str
    content: str
    metadata: Dict[str, Any]
    similarity_score: float

class SearchResponse(BaseModel):
    query: str
    results: List[SearchResultItem]


# ৫. RAG কোয়েরি রিকোয়েস্ট ও রেসপন্স
class RAGRequest(BaseModel):
    question: str = Field(..., description="The question you want to ask based on stored documents", min_length=2)
    top_k: int = Field(3, ge=1, le=10, description="How many relevant chunks to retrieve for context")
    temperature: float = Field(0.1, ge=0.0, le=1.0, description="Low temperature prevents hallucinations")

class RAGSource(BaseModel):
    id: str
    source: str
    similarity_score: float

class RAGResponse(BaseModel):
    question: str
    answer: str
    sources: List[RAGSource]


from typing import Literal

# ৬. AI মডেলের কাছ থেকে আসা বাধ্যতামূলক স্ট্রাকচার্ড JSON স্কিমা
class StructuredRAGAnswer(BaseModel):
    answer: str = Field(..., description="The factual answer based solely on the context")
    found_in_context: bool = Field(..., description="True if the answer was found in the context, False if missing")
    confidence: Literal["high", "medium", "low"] = Field(..., description="Confidence level: high, medium, or low")
    cited_chunk_ids: List[str] = Field(default_factory=list, description="List of chunk IDs actually used to formulate the answer")

# ক্লায়েন্টে ফেরত পাঠানোর ফাইনাল রেসপন্স স্কিমা
class StructuredRAGResponse(BaseModel):
    question: str
    data: StructuredRAGAnswer
    retrieved_sources: List[RAGSource]