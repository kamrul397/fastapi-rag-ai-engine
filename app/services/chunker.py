from typing import List

def chunk_text(text: str, chunk_size: int = 300, chunk_overlap: int = 50) -> List[str]:
    """
    Splits text into chunks of specified character size with overlap.
    
    Args:
        text: The source text to split.
        chunk_size: Maximum characters per chunk.
        chunk_overlap: Overlapping characters between consecutive chunks.
        
    Returns:
        List of text chunks.
    """
    if not text or chunk_size <= 0:
        return []

    # যদি টেক্সট চাঙ্ক সাইজের চেয়ে ছোট হয়, তবে পুরো টেক্সটই একটি চাঙ্ক
    if len(text) <= chunk_size:
        return [text.strip()]

    chunks = []
    start = 0
    text_length = len(text)

    while start < text_length:
        # বর্তমান চাঙ্কের শেষ প্রান্ত নির্ধারণ
        end = start + chunk_size
        chunk = text[start:end].strip()
        
        if chunk:
            chunks.append(chunk)

        # পরবর্তী চাঙ্ক শুরুর জন্য ওভারল্যাপ পিছিয়ে দিয়ে সামনে আগানো
        start += (chunk_size - chunk_overlap)

    return chunks