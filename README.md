# 📚 AI Study Assistant (RAG-Based Learning Platform)

A full-stack document-grounded AI study assistant that lets students upload academic PDFs and generate answers with page-level citations, concept explanations, interactive quizzes, and flashcards.

## 🛠️ Tech Stack
- **Frontend:** React.js (Vite)
- **Backend:** Python, FastAPI, Pydantic
- **AI / RAG Pipeline:** Gemini API (`gemini-3.5-flash-lite`, `gemini-embedding-001`), LangChain, FAISS, PyPDF

## ✨ Key Features
- **PDF Indexing & Chunking:** Extracts text page-by-page with page metadata preserved (`1000` char chunks, `150` char overlap) and indexes embeddings in FAISS.
- **Grounded Q&A + Page Citations:** Answers strictly from retrieved chunks using similarity search (`k=4`) and hides citations if no relevant match is found.
- **Concept Explainer:** Breaks down complex topics into intuition and steps from uploaded notes.
- **Interactive Quiz & Flashcards:** Structured JSON generation with instant MCQ scoring and click-to-flip study cards.

## 🚀 Run Locally
1. **Backend:**
   ```bash
   python3 -m venv venv && source venv/bin/activate
   pip install -r requirements.txt
   # Add GOOGLE_API_KEY=your_key to .env
   uvicorn main:app --reload
2. Frontend:
    cd frontend && npm install && npm run dev
