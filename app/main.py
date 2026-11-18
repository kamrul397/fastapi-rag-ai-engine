from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from google.genai import types

from app.core.ai_client import client, DEFAULT_MODEL

# FastAPI অ্যাপ ইনিশিয়ালাইজেশন
app = FastAPI(
    title="DocuSense AI API",
    description="Ground-Up RAG & AI Engineering System",
    version="0.1.0"
)

# ১. ইনপুট রিকোয়েস্ট স্কিমা (Pydantic Model)
# এটি ইনকামিং JSON বডির টাইপ ভ্যালিডেট করে
class PromptRequest(BaseModel):
    prompt: str = Field(..., description="The question or prompt to send to the LLM", min_length=2)
    temperature: float = Field(0.2, ge=0.0, le=2.0, description="Randomness: 0.0 is deterministic, 1.0 is creative")

# ২. আউটপুট রেসপন্স স্কিমা
class PromptResponse(BaseModel):
    model: str
    temperature: float
    response_text: str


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