import crypto from "node:crypto";
import { createSession, getSession, markSubmitted } from "../models/sessionStore.js";
import {
  getPublishedQuestions,
  getQuestionBankConfig,
  getQuestionById,
  sanitizeQuestion,
  scoreQuestion
} from "../models/questionBank.js";

const QUESTIONS_PER_ATTEMPT = 5;
const DEFAULT_YEAR = 2025;
const DEFAULT_LANGUAGE = "english";
const VALID_SQUADS = new Set(["juniors", "hauts"]);
const VALID_LANGUAGES = new Set(["english", "hindi"]);

function shuffle(items) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = crypto.randomInt(index + 1);
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

function publicConfig() {
  const config = getQuestionBankConfig();

  return {
    ...config,
    questionsPerAttempt: QUESTIONS_PER_ATTEMPT,
    durationSeconds: 30 * 60
  };
}

export function getConfig(_request, response) {
  response.json(publicConfig());
}

export async function createExperienceSession(request, response) {
  const body = await request.json();
  const squad = body.squad || "juniors";
  const language = body.language || DEFAULT_LANGUAGE;
  const year = body.year || DEFAULT_YEAR;

  if (!VALID_SQUADS.has(squad)) {
    response.status(400).json({ error: "Invalid squad" });
    return;
  }

  if (!VALID_LANGUAGES.has(language)) {
    response.status(400).json({ error: "Invalid language" });
    return;
  }

  const availableQuestions = getPublishedQuestions({ squad, language, year });

  if (availableQuestions.length < QUESTIONS_PER_ATTEMPT) {
    response.status(409).json({
      error: "Not enough reviewed questions for this paper",
      available: availableQuestions.length,
      required: QUESTIONS_PER_ATTEMPT
    });
    return;
  }

  const selectedQuestions = shuffle(availableQuestions).slice(0, QUESTIONS_PER_ATTEMPT);
  const session = createSession({ squad, language, year, questions: selectedQuestions });

  response.status(201).json({
    sessionId: session.id,
    squad,
    language,
    year,
    durationSeconds: 30 * 60,
    questions: selectedQuestions.map(sanitizeQuestion)
  });
}

export async function submitExperienceSession(request, response, params) {
  const session = getSession(params.sessionId);

  if (!session) {
    response.status(404).json({ error: "Session not found or expired" });
    return;
  }

  if (session.submitted) {
    response.status(409).json({ error: "Session already submitted" });
    return;
  }

  const body = await request.json();
  const answers = body.answers || {};
  const questionResults = session.questionIds.map((questionId, index) => {
    const question = getQuestionById(questionId);
    const result = scoreQuestion(question, answers[questionId]);

    return {
      id: questionId,
      order: index + 1,
      title: question.display?.title || `Question ${index + 1}`,
      attempted: result.attempted,
      correct: result.correct,
      userAnswer: answers[questionId] || "",
      correctAnswer: result.correctAnswer,
      points: result.points
    };
  });

  const attempted = questionResults.filter((result) => result.attempted).length;
  const correct = questionResults.filter((result) => result.correct).length;
  const wrong = attempted - correct;
  const score = questionResults.reduce((total, result) => total + result.points, 0);
  const submittedAt = Date.now();

  markSubmitted(session.id);

  response.json({
    sessionId: session.id,
    submittedAt,
    elapsedSeconds: Math.max(1, Math.round((submittedAt - session.startedAt) / 1000)),
    score: Math.max(0, score),
    attempted,
    correct,
    wrong,
    unattempted: session.questionIds.length - attempted,
    totalQuestions: session.questionIds.length,
    maxScore: session.questionIds.length * 100,
    questionResults
  });
}
