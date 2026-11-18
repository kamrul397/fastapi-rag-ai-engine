import os
import chromadb
from typing import List, Dict, Any

from app.services.embedding import get_embedding

# প্রোজেক্টের রুট ডিরেক্টরিতে 'chroma_db' ফোল্ডারে ডাটাবেস পারসিস্ট (সেভ) হবে
DB_PATH = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "chroma_db"))

# ১. ChromaDB এর পারসিস্টেন্ট ক্লায়েন্ট তৈরি করছি (যাতে সার্ভার রিস্টার্ট হলেও ডেটা না হারায়)
chroma_client = chromadb.PersistentClient(path=DB_PATH)

# ২. আমাদের প্রজেক্টের জন্য একটি কালেকশন তৈরি বা লোড করছি
COLLECTION_NAME = "docusense_knowledge_base"
collection = chroma_client.get_or_create_collection(
    name=COLLECTION_NAME,
    metadata={"hnsw:space": "cosine"} # কসাইন সিমিলারিটি দিয়ে ইনডেক্সিং হবে
)


def add_chunks_to_vector_store(chunks: List[str], source_name: str = "manual_entry") -> int:
    """
    Takes a list of text chunks, generates their embeddings, and stores them in ChromaDB.
    Returns the number of chunks added.
    """
    if not chunks:
        return 0

    ids = []
    documents = []
    embeddings = []
    metadatas = []

    # কালেকশনের বর্তমান কাউন্ট দেখে ইউনিক আইডি তৈরি করব
    existing_count = collection.count()

    for i, chunk in enumerate(chunks):
        chunk_id = f"chunk_{existing_count + i}"
        # গুগল মডেল দিয়ে প্রতিটি চাঙ্কের জন্য ভেক্টর তৈরি করছি
        vector = get_embedding(chunk)

        ids.append(chunk_id)
        documents.append(chunk)
        embeddings.append(vector)
        metadatas.append({
            "source": source_name,
            "chunk_index": i
        })

    # একবারে ব্যাচ আকারে ChromaDB-তে সেভ করছি
    collection.add(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return len(chunks)


def search_similar_chunks(query: str, n_results: int = 3) -> List[Dict[str, Any]]:
    """
    Takes a user search query, converts it to an embedding, and finds top-N nearest chunks.
    """
    if not query.strip():
        return []

    # ইউজারের সার্চ কুয়েরির ভেক্টর তৈরি করছি
    query_vector = get_embedding(query)

    # ChromaDB-র HNSW ইনডেক্স থেকে সবচেয়ে কাছের চাঙ্কগুলো খুঁজে বের করছি
    results = collection.query(
        query_embeddings=[query_vector],
        n_results=n_results
    )

    formatted_results = []
    if results and results["documents"]:
        docs = results["documents"][0]
        metas = results["metadatas"][0] if results["metadatas"] else [{}] * len(docs)
        distances = results["distances"][0] if results["distances"] else [0.0] * len(docs)
        ids = results["ids"][0] if results["ids"] else [""] * len(docs)

        for doc_id, doc, meta, dist in zip(ids, docs, metas, distances):
            # ChromaDB cosine distance দেয়; similarity = 1 - distance
            similarity_score = round(1.0 - dist, 4)
            formatted_results.append({
                "id": doc_id,
                "content": doc,
                "metadata": meta,
                "similarity_score": similarity_score
            })

    return formatted_results