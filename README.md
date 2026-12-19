

# GamingHero



**AI gives answers. GamingHero builds understanding.**

> **Note for the AppQuest 2.0 jury:** this public repository is a **jury copy** of GamingHero. It contains the same code that runs the live app at https://gamingheros.vercel.app, with all keys, passwords and private settings removed. Our main development repository is private, because it is connected to the live Vercel deployment and its production settings.

GamingHero is a game-based learning web app. People now ask AI for answers and copy them without understanding. In GamingHero you cannot copy the answer: you have to **play, decide and think**. Short games, a 3D adventure and an AI coach named Aria teach four everyday skills:

| Plain name | Topic |
|---|---|
| Stay safe online | Cybersecurity |
| Know how AI learns | Machine Learning |
| Use AI wisely | Generative AI |
| Keep AI safe | AI Security |

It is free to play. A daily PRO pass (more AI-coach messages, hints, study plan) is billed to the user's Banglalink balance through **Applink** (OTP, Subscription and SMS APIs).

- **Live app:** https://gamingheros.vercel.app
- **Demo and promo videos:** https://drive.google.com/drive/folders/1SjHjqH-08bccGZlLhIeCE0qExrZQB8lO?usp=sharing
- **Proposal (PDF):** [docs/GamingHero-Proposal.pdf](docs/GamingHero-Proposal.pdf)
- **Hackathon:** AppQuest 2.0 (Banglalink Applink) · Track B: Community & Industry · Theme 2 · 05 EdTech & Future of Work (SDG 4, SDG 8)

## Team MARS (AiSafetyResearch)

| Member | Role |
|---|---|
| Mizanur Rahman | Team lead, Applink (SP) account holder, development and AI integration |
| Abdullah Shahed | Planning and business development |
| Abu Bokor | UX/UI design |
| Israt Jahan Mohona | Research |

All members are from **AiSafetyResearch**, a small team working on safe and trustworthy AI.

## What is inside

- **4 tracks × 8 stages**, 25+ short games (catch, slice, shoot, match-3, memory, runner, card battles), 4 story adventures and 4 final projects.
- **ByteBeasts:** a 3D creature adventure (three.js) where all four tracks are needed together.
- **Aria AI coach:** stage-aware answers, grounded in a 354-document knowledge base first and an LLM second. 5 AI messages a day free, 50 on PRO.
- **Habit:** XP, daily streaks, quests, certificates, leaderboard, SMS nudges.
- **Applink billing:** OTP → subscription → daily renewal → unsubscribe (one tap or SMS STOP).

## Project structure

```
.
├── index.html, app.js, app.css     main web app (single page)
├── intro.js, quiz.js, briefs.js    intro story, quizzes, stage briefs
├── coach.js, coach.css             Aria AI coach (front end)
├── config.js                       where the backend lives ('' = same site)
├── sw.js, manifest.webmanifest     installable app (PWA) + network-first cache
├── terms.html                      subscription terms and how to cancel
├── games/                          every game (HTML) + shared kits
│   ├── arcade.js / arcade.css      shared arcade kit (input, HUD, stages, quiz layer)
│   ├── minikit.js, legacy3d.js     helpers for smaller games
│   ├── story.js / story.css        story-adventure engine
│   └── bytebeasts.html / .js       3D adventure (bundled, source in tools/)
├── vendor/                         bundled 3D engines (source in tools/)
├── assets/                         images, fonts, heroes, icons, intro media
├── api/                            Vercel serverless backend (Node.js, no npm packages)
│   ├── gh.js                       single entry; routes are set in vercel.json
│   └── _lib/
│       ├── applink.js              Applink OTP / subscription / SMS + callbacks
│       ├── aria.js, kb.js, kb.json AI coach + knowledge base
│       └── supa.js                 Supabase (Postgres) helper
├── supabase/                       SQL to create the database tables
├── server/                         optional: run the same backend on your own server
├── tools/                          readable sources of the 3D bundles + build scripts
├── docs/                           setup guides and the proposal
├── vercel.json                     API routes, daily cron, cache headers
└── .env.example                    names of all settings (no real values)
```

## Run it locally

The front end is plain HTML/CSS/JavaScript, so no build step is needed.

```bash
# 1. front end only (games, intro, quizzes)
npx serve .            # or: python3 -m http.server 8080
# open http://localhost:8080

# 2. with the backend (Applink in mock mode, OTP is always 123456)
cp server/.env.example server/.env
cp server/ai.env.example server/ai.env     # optional, for Aria AI answers
node server/server.js
# open http://localhost:8080
```

## Deploy on Vercel

1. Import this repository in Vercel (framework: **Other**, no build command).
2. Create a Supabase project and run the SQL in `supabase/` (see [docs/SUPABASE-SETUP.md](docs/SUPABASE-SETUP.md)).
3. Add the settings from `.env.example` in **Vercel → Settings → Environment Variables**.
4. For live Applink billing, set `APPLINK_MODE=live`, add a static-IP proxy and allow-list its IPs in the Applink portal (see [docs/APPLINK-VERCEL.md](docs/APPLINK-VERCEL.md)).

## Applink integration

| Applink API | Used for |
|---|---|
| `/otp/request`, `/otp/verify` | confirm the user's Banglalink number before any charge |
| `/subscription/send` | subscribe (action 1) and unsubscribe (action 0) |
| `/subscription/query`, `/subscription/getSubscriberChargingInfo` | check PRO status and the last daily charge |
| notification URL `/applink/subscription` | renewals, failed charges and opt-outs |
| `/sms/send` + MO URL `/applink/sms` | welcome / streak / certificate SMS; users can text STOP |

Mock mode (`APPLINK_MODE=mock`) runs the whole flow without Applink, for testing.

## Rebuild the 3D bundles (only if you change them)

`vendor/gh3d.js`, `vendor/intro3d.js` and `games/bytebeasts.js` are bundled from the readable sources in `tools/`.

```bash
cd tools
npm install
npm run build        # rebuilds all three bundles
npm run build:kb     # rebuilds the Aria knowledge base
```

## Security

- No keys, passwords, tokens or real phone numbers are in this repository. All secrets live only in Vercel environment variables or in `server/.env` / `server/ai.env`, which are git-ignored.
- Phone numbers are shown masked and used only for billing and SMS.
- If you fork this project, create your own Applink, Supabase and AI keys.

## Credits

- Hosting and services: Vercel, Supabase, Fixie (static IP for Applink calls).
- 3D: [three.js](https://threejs.org) (MIT licence, see `vendor/three-LICENSE.txt`).
- Fonts: Russo One, Chakra Petch, Orbitron, Rajdhani (SIL Open Font Licence).
- Earth textures in the intro: NASA imagery (public domain). Other asset credits are in the `CREDITS.txt` files inside `assets/`.
- 2D game characters, enemies and many backgrounds: free game-asset packs from CraftPix.net and itch.io creators (ansimuz, Anokolisa, Neeka, PixelFranek and others), used under their free / CC0 / CC BY licences and modified by the team (recoloured, resized, cut, re-animated). See the `CREDITS.txt` files in `assets/`.
- Hero characters and Aria coach art: made with Figma AI image generation.
- Original: ByteBeasts 3D creatures (modelled in code), game designs, lessons, quizzes, stories and music. An AI coding assistant (Claude) helped write and test code and content.
