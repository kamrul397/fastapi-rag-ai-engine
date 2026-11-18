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
