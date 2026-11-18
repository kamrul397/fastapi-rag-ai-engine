from google import genai
from app.core.config import settings

# ১. গুগলের অফিসিয়াল জেনারেটিভ এআই ক্লায়েন্ট ইনিশিয়ালাইজ করছি
# এটি আমাদের পুরো প্রোজেক্টের সমস্ত LLM এবং Embedding কলের মূল মাধ্যম
client = genai.Client(api_key=settings.GEMINI_API_KEY)

# ২. আমরা যে মডেলটি ব্যবহার করব তার নাম ডিফাইন করছি
# 'gemini-2.5-flash' অত্যন্ত দ্রুতগতির, সাশ্রয়ী এবং RAG কাজের জন্য আদর্শ
DEFAULT_MODEL = "gemini-3.5-flash-lite"