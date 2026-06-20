# Experience Technothlon

This repository contains the submission-ready prototype for the **Experience Technothlon** feature. It gives students a Technopedia-style 30-minute sample contest with 5 random reviewed questions, server-side scoring, question images, and a TechnoAnalysis-style result page.

## What The Feature Does

- Lets a student choose `Juniors` or `Hauts`.
- Starts a 30-minute contest session from the backend.
- Randomly selects 5 reviewed questions from the verified question bank.
- Shows question content in this order: story, image/diagram, then question text/options.
- Keeps correct answers hidden from the frontend until final submission.
- Scores the attempt on the backend and returns attempted, correct, wrong, unattempted, score, and per-question review.

## Folder Structure

```text
backend/
  controllers/
  middleware/
  models/
  routes/
  server.js

data/
  verified/
    2025-english-questions.current-format.json

frontend/
  public/questions/
  src/components/assets/
  src/components/pages/
  src/main.jsx
```

## Run Locally

Open two terminals.

Terminal 1:

```bash
cd backend
npm start
```

The API runs at:

```text
http://127.0.0.1:4000
```

Terminal 2:

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, usually:

```text
http://127.0.0.1:5173
```

## Production Build

```bash
cd frontend
npm install
npm run build
```

The frontend build output is created in:

```text
frontend/dist
```

For production, set the frontend API URL if the backend is not on `127.0.0.1:4000`:

```bash
VITE_API_BASE_URL=https://your-api-domain.com npm run build
```

Also set the backend frontend origin:

```bash
FRONTEND_ORIGIN=https://your-website-domain.com NODE_ENV=production npm start
```

## API Endpoints

```text
GET  /api/experience/config
POST /api/experience/sessions
POST /api/experience/sessions/:sessionId/submit
```

Example session body:

```json
{
  "squad": "juniors",
  "language": "english",
  "year": 2025
}
```

## Adding More Questions

Add reviewed question JSON files inside:

```text
data/verified/
```

Images/diagrams used by questions should go inside:

```text
frontend/public/questions/<year>/<squad>/
```

Then reference them in the question JSON like this:

```json
"assets": [
  {
    "type": "image",
    "src": "/questions/2025/juniors/q01-main.png",
    "alt": "Question diagram"
  }
]
```

The backend automatically discovers reviewed years, squads, and languages from the verified JSON files. Hindi and older years can be added using the same schema.

## Security Notes

- Random selection happens on the backend.
- Correct answers are not sent to the frontend during the contest.
- Scoring happens on the backend.
- Basic request body limits and rate limiting are included.
- For heavy production traffic or multiple backend servers, move sessions and rate limiting from memory to Redis/database storage.

## Reviewer Checklist

1. Start the backend with `npm start`.
2. Start the frontend with `npm run dev`.
3. Choose Juniors or Hauts.
4. Start the contest and confirm 5 random questions appear.
5. Open a question and confirm the order is story, image, question, answer area.
6. Submit answers and end the contest.
7. Confirm the TechnoAnalysis report shows score, attempted, wrong, correct, and unattempted.
