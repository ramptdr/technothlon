import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.cwd(), "..", "data", "verified");

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function normalizeQuestion(rawQuestion) {
  return {
    id: rawQuestion._id,
    source: rawQuestion.source,
    display: rawQuestion.display || {},
    answer: rawQuestion.answer || {},
    scoring: rawQuestion.scoring || { points: 100, negativePoints: 0 },
    tags: rawQuestion.tags || [],
    difficulty: rawQuestion.difficulty ?? null,
    status: rawQuestion.status
  };
}

function loadQuestions() {
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) => path.join(DATA_DIR, file));

  return files.flatMap((file) => {
    const parsed = readJson(file);
    return (parsed.questions || []).map(normalizeQuestion);
  });
}

const questionBank = loadQuestions();

export function getQuestionBankConfig() {
  const reviewedQuestions = questionBank.filter((question) => question.status === "reviewed");
  const years = new Set();
  const languages = new Set();
  const squads = new Set();

  reviewedQuestions.forEach((question) => {
    if (question.source?.year) {
      years.add(Number(question.source.year));
    }

    if (question.source?.language) {
      languages.add(question.source.language);
    }

    if (question.source?.squad) {
      squads.add(question.source.squad);
    }
  });

  return {
    years: [...years].sort((a, b) => b - a),
    languages: [...languages].sort(),
    squads: [...squads].sort()
  };
}

export function getPublishedQuestions({ squad, language = "english", year }) {
  return questionBank.filter((question) => {
    const source = question.source || {};
    return (
      question.status === "reviewed" &&
      source.squad === squad &&
      source.language === language &&
      (!year || Number(source.year) === Number(year))
    );
  });
}

export function getQuestionById(id) {
  return questionBank.find((question) => question.id === id);
}

export function sanitizeQuestion(question, index) {
  const display = question.display || {};
  return {
    id: question.id,
    source: {
      year: question.source?.year,
      squad: question.source?.squad,
      language: question.source?.language,
      paper: question.source?.paper,
      questionNo: question.source?.questionNo
    },
    letter: String.fromCharCode(65 + index),
    originalLetter: display.letter || "",
    order: index + 1,
    title: display.title || `Question ${index + 1}`,
    story: display.story || [],
    questionLines: display.question || [],
    options: display.options || [],
    assets: display.assets || [],
    helper:
      display.helperText?.[0] ||
      (question.answer?.type === "mcq" ? "Select one option" : "Enter your answer"),
    answerType: question.answer?.type || "integer",
    points: question.scoring?.points || 100
  };
}

export function scoreQuestion(question, rawAnswer) {
  const answer = String(rawAnswer || "").trim();
  if (!answer) {
    return {
      attempted: false,
      correct: false,
      points: 0,
      correctAnswer: question.answer?.correct || ""
    };
  }

  const acceptedAnswers = (question.answer?.accepted || [question.answer?.correct || ""]).map((accepted) =>
    String(accepted).trim().toLowerCase()
  );
  const correct = acceptedAnswers.includes(answer.toLowerCase());

  return {
    attempted: true,
    correct,
    points: correct ? question.scoring?.points || 100 : -(question.scoring?.negativePoints || 0),
    correctAnswer: question.answer?.correct || ""
  };
}
