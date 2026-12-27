# TikTok AI Reply

A Node.js starter for Egyptian Arabic comment-reply suggestions and manual review.

## Features
- Arabic reply suggestions for greetings, thanks, questions, and general comments.
- Basic link/spam moderation.
- Responsive Arabic dashboard at the app root (`/`).
- Add test comments, regenerate a suggestion, approve locally, or reject.
- Local JSON persistence in `data/comments.json` (excluded from Git).
- Automated Node.js tests through GitHub Actions.

## Run locally
Requires Node.js 20+.

```bash
npm install
cp .env.example .env
npm start
```

Open `http://localhost:3000`.

## API
- `GET /health`
- `GET /api/comments`
- `GET /api/stats`
- `POST /api/comments` with JSON `{"text":"أهلا بيك"}`
- `POST /api/comments/:id/approve`
- `POST /api/comments/:id/reject`
- `POST /api/comments/:id/regenerate`

## Important integration boundary
This version is a working local prototype for composing and reviewing replies. It does not log into TikTok, read private account data, or publish replies. The webhook endpoint is deliberately disabled until a permitted provider, authentication, and webhook verification are configured. Do not use passwords, browser cookies, or session tokens. Do not commit secrets.
