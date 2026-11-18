# Mini-Project 1: DocuSense — Ground-Up RAG & AI Engineering in FastAPI

Welcome to your transition path from **Full-Stack Web Developer** to **Junior AI Engineer**.

As a web developer, you already understand clients, servers, databases, and APIs. This project bridges your existing skills into AI engineering by building a **Retrieval-Augmented Generation (RAG) & Semantic Search API** from the ground up using **Python** and **FastAPI**.

---

## 🎯 Project Objective

You will build **DocuSense**: a production-style backend API that allows a user to:
1. Upload and ingest custom technical notes or documents (Markdown/Text).
2. Automatically split and convert text into **vector embeddings**.
3. Store and index those vectors in a lightweight vector database (**ChromaDB**).
4. Perform **semantic vector search** to find contextually relevant text.
5. Generate grounded answers using an LLM (**Gemini API** or **OpenAI API**) that:
   - Eliminates hallucinations by citing specific source chunks.
   - Streams responses token-by-token using **Server-Sent Events (SSE)**.
   - Enforces **structured JSON responses** via **Pydantic** for safe client consumption.

---

## 🧠 Core AI Engineering Concepts You Will Master

| Concept | What It Is | Why It Matters for an AI Engineer |
| :--- | :--- | :--- |
| **Tokens & Tokenomics** | The fundamental units (words/sub-words) LLMs process. | Directly impacts API latency, context window limits, and operational costs. |
| **System Prompts & Temperature** | Instructions and randomness parameters controlling LLM behavior. | Defines agent personality, guardrails, and deterministic vs. creative output. |
| **Streaming (SSE)** | Sending tokens to the client over an open HTTP stream as they are generated. | Critical for user perceived performance; prevents waiting 10 seconds for long responses. |
| **Text Chunking** | Splitting large texts into bite-sized segments with overlap. | LLMs have context limits, and vector search is most accurate on focused text passages. |
| **Embeddings** | High-dimensional numerical arrays (vectors) representing semantic meaning. | Allows comparing ideas and meanings mathematically, rather than just exact keywords. |
| **Cosine Similarity** | Measuring the angular distance between two vectors in vector space. | The mathematical foundation of semantic search, recommendation systems, and RAG. |
| **RAG (Retrieval-Augmented Generation)** | Fetching relevant database chunks and injecting them into the prompt. | Keeps responses factual, up-to-date, and private without retraining/fine-tuning models. |
| **Structured Output** | Forcing the LLM to adhere to a strict JSON / Pydantic schema. | AI outputs must integrate cleanly with databases, web UIs, and backend services. |

---

## 🛠️ Tech Stack

- **Language**: Python 3.10+
- **API Framework**: FastAPI + Uvicorn (async, high-performance, native Pydantic support)
- **LLM & Embeddings Provider**: Google GenAI SDK (`google-genai`) or OpenAI SDK (`openai`)
- **Vector Database**: ChromaDB (lightweight, runs in-process or local file storage)
- **Data Validation**: Pydantic v2
- **Testing Client**: HTTP requests / Python script / cURL / Swagger UI (`/docs`)

---

## 🗺️ Step-by-Step Learning Roadmap

We will complete this project in small, digestible steps. For each step, we will follow the rule:
1. **Explain the AI Concept** (The "Why").
2. **Write the Minimal Python Code** (The "What").
3. **Run and Verify** (See the inputs and outputs).

```mermaid
flowchart TD
    Step0["Step 0: Python Environment & Project Scaffolding"] --> Step1["Step 1: Raw LLM Calling & Parameters (Temperature, Roles)"]
    Step1 --> Step2["Step 2: Real-time Token Streaming via SSE in FastAPI"]
    Step2 --> Step3["Step 3: Text Chunking & Embeddings Math"]
    Step3 --> Step4["Step 4: Vector Storage & Semantic Search (ChromaDB)"]
    Step4 --> Step5["Step 5: The RAG Pipeline (Context Retrieval + Grounded Prompting)"]
    Step5 --> Step6["Step 6: Enforcing Structured Outputs (Pydantic & JSON Schema)"]
```

### Detailed Breakdown of Steps:

#### **Step 0: Virtual Environment & Workspace Setup**
- Setting up a clean Python virtual environment (`venv`).
- Installing FastAPI, Uvicorn, Python-dotenv, and LLM SDK.
- Managing API keys safely using `.env`.

#### **Step 1: Your First Raw LLM Call & Prompt Mechanics**
- Setting up the LLM client without third-party abstraction bloat.
- Experimenting with `system_instruction`, `temperature`, and `top_p`.
- Multi-turn conversation format (`user` vs `model` / `assistant`).

#### **Step 2: Token Streaming with FastAPI (Server-Sent Events)**
- How streaming generators work in Python (`yield`).
- Setting up `StreamingResponse` with `media_type="text/event-stream"`.
- Observing token delivery in real time.

#### **Step 3: Demystifying Embeddings & Text Chunking**
- Why we chunk text: token boundaries and semantic density.
- Writing a sliding-window text chunker with overlap.
- Generating vector embeddings (e.g., 768-dimensional or 1536-dimensional arrays).
- Calculating cosine similarity manually to see how semantic search actually works mathematically.

#### **Step 4: Storing Vectors & Semantic Search with ChromaDB**
- What a vector database does (indexing and nearest neighbor search).
- Creating collections, adding chunks with metadata, and querying with question embeddings.

#### **Step 5: Building the RAG (Retrieval-Augmented Generation) Pipeline**
- Taking a user question.
- Retrieving top-$k$ relevant chunks from ChromaDB.
- Assembling the grounded prompt with clear anti-hallucination guardrails.
- Generating an accurate answer with source references.

#### **Step 6: Reliable Structured Outputs with Pydantic**
- Forcing the model to output strict JSON according to a Pydantic schema.
- Parsing answer text, confidence scores, and source chunk IDs into validated Python objects.
- Building a complete end-to-end endpoint ready for any frontend.

---

## 📁 Project Directory Structure (Target)

```text
ai learn/
├── PROJECT_DOCUMENTATION.md     # This roadmap and concept guide
├── .env.example                 # Example environment variables (API keys)
├── requirements.txt             # Python dependencies
├── app/
│   ├── __init__.py
│   ├── main.py                  # FastAPI application entrypoint
│   ├── core/
│   │   ├── __init__.py
│   │   ├── config.py            # Settings and API keys
│   │   └── ai_client.py         # Direct SDK client initialization
│   ├── services/
│   │   ├── __init__.py
│   │   ├── chunker.py           # Text chunking logic
│   │   ├── embedding.py         # Embedding generation
│   │   ├── vector_store.py      # ChromaDB storage & search
│   │   └── rag.py               # RAG prompt construction & generation
│   └── schemas/
│       ├── __init__.py
│       └── chat.py              # Pydantic models for request/response
└── data/                        # Sample documents to ingest
```

---

## Ready to Begin?

Proceed to **Step 0**: Checking your Python version, creating your virtual environment, and choosing your LLM API provider.
