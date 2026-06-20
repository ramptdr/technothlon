import crypto from "node:crypto";

const SESSION_TTL_MS = 35 * 60 * 1000;
const sessions = new Map();

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [sessionId, session] of sessions.entries()) {
    if (session.expiresAt <= now) {
      sessions.delete(sessionId);
    }
  }
}

export function createSession({ squad, language, year, questions }) {
  cleanupExpiredSessions();

  const session = {
    id: crypto.randomUUID(),
    squad,
    language,
    year,
    questionIds: questions.map((question) => question.id),
    startedAt: Date.now(),
    expiresAt: Date.now() + SESSION_TTL_MS,
    submitted: false
  };

  sessions.set(session.id, session);
  return session;
}

export function getSession(sessionId) {
  cleanupExpiredSessions();
  const session = sessions.get(sessionId);

  if (!session || session.expiresAt <= Date.now()) {
    return null;
  }

  return session;
}

export function markSubmitted(sessionId) {
  const session = sessions.get(sessionId);
  if (session) {
    session.submitted = true;
  }
}
