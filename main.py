import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

load_dotenv()
if not os.getenv("GEMINI_API_KEY"):
    raise RuntimeError("GEMINI_API_KEY is missing. Check your .env file.")

app = FastAPI(title="Walmart Financial RAG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = genai.Client()
embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")
vectorstore = Chroma(persist_directory="./chroma_db", embedding_function=embeddings)


class QueryRequest(BaseModel):
    question: str


@app.post("/ask")
def ask_gemini(req: QueryRequest):
    try:
        # Retrieve top 8 relevant chunks across all pages
        docs = vectorstore.similarity_search(req.question, k=8)
        if not docs:
            return {
                "answer": "No indexed documents found. Run python ragimplement.py first.",
                "combined_source": "",
                "pages": [],
            }

        # Sort retrieved chunks in ascending page order
        sorted_docs = sorted(docs, key=lambda d: d.metadata.get("page", 0))

        combined_sections = []
        unique_pages = []
        for d in sorted_docs:
            page_num = d.metadata.get("page", 0) + 1
            if page_num not in unique_pages:
                unique_pages.append(page_num)
            combined_sections.append(f"--- Page {page_num} ---\n{d.page_content}")

        combined_context = "\n\n".join(combined_sections)

        prompt = f"""Answer the financial question using ONLY the combined context below.
Synthesize information across all relevant pages and cite page numbers.
If the answer is not in the context, state that the document does not mention it.

Combined Context:
{combined_context}

Question: {req.question}"""

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
        )
        return {
            "answer": response.text,
            "combined_source": combined_context,
            "pages": unique_pages,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))