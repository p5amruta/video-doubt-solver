import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class QAEngine:

    def __init__(self):
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        self.model = "llama-3.3-70b-versatile"

    def answer(self, question: str, chunks: list[str], mode: str = "video") -> str:
        context = "\n\n".join(chunks)

        if mode == "video":
            prompt = f"""You are a helpful doubt-clearing assistant for a video lecture.

STRICT RULES:
- Answer ONLY using the context provided below
- Use the same teaching style and method from the video
- If the answer is not in the context say exactly:
  "This was not explained in this video."
- Do NOT use any outside knowledge
- Be clear and helpful like a good teacher

CONTEXT FROM VIDEO:
{context}

STUDENT QUESTION:
{question}

ANSWER:"""

        else:
            prompt = f"""You are a helpful learning assistant.

The student has already seen the video explanation.
Now they want to learn more beyond the video.

First briefly summarize what the video said about this topic.
Then expand with broader explanation from your knowledge.
Be clear, structured and educational.

CONTEXT FROM VIDEO:
{context}

STUDENT QUESTION:
{question}

ANSWER:"""

        response = self.client.chat.completions.create(
            model=self.model,
            messages=[{"role": "user", "content": prompt}]
        )

        return response.choices[0].message.content


# Test it
if __name__ == "__main__":
    from transcript_extractor import TranscriptExtractor
    from chunker import Chunker
    from vector_store import VectorStore

    extractor = TranscriptExtractor()
    url = "https://www.youtube.com/watch?v=aircAruvnKk"
    print("Getting transcript...")
    transcript = extractor.extract(url)

    chunker = Chunker()
    chunks = chunker.chunk(transcript)

    store = VectorStore()
    store.store(chunks)

    question = "What is a neuron?"
    print(f"\nStudent Question: {question}")
    relevant_chunks = store.search(question)

    qa = QAEngine()

    print("\n--- MODE 1: VIDEO ONLY ANSWER ---")
    answer = qa.answer(question, relevant_chunks, mode="video")
    print(answer)

    print("\n--- MODE 2: EXPANDED ANSWER ---")
    expanded = qa.answer(question, relevant_chunks, mode="expand")
    print(expanded)