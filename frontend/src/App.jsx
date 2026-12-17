import { useState } from "react";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [file, setFile] = useState(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("ask");

  // Ask tab
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [pages, setPages] = useState([]);

  // Explain tab
  const [concept, setConcept] = useState("");
  const [explanation, setExplanation] = useState("");
  const [explainPages, setExplainPages] = useState([]);

  // Quiz tab
  const [quizTopic, setQuizTopic] = useState("");
  const [questions, setQuestions] = useState([]);
  const [selectedAnswers, setSelectedAnswers] = useState({});

  // Flashcards tab
  const [cardTopic, setCardTopic] = useState("");
  const [flashcards, setFlashcards] = useState([]);
  const [flippedCards, setFlippedCards] = useState({});

  async function handleUpload() {
    if (!file) return alert("Please pick a PDF file first!");
    setLoading(true);
    setUploadStatus("Uploading & indexing PDF...");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${API_URL}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      setUploadStatus(`✅ Loaded: ${data.filename} (${data.pages} pages, ${data.chunks} chunks)`);
    } catch {
      setUploadStatus("❌ Error: Make sure FastAPI is running on port 8000.");
    }
    setLoading(false);
  }

  async function handleAsk() {
    if (!question.trim()) return;
    setLoading(true);
    setAnswer("Thinking...");
    setPages([]);

    try {
      const res = await fetch(`${API_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      setAnswer(data.answer);
      setPages(data.pages || []);
    } catch {
      setAnswer("❌ Error talking to backend!");
    }
    setLoading(false);
  }

  async function handleExplain() {
    if (!concept.trim()) return;
    setLoading(true);
    setExplanation("Generating simple explanation...");
    setExplainPages([]);

    try {
      const res = await fetch(`${API_URL}/explain`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ concept }),
      });
      const data = await res.json();
      setExplanation(data.explanation);
      setExplainPages(data.pages || []);
    } catch {
      setExplanation("❌ Error talking to backend!");
    }
    setLoading(false);
  }

  async function handleGenerateQuiz() {
    setLoading(true);
    setQuestions([]);
    setSelectedAnswers({});

    try {
      const res = await fetch(`${API_URL}/quiz`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: quizTopic, count: 5 }),
      });
      const data = await res.json();
      if (data.error) alert(data.error);
      setQuestions(data.questions || []);
    } catch {
      alert("❌ Error talking to backend!");
    }
    setLoading(false);
  }

  async function handleGenerateFlashcards() {
    setLoading(true);
    setFlashcards([]);
    setFlippedCards({});

    try {
      const res = await fetch(`${API_URL}/flashcards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: cardTopic, count: 6 }),
      });
      const data = await res.json();
      if (data.error) alert(data.error);
      setFlashcards(data.flashcards || []);
    } catch {
      alert("❌ Error talking to backend!");
    }
    setLoading(false);
  }

  const score = questions.reduce(
    (acc, q, idx) => (selectedAnswers[idx] === q.correct_index ? acc + 1 : acc),
    0
  );

  const tabBtn = (id) => ({
    padding: "10px 16px",
    borderRadius: "8px",
    border: "1px solid #475569",
    background: activeTab === id ? "#2563eb" : "#1e293b",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
  });

  const cardStyle = {
    marginTop: "20px",
    padding: "20px",
    border: "1px solid #475569",
    borderRadius: "12px",
    background: "#0f172a",
    textAlign: "left",
  };

  const badgeStyle = {
    marginRight: "8px",
    padding: "3px 8px",
    background: "#2563eb",
    color: "white",
    borderRadius: "6px",
    fontSize: "13px",
  };

  return (
    <div style={{ maxWidth: "820px", margin: "30px auto", fontFamily: "sans-serif", padding: "20px", color: "#f8fafc" }}>
      <h1 style={{ textAlign: "center" }}>📚 AI Study Assistant</h1>

      {/* Upload PDF */}
      <div style={cardStyle}>
        <h3 style={{ marginTop: 0 }}>1. Upload Your Study PDF</h3>
        <input type="file" accept=".pdf" onChange={(e) => setFile(e.target.files[0])} />
        <button onClick={handleUpload} disabled={loading} style={{ marginLeft: "10px", padding: "8px 16px" }}>
          {loading ? "Processing..." : "Upload PDF"}
        </button>
        {uploadStatus && <p style={{ marginTop: "10px", marginBottom: 0 }}>{uploadStatus}</p>}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "10px", marginTop: "20px", justifyContent: "center", flexWrap: "wrap" }}>
        <button style={tabBtn("ask")} onClick={() => setActiveTab("ask")}>💬 Ask Notes</button>
        <button style={tabBtn("explain")} onClick={() => setActiveTab("explain")}>💡 Explain</button>
        <button style={tabBtn("quiz")} onClick={() => setActiveTab("quiz")}>📝 Quiz</button>
        <button style={tabBtn("flashcards")} onClick={() => setActiveTab("flashcards")}>🃏 Flashcards</button>
      </div>

      {/* Ask Tab */}
      {activeTab === "ask" && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Ask Questions From Your Notes</h3>
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAsk()}
            placeholder="Ask anything from your PDF..."
            style={{ width: "72%", padding: "9px", borderRadius: "6px" }}
          />
          <button onClick={handleAsk} disabled={loading} style={{ marginLeft: "10px", padding: "9px 16px" }}>
            Ask
          </button>

          {answer && (
            <div style={{ marginTop: "15px", whiteSpace: "pre-wrap" }}>
              <p>{answer}</p>
              {pages.length > 0 && (
                <div>
                  <strong>Sources: </strong>
                  {pages.map((p) => <span key={p} style={badgeStyle}>Page {p}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Explain Tab */}
      {activeTab === "explain" && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Explain Any Concept Simply</h3>
          <input
            type="text"
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleExplain()}
            placeholder="e.g. Transformer, Tokenization..."
            style={{ width: "72%", padding: "9px", borderRadius: "6px" }}
          />
          <button onClick={handleExplain} disabled={loading} style={{ marginLeft: "10px", padding: "9px 16px" }}>
            Explain
          </button>

          {explanation && (
            <div style={{ marginTop: "15px", whiteSpace: "pre-wrap" }}>
              <p>{explanation}</p>
              {explainPages.length > 0 && (
                <div>
                  <strong>Sources: </strong>
                  {explainPages.map((p) => <span key={p} style={badgeStyle}>Page {p}</span>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quiz Tab */}
      {activeTab === "quiz" && (
        <div style={cardStyle}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h3 style={{ marginTop: 0 }}>Practice Quiz</h3>
            {questions.length > 0 && <strong>Score: {score} / {questions.length}</strong>}
          </div>
          <input
            type="text"
            value={quizTopic}
            onChange={(e) => setQuizTopic(e.target.value)}
            placeholder="Optional topic (leave blank for full PDF)"
            style={{ width: "68%", padding: "9px", borderRadius: "6px" }}
          />
          <button onClick={handleGenerateQuiz} disabled={loading} style={{ marginLeft: "10px", padding: "9px 16px" }}>
            {loading ? "Generating..." : "Generate Quiz"}
          </button>

          {questions.map((q, qIndex) => (
            <div key={qIndex} style={{ marginTop: "18px", padding: "15px", border: "1px solid #334155", borderRadius: "8px", background: "#1e293b" }}>
              <p style={{ marginTop: 0 }}><strong>Q{qIndex + 1}. {q.question}</strong></p>
              {q.options.map((opt, optIndex) => {
                const picked = selectedAnswers[qIndex];
                let bg = "#334155";
                if (picked !== undefined) {
                  if (optIndex === q.correct_index) bg = "#16a34a";
                  else if (optIndex === picked) bg = "#dc2626";
                }
                return (
                  <button
                    key={optIndex}
                    onClick={() => setSelectedAnswers({ ...selectedAnswers, [qIndex]: optIndex })}
                    style={{ display: "block", width: "100%", textAlign: "left", margin: "6px 0", padding: "9px 12px", background: bg, color: "white", borderRadius: "6px", border: "none", cursor: "pointer" }}
                  >
                    {opt}
                  </button>
                );
              })}
              {selectedAnswers[qIndex] !== undefined && (
                <p style={{ marginTop: "10px", marginBottom: 0, fontSize: "14px", color: "#93c5fd" }}>
                  💡 {q.explanation} (Page {q.page})
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Flashcards Tab */}
      {activeTab === "flashcards" && (
        <div style={cardStyle}>
          <h3 style={{ marginTop: 0 }}>Study Flashcards (Click any card to flip!)</h3>
          <input
            type="text"
            value={cardTopic}
            onChange={(e) => setCardTopic(e.target.value)}
            placeholder="Optional topic (leave blank for full PDF)"
            style={{ width: "65%", padding: "9px", borderRadius: "6px" }}
          />
          <button onClick={handleGenerateFlashcards} disabled={loading} style={{ marginLeft: "10px", padding: "9px 16px" }}>
            {loading ? "Generating..." : "Generate Flashcards"}
          </button>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "15px", marginTop: "20px" }}>
            {flashcards.map((card, i) => {
              const isFlipped = flippedCards[i];
              return (
                <div
                  key={i}
                  onClick={() => setFlippedCards({ ...flippedCards, [i]: !isFlipped })}
                  style={{
                    padding: "18px",
                    minHeight: "130px",
                    borderRadius: "10px",
                    background: isFlipped ? "#1e3a8a" : "#1e293b",
                    border: "1px solid #475569",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <p style={{ margin: 0, fontWeight: isFlipped ? "normal" : "bold" }}>
                    {isFlipped ? card.back : card.front}
                  </p>
                  <div style={{ marginTop: "12px", fontSize: "12px", color: "#94a3b8", display: "flex", justifyContent: "space-between" }}>
                    <span>{isFlipped ? "Answer (click to flip)" : "Question (click to flip)"}</span>
                    <span>Page {card.page}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;