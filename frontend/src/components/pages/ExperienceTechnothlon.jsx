import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Lock,
  Play,
  Trophy
} from "lucide-react";
import "./ExperienceTechnothlon.css";
import logo from "../assets/technologo.png";
import owl from "../assets/techno-owl.png";
import hero from "../assets/hero-logic.png";

const STAGES = {
  LANDING: "landing",
  GRID: "grid",
  QUESTION: "question",
  RESULTS: "results"
};

const EXAM_SECONDS = 30 * 60;
const QUESTIONS_PER_ATTEMPT = 5;
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:4000";

async function createRemoteSession(squad) {
  const response = await fetch(`${API_BASE_URL}/api/experience/sessions`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ squad, language: "english", year: 2025 })
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || "Could not start contest");
  }

  return payload;
}

async function submitRemoteSession(sessionId, answers) {
  const response = await fetch(`${API_BASE_URL}/api/experience/sessions/${sessionId}/submit`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ answers })
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.error || "Could not submit contest");
  }

  return payload;
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60).toString().padStart(2, "0");
  const remainingSeconds = (safeSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function Header() {
  return (
    <header className="exp-header">
      <img src={logo} alt="Technothlon" className="exp-logo" />
      <nav>
        <span>About Us</span>
        <span>Technopedia</span>
        <span>PYQS</span>
        <span>Contact Us</span>
      </nav>
      <button className="exp-login">Login</button>
    </header>
  );
}

function Landing({ onEnter }) {
  return (
    <main className="exp-landing">
      <Header />
      <section className="exp-hero">
        <div>
          <p className="exp-kicker">Experience Technothlon</p>
          <h1>The Ultimate Test of Logic</h1>
          <p>
            Try a free 30-minute sample exam with 5 Technothlon-style questions.
            Choose your squad and get a quick feel of the logic, pressure, and
            question style before registering.
          </p>
          <div className="exp-squad-actions">
            <button className="exp-primary" onClick={() => onEnter("juniors")}>
              Juniors <ArrowRight size={18} />
            </button>
            <button className="exp-primary secondary" onClick={() => onEnter("hauts")}>
              Hauts <ArrowRight size={18} />
            </button>
          </div>
        </div>
        <img src={hero} alt="" className="exp-hero-art" />
      </section>
    </main>
  );
}

function ContestGrid({ selectedSquad, questions, started, timeLeft, onStartClick, onOpenQuestion, onEndContest }) {
  const visibleQuestions = questions.length
    ? questions
    : Array.from({ length: QUESTIONS_PER_ATTEMPT }, (_, index) => ({
        id: `placeholder-${index}`,
        letter: String.fromCharCode(65 + index),
        title: "Question Locked",
        points: 100
      }));

  return (
    <main className={`exp-contest ${started ? "contest-started" : ""}`}>
      <img src={logo} alt="Technothlon" className="exp-contest-logo" />
      <section className="exp-contest-header">
        <div className="exp-user">
          <span className="exp-avatar">S</span>
          <span>Sample Id</span>
        </div>
        <h1>Experience Technothlon</h1>
        <p className="exp-squad-label">{selectedSquad === "hauts" ? "Hauts Squad" : "Juniors Squad"}</p>
        <div className="exp-heading-cards">
          <div><CircleHelp size={24} /><strong>{QUESTIONS_PER_ATTEMPT}</strong><span>Total Questions</span></div>
          <div><Trophy size={24} /><strong>{QUESTIONS_PER_ATTEMPT * 100}</strong><span>Total Points</span></div>
          <div><Clock3 size={24} /><strong>{started ? formatTime(timeLeft) : "30 min"}</strong><span>Exam Clock</span></div>
        </div>
      </section>

      <section className="exp-question-grid">
        {visibleQuestions.map((question) => (
          <article className={`exp-question-card ${started ? "unlocked" : "locked"}`} key={question.id}>
            <header>
              <span>{question.letter}</span>
              <strong>{question.points} pts</strong>
            </header>
            <div className="exp-question-card-body">
              <h3>{question.title}</h3>
              {started ? (
                <button className="exp-solve-button" onClick={() => onOpenQuestion(question.id)}>
                  Solve Now <ArrowRight size={18} />
                </button>
              ) : (
                <div className="exp-locked"><Lock size={18} /> Locked</div>
              )}
            </div>
          </article>
        ))}
      </section>

      <div className="exp-start-section">
        {started ? (
          <button className="exp-end-button" onClick={onEndContest}>End Contest</button>
        ) : (
          <button className="exp-start-button" onClick={onStartClick}><Play size={18} /> Start<br />Contest <ArrowRight size={24} /></button>
        )}
      </div>
      <img src={owl} alt="" className="exp-corner-owl" />
    </main>
  );
}

function StartModal({ loading, error, onCancel, onConfirm }) {
  return (
    <div className="exp-modal-backdrop">
      <section className="exp-modal">
        <h2>Start Contest?</h2>
        <p>
          This sample has 5 English questions and a 30-minute exam window. Every
          attempt can load a fresh random set, so students can try again anytime.
        </p>
        {error && <p className="exp-modal-error">{error}</p>}
        <div className="exp-modal-actions">
          <button className="exp-modal-cancel" disabled={loading} onClick={onCancel}>Cancel</button>
          <button className="exp-modal-confirm" disabled={loading} onClick={onConfirm}>
            {loading ? "Starting..." : "Start Contest"}
          </button>
        </div>
      </section>
    </div>
  );
}

function QuestionView({ questionId, questions, answers, submitted, timeLeft, onBack, onAnswer, onSubmit, onMove }) {
  const index = questions.findIndex((question) => question.id === questionId);
  const question = questions[index];
  const answer = answers[question.id] || "";
  const isSubmitted = submitted[question.id];
  const isMcq = question.answerType === "mcq";

  return (
    <main className="exp-question-page">
      <div className="exp-question-topbar">
        <button className="exp-back-button" onClick={onBack}>
          <ChevronLeft size={20} /> Back
        </button>
        <div className="exp-live-timer"><Clock3 size={18} /> {formatTime(timeLeft)}</div>
      </div>
      <section className="exp-question-panel">
        <h1>Question {question.letter} - {question.title}</h1>
        <p className="exp-points">Points Available : {question.points}</p>
        {question.story.length > 0 && (
          <div className="exp-story-text">
            {question.story.map((line, lineIndex) => (
              <p key={`${question.id}-story-${lineIndex}`}>{line}</p>
            ))}
          </div>
        )}
        {question.assets.length > 0 && (
          <div className="exp-question-assets">
            {question.assets.map((asset) => (
              <figure key={`${question.id}-${asset.src}`}>
                <img src={asset.src} alt={asset.alt || ""} />
                {asset.alt && <figcaption>{asset.alt}</figcaption>}
              </figure>
            ))}
          </div>
        )}
        <div className="exp-question-text">
          {question.questionLines.map((line, lineIndex) => (
            line ? <p key={`${question.id}-question-${lineIndex}`}>{line}</p> : <br key={`${question.id}-question-${lineIndex}`} />
          ))}
        </div>
        <div className="exp-answer-section">
          <label className="exp-answer-label" htmlFor="answer-input">{question.helper}</label>
          {isMcq ? (
            <div className="exp-options-grid">
              {question.options.map((option) => (
                <button
                  className={`exp-option-button ${answer === option.id ? "selected" : ""}`}
                  key={option.id}
                  onClick={() => onAnswer(question.id, option.id)}
                  type="button"
                >
                  <span>{option.id}</span>
                  {option.text}
                </button>
              ))}
            </div>
          ) : (
            <input
              id="answer-input"
              type={question.answerType === "integer" || question.answerType === "decimal" ? "number" : "text"}
              value={answer}
              placeholder="Type your answer here..."
              onChange={(event) => onAnswer(question.id, event.target.value)}
            />
          )}
          <div className="exp-question-actions">
            <button className="exp-nav-button prev" disabled={index === 0} onClick={() => onMove(questions[index - 1].id)}>
              <ChevronLeft size={18} /> Prev
            </button>
            <button
              className="exp-nav-button next"
              disabled={index === questions.length - 1}
              onClick={() => onMove(questions[index + 1].id)}
            >
              Next <ChevronRight size={18} />
            </button>
            <button
              className={`exp-submit-button ${isSubmitted ? "submitted" : ""}`}
              disabled={!answer}
              onClick={() => onSubmit(question.id)}
            >
              {isSubmitted ? <><CheckCircle2 size={18} /> Submitted Successfully!</> : "Submit Answer"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

function Results({ result, onRestart }) {
  const stats = result || {
    attempted: 0,
    correct: 0,
    wrong: 0,
    unattempted: QUESTIONS_PER_ATTEMPT,
    score: 0,
    totalQuestions: QUESTIONS_PER_ATTEMPT,
    maxScore: QUESTIONS_PER_ATTEMPT * 100,
    questionResults: []
  };
  const completion = Math.round((stats.attempted / stats.totalQuestions) * 100);
  const elapsedMinutes = Math.max(1, Math.ceil((stats.elapsedSeconds || 1) / 60));
  const averageMinutes = stats.attempted ? Math.max(1, Math.ceil(elapsedMinutes / stats.attempted)) : 0;

  return (
    <main className="exp-results-page">
      <section className="exp-results">
        <h1><BarChart3 size={48} /> TechnoAnalysis Report</h1>
        <div className="exp-report-grid">
          <div className="exp-overall-card">
            <div className="exp-gauge">
              <span>{stats.score}/{stats.maxScore}</span>
              <small>Overall Score</small>
            </div>
            <div className="exp-report-meta">
              <section>
                <p>Time taken</p>
                <strong>{elapsedMinutes}</strong>
                <span>Avg: {averageMinutes} min/Q</span>
              </section>
              <section>
                <p>Completion rate</p>
                <strong>{completion}%</strong>
                <span>{stats.attempted}/{stats.totalQuestions} questions</span>
              </section>
            </div>
          </div>
          <div className="exp-count-card">
            <div className="blue"><span>Attempted</span><strong>{stats.attempted}</strong></div>
            <div className="red"><span>Wrong</span><strong>{stats.wrong}</strong></div>
            <div className="green"><span>Correct</span><strong>{stats.correct}</strong></div>
            <div className="gold"><span>Unattempted</span><strong>{stats.unattempted}</strong></div>
          </div>
        </div>
        <div className="exp-final-score-card">
          <h2>Final Score</h2>
          <strong>{stats.score}</strong>
          <span>Total Points</span>
        </div>
        <table className="exp-result-table">
          <thead>
            <tr><th>Question</th><th>Attempts</th><th>Your Answer</th><th>Correct Answer</th><th>Status</th></tr>
          </thead>
          <tbody>
            {stats.questionResults.map((question) => {
              return (
                <tr key={question.id}>
                  <td>Q{question.order}</td>
                  <td>{question.attempted ? 1 : 0}</td>
                  <td>{question.userAnswer || "-"}</td>
                  <td>{question.correctAnswer}</td>
                  <td>{question.attempted ? (question.correct ? "Correct" : "Wrong") : "Unattempted"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <button className="exp-primary" onClick={onRestart}>Try Again</button>
      </section>
    </main>
  );
}

export default function ExperienceTechnothlon() {
  const [stage, setStage] = useState(STAGES.LANDING);
  const [selectedSquad, setSelectedSquad] = useState("juniors");
  const [sessionId, setSessionId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [started, setStarted] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [activeQuestionId, setActiveQuestionId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState({});
  const [timeLeft, setTimeLeft] = useState(EXAM_SECONDS);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
  }, [stage, activeQuestionId]);

  useEffect(() => {
    if (!started || stage === STAGES.RESULTS) {
      return undefined;
    }

    const timerId = window.setInterval(() => {
      setTimeLeft((current) => {
        if (current <= 1) {
          window.clearInterval(timerId);
          endContest();
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [started, stage, sessionId, answers]);

  const endContest = async () => {
    if (!sessionId) {
      return;
    }

    setLoading(true);
    setError("");

    try {
      const nextResult = await submitRemoteSession(sessionId, answers);
      setResult(nextResult);
      setStage(STAGES.RESULTS);
    } catch (nextError) {
      setError(nextError.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSessionId(null);
    setQuestions([]);
    setStarted(false);
    setShowStartModal(false);
    setActiveQuestionId(null);
    setAnswers({});
    setSubmitted({});
    setTimeLeft(EXAM_SECONDS);
    setResult(null);
    setError("");
    setStage(STAGES.LANDING);
  };

  return (
    <>
      {stage === STAGES.LANDING && <Landing onEnter={(squad) => {
        setSelectedSquad(squad);
        setQuestions([]);
        setSessionId(null);
        setActiveQuestionId(null);
        setResult(null);
        setError("");
        setStage(STAGES.GRID);
      }} />}
      {stage === STAGES.GRID && (
        <ContestGrid
          selectedSquad={selectedSquad}
          questions={questions}
          started={started}
          timeLeft={timeLeft}
          onStartClick={() => setShowStartModal(true)}
          onOpenQuestion={(id) => {
            setActiveQuestionId(id);
            setStage(STAGES.QUESTION);
          }}
          onEndContest={endContest}
        />
      )}
      {stage === STAGES.QUESTION && activeQuestionId && (
        <QuestionView
          questionId={activeQuestionId}
          questions={questions}
          answers={answers}
          submitted={submitted}
          timeLeft={timeLeft}
          onBack={() => setStage(STAGES.GRID)}
          onAnswer={(id, value) => setAnswers((current) => ({ ...current, [id]: value }))}
          onSubmit={(id) => setSubmitted((current) => ({ ...current, [id]: true }))}
          onMove={setActiveQuestionId}
        />
      )}
      {stage === STAGES.RESULTS && <Results result={result} onRestart={reset} />}
      {showStartModal && (
        <StartModal
          loading={loading}
          error={error}
          onCancel={() => setShowStartModal(false)}
          onConfirm={async () => {
            setLoading(true);
            setError("");

            try {
              const session = await createRemoteSession(selectedSquad);
              setSessionId(session.sessionId);
              setQuestions(session.questions);
              setStarted(true);
              setActiveQuestionId(session.questions[0].id);
              setAnswers({});
              setSubmitted({});
              setResult(null);
              setTimeLeft(session.durationSeconds || EXAM_SECONDS);
              setShowStartModal(false);
            } catch (nextError) {
              setError(nextError.message);
            } finally {
              setLoading(false);
            }
          }}
        />
      )}
    </>
  );
}
