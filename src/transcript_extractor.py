from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import TranscriptsDisabled, NoTranscriptFound
import yt_dlp
import whisper
import os

class TranscriptExtractor:

    def extract(self, source: str) -> str:
        """
        source = YouTube URL or local video file path
        returns = full transcript as clean text
        """
        if "youtube.com" in source or "youtu.be" in source:
            return self._from_youtube(source)
        else:
            return self._from_video_file(source)

    def _from_youtube(self, url: str) -> str:
        video_id = self._get_youtube_id(url)
        try:
            # Try getting captions first (fast)
            print("Trying to get captions...")
            ytt_api = YouTubeTranscriptApi()
            fetched = ytt_api.fetch(video_id)
            transcript = fetched.snippets
            print("Captions found!")
            return " ".join([t.text for t in transcript])
        except (TranscriptsDisabled, NoTranscriptFound):
            # No captions found — use Whisper
            print("No captions found. Using Whisper AI...")
            return self._whisper_from_youtube(url)

    def _whisper_from_youtube(self, url: str) -> str:
        # Download audio only
        ydl_opts = {
            "format": "bestaudio",
            "outtmpl": "temp_audio.%(ext)s",
            "quiet": True
        }
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])

        # Find downloaded file
        audio_file = None
        for f in os.listdir("."):
            if f.startswith("temp_audio"):
                audio_file = f
                break

        if not audio_file:
            raise Exception("Audio download failed")

        return self._run_whisper(audio_file)

    def _from_video_file(self, file_path: str) -> str:
        print("Processing local video file with Whisper...")
        return self._run_whisper(file_path)

    def _run_whisper(self, audio_path: str) -> str:
        print("Running Whisper AI... this may take a minute...")
        model = whisper.load_model("base")
        result = model.transcribe(audio_path)
        # Cleanup temp file
        if os.path.exists(audio_path):
            os.remove(audio_path)
        print("Transcript ready!")
        return result["text"]

    def _get_youtube_id(self, url: str) -> str:
        if "v=" in url:
            return url.split("v=")[1].split("&")[0]
        elif "youtu.be/" in url:
            return url.split("youtu.be/")[1].split("?")[0]
        return url.split("/")[-1]


# Test it
if __name__ == "__main__":
    extractor = TranscriptExtractor()
    
    # Test with a short YouTube video
    url = "https://www.youtube.com/watch?v=aircAruvnKk"
    print(f"Extracting transcript from: {url}")
    
    transcript = extractor.extract(url)
    print("\n--- TRANSCRIPT PREVIEW ---")
    print(transcript[:500])
    print(f"\nTotal length: {len(transcript)} characters")