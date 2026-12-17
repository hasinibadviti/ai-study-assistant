import os
import json
from dotenv import load_dotenv
from pypdf import PdfReader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document

load_dotenv()

# Initialize Gemini LLM and Embedding model
llm = ChatGoogleGenerativeAI(model="gemini-3.5-flash-lite")
embeddings = GoogleGenerativeAIEmbeddings(model="models/gemini-embedding-001")

# Global variable to hold our in-memory Vector Database for the uploaded PDF
vector_store = None
full_pdf_text = ""

def process_pdf(file_path: str):
    """Reads a PDF, tracks page numbers, splits into chunks, and builds FAISS index."""
    global vector_store, full_pdf_text
    
    reader = PdfReader(file_path)
    documents = []
    all_text = []

    # Read page by page so we save the exact page number in metadata!
    for page_num, page in enumerate(reader.pages, start=1):
        text = page.extract_text()
        if text and text.strip():
            all_text.append(f"[Page {page_num}]\n{text}")
            documents.append(Document(
                page_content=text,
                metadata={"page": page_num, "source": os.path.basename(file_path)}
            ))

    full_pdf_text = "\n\n".join(all_text)

    # Split into chunks of 1000 chars with 150 overlap (metadata 'page' stays attached!)
    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=150)
    chunks = splitter.split_documents(documents)

    # Create FAISS vector store
    vector_store = FAISS.from_documents(chunks, embeddings)
    return {"pages": len(reader.pages), "chunks": len(chunks)}
def extract_text(response) -> str:
    """Combines all text blocks from Gemini's response into one clean string."""
    if isinstance(response.content, str):
        return response.content
    if isinstance(response.content, list):
        return "".join(
            block["text"]
            for block in response.content
            if isinstance(block, dict) and block.get("type") == "text"
        )
    return str(response.content)

def ask_question(question: str):
    if vector_store is None:
        return {"answer": "Please upload a PDF first!", "pages": []}

    # 1. Search FAISS AND get distance scores (smaller = closer match!)
    results = vector_store.similarity_search_with_score(question, k=4)
    for doc, score in results:
        print(f"Page {doc.metadata['page']} -> distance score: {score:.3f}")

    # 2. Collect pages and context
    pages = []
    context = ""
    for doc, score in results:
        page_num = doc.metadata["page"]
        if page_num not in pages:
            pages.append(page_num)
        context = context + f"\n(Page {page_num}): {doc.page_content}"

    # 3. Grounded Prompt
    prompt = f"""You are an AI Study Assistant for an engineering student.
Answer the question using ONLY the provided notes below. If the answer is not in the notes, say "I couldn't find that in your uploaded notes."
Cite page numbers naturally where helpful.

Notes:
{context}

Question: {question}
Answer:"""

    response = llm.invoke(prompt)
    answer_text = extract_text(response)

    # 4. Hide page badges if the AI couldn't find the answer!
    if "couldn't find" in answer_text.lower():
        pages = []

    return {"answer": answer_text, "pages": sorted(pages)}


def explain_concept(concept):
    if vector_store is None:
        return {"explanation": "Please upload a PDF first!", "pages": []}

    docs = vector_store.similarity_search(concept, k=4)

    pages = []
    context = ""
    for doc in docs:
        page_num = doc.metadata["page"]
        if page_num not in pages:
            pages.append(page_num)
        context = context + f"\n(Page {page_num}): {doc.page_content}"

    prompt = f"""You are a friendly engineering tutor.
Explain '{concept}' in simple, easy-to-understand language using ONLY these notes.
Mention the page numbers too.

Notes:
{context}"""

    response = llm.invoke(prompt)
    answer = extract_text(response)
    return {"explanation": answer, "pages": sorted(pages)}
def extract_json(raw_text):
    start = raw_text.find("[")        # Find index where '[' begins
    end = raw_text.rfind("]") + 1     # Find index where last ']' ends (+1 so slicing includes ']')
    if start == -1 or end == 0:
        raise ValueError("AI did not return a JSON list!")
    clean_text = raw_text[start:end]  # Cut out ONLY [ ... ]
    return json.loads(clean_text)     # Convert text into a real Python list
def generate_quiz(topic="", num_questions=5):
    if vector_store is None:
        return {"error": "Please upload a PDF first!", "questions": []}

    # Pick notes: search FAISS if topic given, else use full PDF text
    if topic.strip() != "":
        docs = vector_store.similarity_search(topic, k=5)
        context = ""
        for doc in docs:
            context = context + f"\n(Page {doc.metadata['page']}): {doc.page_content}"
    else:
        context = full_pdf_text[:25000]

    prompt = f"""Create {num_questions} multiple-choice questions using ONLY these notes.
Return ONLY a JSON list (no extra text) in this exact format:
[
  {{
    "question": "...",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_index": 0,
    "explanation": "Short reason why this is right (mention Page number)",
    "page": 1
  }}
]

Notes:
{context}"""

    raw_reply = extract_text(llm.invoke(prompt))
    try:
        questions = extract_json(raw_reply)
        return {"questions": questions}
    except Exception as e:
        print("Quiz JSON Error:", e)
        print("Raw reply was:", raw_reply)
        return {"error": "Failed to create quiz", "questions": []}
def generate_flashcards(topic="", num_cards=6):
    if vector_store is None:
        return {"error": "Please upload a PDF first!", "flashcards": []}

    # Pick notes: search FAISS if topic given, else use full PDF text
    if topic.strip() != "":
        docs = vector_store.similarity_search(topic, k=5)
        context = ""
        for doc in docs:
            context = context + f"\n(Page {doc.metadata['page']}): {doc.page_content}"
    else:
        context = full_pdf_text[:25000]

    prompt = f"""Create {num_cards} short study flashcards using ONLY these notes.
Return ONLY a JSON list (no extra text) in this exact format:
[
  {{
    "front": "Question or key term",
    "back": "Short, clear answer",
    "page": 1
  }}
]

Notes:
{context}"""

    raw_reply = extract_text(llm.invoke(prompt))
    try:
        flashcards = extract_json(raw_reply)
        return {"flashcards": flashcards}
    except Exception as e:
        print("Flashcards JSON Error:", e)
        print("Raw reply was:", raw_reply)
        return {"error": "Failed to create flashcards", "flashcards": []}
if __name__ == "__main__":
    print("Indexing PDF:", process_pdf("sample.pdf"))
    print("Result:", ask_question("Summarize the main topics in this document."))
    print("\nExplain:", explain_concept("Quantitative Case Study"))
