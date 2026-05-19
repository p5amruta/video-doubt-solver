class Chunker:

    def __init__(self, chunk_size: int = 300, overlap: int = 50):
        """
        chunk_size = number of words per chunk
        overlap    = how many words repeat between chunks
                     (so no context is lost at boundaries)
        """
        self.chunk_size = chunk_size
        self.overlap = overlap

    def chunk(self, transcript: str) -> list[dict]:
        """
        Takes full transcript text
        Returns list of chunks with metadata
        """
        # Split transcript into words
        words = transcript.split()
        chunks = []
        index = 0
        chunk_number = 0

        while index < len(words):
            # Take chunk_size words
            chunk_words = words[index : index + self.chunk_size]
            chunk_text = " ".join(chunk_words)

            chunks.append({
                "id": f"chunk_{chunk_number}",
                "text": chunk_text,
                "word_start": index,
                "word_end": index + len(chunk_words)
            })

            chunk_number += 1
            # Move forward but overlap slightly
            index += self.chunk_size - self.overlap

        return chunks


# Test it
if __name__ == "__main__":
    from transcript_extractor import TranscriptExtractor

    # Get transcript first
    extractor = TranscriptExtractor()
    url = "https://www.youtube.com/watch?v=aircAruvnKk"
    print("Getting transcript...")
    transcript = extractor.extract(url)

    # Now chunk it
    chunker = Chunker()
    chunks = chunker.chunk(transcript)

    print(f"\nTotal chunks created: {len(chunks)}")
    print("\n--- CHUNK 0 ---")
    print(chunks[0]["text"])
    print("\n--- CHUNK 1 ---")
    print(chunks[1]["text"])
    print("\n--- OVERLAP CHECK ---")
    print("Last words of chunk 0:", chunks[0]["text"].split()[-5:])
    print("First words of chunk 1:", chunks[1]["text"].split()[:5])