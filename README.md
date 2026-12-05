# GAIA — General AI Image Analysis

GAIA is a clean, minimal web app for a school project demo. Users can upload a photo or capture one with their camera and receive a clear, plain-language explanation of what is in the image.

## Features

- Upload via click or drag-and-drop (`JPG`, `PNG`, `WEBP`, up to 10 MB)
- Rear-camera capture on mobile devices (with graceful fallback when unavailable)
- Browser-side resize and compression (max `1024px`) before uploading
- Structured analysis: **What is this?**, **Description**, **What's happening?**, **Objects**, and **Environment**
- Automatic multi-provider fallback on the backend (`Gemini` -> `Groq` -> `OpenRouter` -> `Cloudflare Workers AI`) with 15-second timeouts and 5-minute `429` rate-limit cooldowns
- School-safe content filtering with zero image storage

## Project Structure

```text
├── netlify/
│   └── functions/
│       ├── analyze.ts                  # Netlify Function endpoint (/api/analyze)
│       └── providers/
│           ├── manager.ts              # Fallback, timeout, and 429 cooldown logic
│           ├── prompt.ts               # Shared prompt, safety rules, JSON parser
│           ├── openaiCompatible.ts     # Shared OpenAI-compatible vision helper
│           ├── gemini.ts               # Google Gemini Flash vision provider
│           ├── groq.ts                 # Groq vision provider
│           ├── openrouter.ts           # OpenRouter vision provider
│           └── cloudflare.ts           # Cloudflare Workers AI vision provider
├── src/
│   ├── components/                     # Header, AboutDialog, ImageUploader, AnalysisResult, Footer
│   ├── hooks/                          # useImageInput, useImageAnalysis
│   ├── services/                       # imageProcessor (validation + resize), analyzeApi
│   ├── styles/app.css                  # Light academic CSS
│   └── types/analysis.ts
├── .env.example
├── netlify.toml
└── vite.config.ts
```

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` (or fill in the generated `.env` file) with your API keys and desired model IDs. At least one provider must be configured; configuring multiple providers enables automatic fallback.

### Where to Get API Keys

1. **Google Gemini** (`GEMINI_API_KEY`, `GEMINI_MODEL=gemini-flash-latest`)
   - Visit [Google AI Studio](https://aistudio.google.com/apikey) and create an API key.
2. **Groq** (`GROQ_API_KEY`, `GROQ_MODEL=qwen/qwen3.8-27b`)
   - Visit [Groq Console](https://console.groq.com/keys) and create an API key.
3. **OpenRouter** (`OPENROUTER_API_KEY`, `OPENROUTER_MODEL=google/gemini-flash-latest`)
   - Visit [OpenRouter Keys](https://openrouter.ai/keys) and create an API key.
4. **Cloudflare Workers AI** (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_MODEL=@cf/google/gemma-4-26b-a4b-it`)
   - Open the [Cloudflare Dashboard](https://dash.cloudflare.com/), copy your **Account ID**, and create an API token with **Workers AI: Read/Edit** permissions.

## Running Locally

Start the development server (includes the local `/api/analyze` route backed by `netlify/functions/analyze.ts`):

```bash
npm run dev
```

Or run with the Netlify CLI if installed globally (`npm install -g netlify-cli`):

```bash
netlify dev
```

Run unit tests and production build:

```bash
npm test
npm run build
```

## Deploying to Netlify

1. Push this repository to GitHub, GitLab, or Bitbucket (note: `.env` is gitignored and will not be pushed).
2. In [Netlify](https://app.netlify.com/), click **Add new site** -> **Import an existing project** and select your repository.
3. Netlify automatically reads `netlify.toml`:
   - **Build command:** `npm run build`
   - **Publish directory:** `dist`
   - **Functions directory:** `netlify/functions`
4. Open **Site configuration -> Environment variables** in Netlify and add your keys and model IDs from `.env.example`.
5. Trigger a deploy (or redeploy after adding environment variables).
