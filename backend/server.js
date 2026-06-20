import http from "node:http";
import { experienceRoutes } from "./routes/experienceRoutes.js";
import { rateLimit } from "./middleware/rateLimit.js";

const PORT = Number(process.env.PORT || 4000);
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://127.0.0.1:5173";
const IS_PRODUCTION = process.env.NODE_ENV === "production";
const allowRequest = rateLimit({ windowMs: 60_000, max: 90 });

function resolveCorsOrigin(request) {
  const origin = request.headers.origin;

  if (!origin) {
    return FRONTEND_ORIGIN;
  }

  if (/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)) {
    return origin;
  }

  return FRONTEND_ORIGIN;
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function decorateResponse(response) {
  response.json = (payload) => sendJson(response, response.statusCode || 200, payload);
  response.status = (statusCode) => {
    response.statusCode = statusCode;
    return response;
  };
}

async function parseJsonRequest(request) {
  if (!["POST", "PUT", "PATCH"].includes(request.method)) {
    request.json = async () => ({});
    return;
  }

  let rawBody = "";
  for await (const chunk of request) {
    rawBody += chunk;
    if (rawBody.length > 128_000) {
      throw new Error("Request body too large");
    }
  }

  request.json = async () => (rawBody ? JSON.parse(rawBody) : {});
}

const server = http.createServer(async (request, response) => {
  decorateResponse(response);

  response.setHeader("access-control-allow-origin", resolveCorsOrigin(request));
  response.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
  response.setHeader("access-control-allow-headers", "content-type");
  response.setHeader("vary", "origin");

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (!allowRequest(request)) {
    sendJson(response, 429, { error: "Too many requests. Try again shortly." });
    return;
  }

  try {
    await parseJsonRequest(request);
    const handled = await experienceRoutes(request, response);

    if (!handled) {
      sendJson(response, 404, { error: "Not found" });
    }
  } catch (error) {
    sendJson(response, 500, {
      error: "Internal server error",
      ...(IS_PRODUCTION ? {} : { detail: error.message })
    });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Experience Technothlon API running on http://127.0.0.1:${PORT}`);
});
