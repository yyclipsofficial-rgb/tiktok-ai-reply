# TikTok AI Reply

Starter project for generating varied Egyptian Arabic replies to TikTok comments.

## Current status
- Reply engine for greetings, thanks, questions, and general comments.
- Basic link/spam moderation and duplicate-text suppression (in-memory prototype).
- Local dry-run API that suggests replies but does not publish comments.
- TikTok webhook route remains a placeholder until an authorized integration is configured.

## Run locally
Requires Node.js 20+.

```bash
npm install
cp .env.example .env
npm start
```

Health check: `GET /health`

Test a suggested reply:

```bash
curl -X POST http://localhost:3000/test/reply \
  -H "Content-Type: application/json" \
  -d '{"comment":"شكراً على الفيديو"}'
```

## Security
Never commit TikTok passwords, session cookies, or access tokens. Automatic reading or posting must use an authorized integration with the required permissions. Until then, the app stays in dry-run mode and never posts replies.
