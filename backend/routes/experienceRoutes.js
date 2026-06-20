import { createExperienceSession, getConfig, submitExperienceSession } from "../controllers/experienceController.js";

export async function experienceRoutes(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === "GET" && url.pathname === "/api/experience/config") {
    getConfig(request, response);
    return true;
  }

  if (request.method === "POST" && url.pathname === "/api/experience/sessions") {
    await createExperienceSession(request, response);
    return true;
  }

  const submitMatch = url.pathname.match(/^\/api\/experience\/sessions\/([^/]+)\/submit$/);
  if (request.method === "POST" && submitMatch) {
    await submitExperienceSession(request, response, { sessionId: submitMatch[1] });
    return true;
  }

  return false;
}
