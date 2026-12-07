# Financial RAG Analyst — Full-Report Q&A with Page-Level Evidence

A full-stack Retrieval-Augmented Generation (RAG) web application built with **Python, FastAPI, LangChain, ChromaDB, Gemini 2.5 Flash, and React (Vite)**. It ingests multi-page corporate annual reports (tested on the *Walmart 2026 Annual Report*), retrieves relevant chunks across all pages, and generates grounded financial answers paired with an expandable, page-sorted source drawer.

## Key Features

- **Full-Document Vector Indexing:** Parses the complete PDF and splits text into overlapping semantic chunks (`chunk_size=1200`, `chunk_overlap=200`) to preserve financial figures across paragraph breaks.
- **Page-Sorted Multi-Chunk Synthesis:** Retrieves top-8 relevant chunks via ChromaDB similarity search, orders them sequentially by page number, and merges them into a single auditable context block before generation.
- **Strict Anti-Hallucination Grounding:** Prompts `gemini-2.5-flash` to answer exclusively from retrieved context and explicitly state when requested data is missing from the report.
- **Interactive Conversational UI:** Monochrome React interface featuring auto-scrolling chat history, one-click answer copying, and collapsible **Combined Page Evidence** drawers for instant fact verification.

## Architecture

```text
[PDF Report] ──► ragimplement.py (PyPDFLoader ─► RecursiveCharacterTextSplitter ─► gemini-embedding-001 ─► ChromaDB)
                                                                                                              │
[React Chat UI] ◄──► FastAPI (/ask) ──► ChromaDB Top-8 Search ─► Page-Sorted Context ─► Gemini 2.5 Flash ────┘
