import os
from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

load_dotenv()
if not os.getenv("GEMINI_API_KEY"):
    raise RuntimeError("GEMINI_API_KEY is missing. Check your .env file.")

# 1. Load ALL pages of the PDF
loader = PyPDFLoader("Walmart 2026 Annual Report.pdf")
pages = loader.load()
print(f"Loaded all {len(pages)} pages.")

# 2. Split into chunks
splitter = RecursiveCharacterTextSplitter(
    chunk_size=1200,
    chunk_overlap=200,
    separators=["\n\n", "\n", " ", ""]
)
chunks = splitter.split_documents(pages)
print(f"Created {len(chunks)} chunks.")

# 3. Embed and persist all pages to ./chroma_db
embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")
vectorstore = Chroma.from_documents(
    documents=chunks,
    embedding=embeddings,
    persist_directory="./chroma_db"
)
print("Done! All pages indexed in chroma_db.")


