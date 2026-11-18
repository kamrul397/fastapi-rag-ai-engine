import math
from typing import List
from app.core.ai_client import client

# গুগলের অফিশিয়াল এমবেডিং মডেল (এটি প্রতিটি টেক্সটকে ৩০৭২ ডাইমেনশনের ভেক্টরে রূপান্তর করে)
EMBEDDING_MODEL = "gemini-embedding-001"


def get_embedding(text: str) -> List[float]:
    """
    Calls Google GenAI to convert a piece of text into a 3072-dimensional vector.
    """
    if not text.strip():
        raise ValueError("Text cannot be empty for embedding generation.")

    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text
    )
    # রেসপন্স থেকে ভেক্টরের ফ্ল্যাশ-অ্যারেটি (values) বের করে আনছি
    return response.embeddings[0].values


def cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    """
    Calculates the cosine similarity between two vectors using pure Python math.
    Score ranges from -1.0 to 1.0 (Higher means more semantically similar).
    """
    if len(vec_a) != len(vec_b):
        raise ValueError("Both vectors must have the exact same dimensions.")

    # ১. ডট প্রোডাক্ট (Dot Product): A_i * B_i এর যোগফল
    dot_product = sum(a * b for a, b in zip(vec_a, vec_b))

    # ২. ম্যাগনিটিউড বা ভেক্টরের দৈর্ঘ্য (Magnitude/Length)
    norm_a = math.sqrt(sum(a * a for a in vec_a))
    norm_b = math.sqrt(sum(b * b for b in vec_b))

    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0

    # ৩. কসাইন সিমিলারিটি ক্যালকুলেশন
    return dot_product / (norm_a * norm_b)