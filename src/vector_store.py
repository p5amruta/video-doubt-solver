import chromadb
from sentence_transformers import SentenceTransformer

class VectorStore:

    def __init__(self):
        # Create ChromaDB client (stores data locally)
        self.client = chromadb.Client()
        # Load embedding model (converts text to vectors)
        print("Loading embedding model...")
        self.model = SentenceTransformer("all-MiniLM-L6-v2")
        print("Embedding model ready!")

    def store(self, chunks: list[dict], collection_name: str = "video"):
        """
        Takes chunks and stores them in ChromaDB as vectors
        """
        # Delete existing collection if exists
        try:
            self.client.delete_collection(collection_name)
        except:
            pass

        # Create fresh collection
        collection = self.client.create_collection(collection_name)

        print(f"Storing {len(chunks)} chunks into vector database...")

        # Convert each chunk text into a vector and store
        for chunk in chunks:
            embedding = self.model.encode(chunk["text"]).tolist()
            collection.add(
                ids=[chunk["id"]],
                embeddings=[embedding],
                documents=[chunk["text"]]
            )

        print("All chunks stored successfully!")
        self.collection = collection

    def search(self, query: str, top_k: int = 3) -> list[str]:
        """
        Takes student question
        Returns top_k most relevant chunks
        """
        # Convert question into vector
        query_embedding = self.model.encode(query).tolist()

        # Search ChromaDB for similar chunks
        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k
        )

        # Return the actual text of matching chunks
        return results["documents"][0]


# Test it
if __name__ == "__main__":
    from transcript_extractor import TranscriptExtractor
    from chunker import Chunker

    # Step 1 - Get transcript
    extractor = TranscriptExtractor()
    url = "https://www.youtube.com/watch?v=aircAruvnKk"
    print("Getting transcript...")
    transcript = extractor.extract(url)

    # Step 2 - Chunk it
    chunker = Chunker()
    chunks = chunker.chunk(transcript)
    print(f"Total chunks: {len(chunks)}")

    # Step 3 - Store in vector database
    store = VectorStore()
    store.store(chunks)

    # Step 4 - Search with a question
    question = "What is a neuron?"
    print(f"\nSearching for: '{question}'")
    results = store.search(question)

    print("\n--- MOST RELEVANT CHUNKS ---")
    for i, result in enumerate(results):
        print(f"\nResult {i+1}:")
        print(result[:300])
        print("...")