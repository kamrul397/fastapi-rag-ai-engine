from fastapi import FastAPI

# ১. FastAPI অ্যাপ্লিকেশন ইনস্ট্যান্স তৈরি করছি
app = FastAPI(
    title="DocuSense AI API",
    description="Ground-Up RAG & AI Engineering System",
    version="0.1.0"
)

# ২. একটি রুট (Route) এন্ডপয়েন্ট তৈরি করছি
@app.get("/")
def health_check():
    return {
        "status": "online",
        "service": "DocuSense AI",
        "message": "AI Engineering Environment is ready!"
    }