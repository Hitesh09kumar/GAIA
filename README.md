# GAIA — General AI Image Analysis

A minimal, school-safe web app that analyzes any photo or camera snapshot and explains what is in it in plain language.

Built as a school project demo with **React + TypeScript + Vite** on the frontend and **Netlify Functions** on the backend.

## Features

- **Upload or Capture**: Drag-and-drop, file picker, or rear camera capture on mobile devices.
- **Built-in Browser Conversion**: Automatically resizes (`max 1024px`) and converts supported images (`JPG`, `PNG`, `WEBP`, `GIF`, `BMP`, `AVIF`, `SVG`) to JPEG before sending.
- **Structured Output**: Shows **What is this?**, **Description**, **What's happening?**, **Objects**, and **Environment**.
- **Multi-Provider Fallback**: Automatically switches between **Google Gemini**, **Groq**, **OpenRouter**, and **Cloudflare Workers AI** on rate limits (`429`), timeouts (`15s`), or server errors.
- **School-Safe & Private**: Filters inappropriate content in the same request and never stores uploaded images.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Plain CSS, Lucide Icons
- **Backend**: Netlify Functions (TypeScript)
- **Testing**: Vitest

## Quick Start

1. **Clone and install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Add at least one API key to `.env` (adding multiple enables automatic fallback):

   | Provider | Env Variables | Where to get a key |
   | --- | --- | --- |
   | Google Gemini | `GEMINI_API_KEY`, `GEMINI_MODEL` | [Google AI Studio](https://aistudio.google.com/apikey) |
   | Groq | `GROQ_API_KEY`, `GROQ_MODEL` | [Groq Console](https://console.groq.com/keys) |
   | OpenRouter | `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | [OpenRouter Keys](https://openrouter.ai/keys) |
   | Cloudflare Workers AI | `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_MODEL` | [Cloudflare Dashboard](https://dash.cloudflare.com/) |

3. **Run locally**
   ```bash
   npm run dev
   ```
   Or with Netlify CLI:
   ```bash
   netlify dev
   ```

4. **Test & Build**
   ```bash
   npm test
   npm run build
   ```

## Deploy to Netlify

1. Push this repository to GitHub (`.env` is gitignored).
2. Import the repository in [Netlify](https://app.netlify.com/) — `netlify.toml` configures the build (`npm run build`), publish directory (`dist`), and functions (`netlify/functions`).
3. Add your API keys and model IDs from `.env.example` under **Site configuration → Environment variables**, then deploy.
