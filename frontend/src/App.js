import { useState, useEffect, useRef } from "react";

const API = "https://video-doubt-solver-production.up.railway.app";

export default function App() {
  const [url, setUrl] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [videoInfo, setVideoInfo] = useState(null);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const loadVideo = async () => {
    if (!url.trim()) return;
    setLoadingVideo(true);
    setMessages([]);
    setVideoLoaded(false);
    setVideoInfo(null);
    try {
      const res = await fetch(`${API}/load-video`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.success) {
        setVideoLoaded(true);
        setVideoInfo(data);
        setMessages([{
          role: "system",
          text: `Video loaded! ${data.chunks} chunks processed. Ask your doubts below.`
        }]);
      } else {
        setMessages([{ role: "system", text: `Error: ${data.message}`, error: true }]);
      }
    } catch (e) {
      setMessages([{ role: "system", text: "Could not connect to backend. Make sure it is running on port 8000.", error: true }]);
    }
    setLoadingVideo(false);
  };

  const askQuestion = async (mode) => {
    if (!question.trim() || !videoLoaded || loading) return;
    const q = question;
    setQuestion("");
    setMessages(prev => [...prev, { role: "user", text: q }]);
    setLoading(true);
    try {
      const res = await fetch(`${API}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, mode }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: "assistant",
        text: data.answer,
        mode
      }]);
    } catch (e) {
      setMessages(prev => [...prev, {
        role: "assistant",
        text: "Error connecting to backend.",
        mode,
        error: true
      }]);
    }
    setLoading(false);
  };

  return (
    <>
      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { background: #0a0a0f; font-family: 'DM Sans', 'Segoe UI', sans-serif; }
        html, body, #root { height: 100%; width: 100%; }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #6c63ff66; border-radius: 4px; }

        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .msg-animate { animation: fadeIn 0.3s ease; }

        input:focus { outline: none; border-color: #6c63ff !important; }
        button:hover { filter: brightness(1.1); }
        button:active { transform: scale(0.98); }
      `}</style>

      <div style={s.root}>
        {/* Sidebar */}
        <div style={s.sidebar}>
          <div style={s.sidebarTop}>
            <div style={s.logo}>
              <span style={s.logoIcon}>🎓</span>
              <span style={s.logoText}>VideoDoubt</span>
            </div>
            <p style={s.logoSub}>Learn from the video itself</p>
          </div>

          <div style={s.sidebarSection}>
            <p style={s.sideLabel}>PASTE VIDEO URL</p>
            <textarea
              style={s.urlInput}
              placeholder="https://youtube.com/watch?v=..."
              value={url}
              onChange={e => setUrl(e.target.value)}
              rows={3}
            />
            <button
              style={{ ...s.loadBtn, opacity: loadingVideo ? 0.6 : 1 }}
              onClick={loadVideo}
              disabled={loadingVideo}
            >
              {loadingVideo
                ? <><span style={s.spinner} /> Processing...</>
                : "⚡ Load Video"}
            </button>
          </div>

          {videoInfo && (
            <div style={s.statsBox}>
              <div style={s.statRow}>
                <span style={s.statIcon}>✅</span>
                <span style={s.statText}>Video Ready</span>
              </div>
              <div style={s.statRow}>
                <span style={s.statIcon}>📦</span>
                <span style={s.statText}>{videoInfo.chunks} chunks indexed</span>
              </div>
              <div style={s.statRow}>
                <span style={s.statIcon}>📝</span>
                <span style={s.statText}>{videoInfo.transcript_length.toLocaleString()} characters</span>
              </div>
            </div>
          )}

          <div style={s.sidebarBottom}>
            <div style={s.modeInfo}>
              <div style={s.modeItem}>
                <span style={{ ...s.modeDot, background: "#6c63ff" }} />
                <span style={s.modeDesc}>From Video — answers strictly from the video</span>
              </div>
              <div style={s.modeItem}>
                <span style={{ ...s.modeDot, background: "#22d3a5" }} />
                <span style={s.modeDesc}>Expand — goes beyond the video</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Chat */}
        <div style={s.main}>
          {/* Chat Messages */}
          <div style={s.chatArea}>
            {messages.length === 0 && (
              <div style={s.empty}>
                <div style={s.emptyIcon}>🎬</div>
                <p style={s.emptyTitle}>No video loaded yet</p>
                <p style={s.emptyText}>Paste a YouTube URL on the left and click Load Video</p>
                <div style={s.emptyHints}>
                  <span style={s.hint}>Try: 3Blue1Brown Neural Networks</span>
                  <span style={s.hint}>Or any educational lecture</span>
                </div>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className="msg-animate" style={{
                ...s.msgWrap,
                justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
              }}>
                {msg.role !== "user" && (
                  <div style={s.avatar}>
                    {msg.role === "system" ? "⚙️" : "🤖"}
                  </div>
                )}
                <div style={{
                  ...s.bubble,
                  ...(msg.role === "user" ? s.userBubble :
                    msg.role === "system" ? s.systemBubble :
                    s.aiBubble),
                  ...(msg.error ? s.errorBubble : {})
                }}>
                  {msg.role === "assistant" && (
                    <div style={{
                      ...s.modeTag,
                      background: msg.mode === "video" ? "#6c63ff22" : "#22d3a522",
                      color: msg.mode === "video" ? "#9d97ff" : "#22d3a5",
                      borderColor: msg.mode === "video" ? "#6c63ff44" : "#22d3a544",
                    }}>
                      {msg.mode === "video" ? "📹 From Video" : "🌐 Expanded"}
                    </div>
                  )}
                  <p style={s.bubbleText}>{msg.text}</p>
                </div>
                {msg.role === "user" && (
                  <div style={s.avatar}>👤</div>
                )}
              </div>
            ))}

            {loading && (
              <div className="msg-animate" style={{ ...s.msgWrap, justifyContent: "flex-start" }}>
                <div style={s.avatar}>🤖</div>
                <div style={{ ...s.bubble, ...s.aiBubble }}>
                  <div style={s.dots}>
                    {[0, 1, 2].map(i => (
                      <span key={i} style={{
                        ...s.dot,
                        animationDelay: `${i * 0.15}s`
                      }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Area */}
          <div style={s.inputArea}>
            <div style={s.inputRow}>
              <input
                style={{
                  ...s.questionInput,
                  opacity: videoLoaded ? 1 : 0.4,
                  cursor: videoLoaded ? "text" : "not-allowed",
                }}
                placeholder={videoLoaded ? "Type your doubt and press Enter or click a button..." : "Load a video first..."}
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => e.key === "Enter" && askQuestion("video")}
                disabled={!videoLoaded || loading}
              />
            </div>
            <div style={s.btnRow}>
              <button
                style={{
                  ...s.btn, ...s.btnVideo,
                  opacity: (!videoLoaded || loading) ? 0.4 : 1,
                  cursor: (!videoLoaded || loading) ? "not-allowed" : "pointer",
                }}
                onClick={() => askQuestion("video")}
                disabled={!videoLoaded || loading}
              >
                📹 Answer from Video
              </button>
              <button
                style={{
                  ...s.btn, ...s.btnExpand,
                  opacity: (!videoLoaded || loading) ? 0.4 : 1,
                  cursor: (!videoLoaded || loading) ? "not-allowed" : "pointer",
                }}
                onClick={() => askQuestion("expand")}
                disabled={!videoLoaded || loading}
              >
                🌐 Expand Beyond Video
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

const s = {
  root: {
    display: "flex",
    height: "100vh",
    width: "100vw",
    backgroundColor: "#0a0a0f",
    color: "#e0e0e0",
    overflow: "hidden",
  },

  // Sidebar
  sidebar: {
    width: "300px",
    minWidth: "300px",
    backgroundColor: "#111118",
    borderRight: "1px solid #1e1e2e",
    display: "flex",
    flexDirection: "column",
    padding: "24px 20px",
    gap: "24px",
    overflowY: "auto",
  },
  sidebarTop: {},
  logo: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "6px",
  },
  logoIcon: { fontSize: "24px" },
  logoText: {
    fontSize: "20px",
    fontWeight: "700",
    color: "#fff",
    letterSpacing: "-0.5px",
  },
  logoSub: {
    fontSize: "12px",
    color: "#444",
  },
  sidebarSection: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  sideLabel: {
    fontSize: "10px",
    fontWeight: "600",
    color: "#444",
    letterSpacing: "0.1em",
  },
  urlInput: {
    backgroundColor: "#0a0a0f",
    border: "1px solid #2a2a3a",
    borderRadius: "10px",
    color: "#fff",
    fontSize: "13px",
    padding: "10px 12px",
    resize: "none",
    lineHeight: "1.5",
    fontFamily: "inherit",
  },
  loadBtn: {
    padding: "11px",
    backgroundColor: "#6c63ff",
    color: "#fff",
    border: "none",
    borderRadius: "10px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "opacity 0.2s",
  },
  spinner: {
    width: "14px",
    height: "14px",
    border: "2px solid #ffffff44",
    borderTop: "2px solid #fff",
    borderRadius: "50%",
    animation: "spin 0.7s linear infinite",
    display: "inline-block",
  },
  statsBox: {
    backgroundColor: "#0a0a0f",
    border: "1px solid #1e1e2e",
    borderRadius: "10px",
    padding: "14px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  statRow: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  statIcon: { fontSize: "14px" },
  statText: { fontSize: "13px", color: "#aaa" },
  sidebarBottom: { marginTop: "auto" },
  modeInfo: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    padding: "14px",
    backgroundColor: "#0a0a0f",
    borderRadius: "10px",
    border: "1px solid #1e1e2e",
  },
  modeItem: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
  },
  modeDot: {
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    flexShrink: 0,
    marginTop: "4px",
  },
  modeDesc: { fontSize: "12px", color: "#666", lineHeight: "1.5" },

  // Main
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
  },
  chatArea: {
    flex: 1,
    overflowY: "auto",
    padding: "24px",
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  empty: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "80px 24px",
    gap: "12px",
    textAlign: "center",
  },
  emptyIcon: { fontSize: "52px", marginBottom: "8px" },
  emptyTitle: { fontSize: "18px", fontWeight: "600", color: "#666" },
  emptyText: { fontSize: "14px", color: "#444" },
  emptyHints: {
    display: "flex",
    gap: "10px",
    marginTop: "16px",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  hint: {
    padding: "6px 14px",
    backgroundColor: "#111118",
    border: "1px solid #1e1e2e",
    borderRadius: "20px",
    fontSize: "12px",
    color: "#555",
  },

  // Messages
  msgWrap: {
    display: "flex",
    alignItems: "flex-start",
    gap: "10px",
  },
  avatar: {
    width: "32px",
    height: "32px",
    borderRadius: "8px",
    backgroundColor: "#111118",
    border: "1px solid #1e1e2e",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    flexShrink: 0,
  },
  bubble: {
    padding: "12px 16px",
    borderRadius: "12px",
    maxWidth: "75%",
    lineHeight: "1.6",
  },
  userBubble: {
    backgroundColor: "#6c63ff",
    color: "#fff",
    borderBottomRightRadius: "4px",
  },
  aiBubble: {
    backgroundColor: "#111118",
    border: "1px solid #1e1e2e",
    borderBottomLeftRadius: "4px",
  },
  systemBubble: {
    backgroundColor: "#0d1f0d",
    border: "1px solid #1a3a1a",
    color: "#5a9a5a",
    maxWidth: "100%",
  },
  errorBubble: {
    backgroundColor: "#1f0d0d",
    border: "1px solid #3a1a1a",
    color: "#c77",
  },
  modeTag: {
    display: "inline-block",
    fontSize: "11px",
    fontWeight: "600",
    padding: "2px 8px",
    borderRadius: "6px",
    border: "1px solid",
    marginBottom: "8px",
  },
  bubbleText: {
    margin: 0,
    fontSize: "14px",
    whiteSpace: "pre-wrap",
  },
  dots: {
    display: "flex",
    gap: "5px",
    alignItems: "center",
    padding: "4px 0",
  },
  dot: {
    width: "7px",
    height: "7px",
    backgroundColor: "#6c63ff",
    borderRadius: "50%",
    display: "inline-block",
    animation: "pulse 1s ease infinite",
  },

  // Input
  inputArea: {
    borderTop: "1px solid #1e1e2e",
    padding: "16px 24px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    backgroundColor: "#0a0a0f",
  },
  inputRow: { display: "flex", gap: "10px" },
  questionInput: {
    flex: 1,
    padding: "13px 16px",
    backgroundColor: "#111118",
    border: "1px solid #2a2a3a",
    borderRadius: "10px",
    color: "#fff",
    fontSize: "14px",
    fontFamily: "inherit",
    transition: "border-color 0.2s",
  },
  btnRow: {
    display: "flex",
    gap: "10px",
  },
  btn: {
    flex: 1,
    padding: "11px 16px",
    border: "none",
    borderRadius: "10px",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
    transition: "opacity 0.2s, transform 0.1s",
  },
  btnVideo: {
    backgroundColor: "#6c63ff",
    color: "#fff",
  },
  btnExpand: {
    backgroundColor: "#111118",
    color: "#22d3a5",
    border: "1px solid #22d3a533",
  },
};