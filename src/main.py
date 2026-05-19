import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transcript_extractor import TranscriptExtractor
from chunker import Chunker
from vector_store import VectorStore
from qa_engine import QAEngine

app = FastAPI()

# Allow React frontend to talk to this backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global state
store = VectorStore()
qa = QAEngine()
video_loaded = False

class VideoRequest(BaseModel):
    url: str

class QuestionRequest(BaseModel):
    question: str
    mode: str = "video"

@app.post("/load-video")
async def load_video(request: VideoRequest):
    global video_loaded
    try:
        extractor = TranscriptExtractor()
        transcript = extractor.extract(request.url)

        chunker = Chunker()
        chunks = chunker.chunk(transcript)

        store.store(chunks)
        video_loaded = True

        return {
            "success": True,
            "message": f"Video loaded! {len(chunks)} chunks processed.",
            "chunks": len(chunks),
            "transcript_length": len(transcript)
        }
    except Exception as e:
        return {"success": False, "message": str(e)}

@app.post("/ask")
async def ask_question(request: QuestionRequest):
    if not video_loaded:
        return {"success": False, "answer": "Please load a video first!"}
    try:
        relevant_chunks = store.search(request.question)
        answer = qa.answer(request.question, relevant_chunks, mode=request.mode)
        return {"success": True, "answer": answer}
    except Exception as e:
        return {"success": False, "answer": str(e)}

@app.get("/status")
async def status():
    return {"video_loaded": video_loaded}