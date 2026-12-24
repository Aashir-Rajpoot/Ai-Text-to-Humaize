# HumanWrite AI
Static site plus one Cloudflare Pages Function. No build step.

## Run locally
Copy `.env.example` to `.dev.vars`, set both values, then `npm run dev`. Test with `npm test`.

## Deploy
1. Push this folder to GitHub, keeping the folder structure.
2. Cloudflare > Workers & Pages > create a **Pages** project from the repository.
3. Framework: None. Build command: empty. Output directory: `public`.
4. Add secrets `ACCESS_CODE` and `TOKEN_SECRET`, then redeploy.
5. Add a rate limiting rule for `/api/verify`.

## Limits
Processing runs in the browser, so a technical user can bypass the word limit. Real enforcement needs server-side processing. A six-digit code is easy to guess or share.

## Not included yet
React/TypeScript, separate pages, OCR, spreadsheets, other writing modes, British/American option, AI model interface, PDF report export, PNG/ICO icons, social preview image, custom undo/redo.
