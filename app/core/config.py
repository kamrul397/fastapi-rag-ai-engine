import os
from dotenv import load_dotenv

# .env ফাইল থেকে সমস্ত ভ্যারিয়েবল মেমোরিতে লোড করছি
load_dotenv()

class Settings:
    PROJECT_NAME: str = "DocuSense AI"
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

    # নিশ্চিত করছি যে API Key সেট করা আছে
    def validate(self):
        if not self.GEMINI_API_KEY:
            raise ValueError(
                "GEMINI_API_KEY খুঁজে পাওয়া যায়নি! দয়া করে .env ফাইলে এটি সেট করুন।"
            )

# পুরো অ্যাপ্লিকেশনে ব্যবহারের জন্য একটি গ্লোবাল ইনস্ট্যান্স
settings = Settings()
settings.validate()