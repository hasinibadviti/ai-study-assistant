import os
import shutil
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import rag_engine

app = FastAPI()

# Permission slip so our React website can talk to FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
class QuestionRequest(BaseModel):
    question: str

@app.post("/upload")
async def upload_pdf(file: UploadFile = File(...)):
    temp_path = f"temp_{file.filename}"
    with open(temp_path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    result = rag_engine.process_pdf(temp_path)
    os.remove(temp_path)
    return {"filename": file.filename, **result}

@app.post("/ask")
def ask(req: QuestionRequest):
    return rag_engine.ask_question(req.question)
class ExplainRequest(BaseModel):
    concept: str

class StudyRequest(BaseModel):
    topic: str = ""
    count: int = 5

@app.get("/")
def home():
    return {"message": "AI Study Assistant API is running!"}

@app.post("/explain")
def explain(req: ExplainRequest):
    return rag_engine.explain_concept(req.concept)

@app.post("/quiz")
def quiz(req: StudyRequest):
    return rag_engine.generate_quiz(req.topic, req.count)

@app.post("/flashcards")
def flashcards(req: StudyRequest):
    return rag_engine.generate_flashcards(req.topic, req.count)