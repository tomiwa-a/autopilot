# AutoPilot

An AI browser extension that fills job applications for you. A floating compass widget sits on any page — click it, and it detects form fields, generates tailored responses using your profile and resume, and injects them into the form.

**No auto-submit. You review everything before submitting.**

## Quick Start

1. Install the extension from the Chrome Web Store (or load unpacked)
2. Click the extension icon → **Open Settings**
3. Create your profile (name, email, skills, employment history)
4. Upload your resume PDF (optional but recommended)
5. Enter your [DeepSeek API key](https://platform.deepseek.com/api_keys) → click **Test Connection**
6. Navigate to any job application page
7. Click the compass widget → **Fill Form**

## Features

- **Floating widget** — compass icon, draggable, persists position across page loads
- **Shadow DOM traversal** — finds form fields inside Shadow DOM boundaries (Ashby, Greenhouse, Lever)
- **AI-powered fill** — generates tailored responses for every field using your profile + resume
- **Smart injection** — handles React/Vue controlled inputs with proper event dispatch
- **PDF upload** — extracts text from uploaded resumes for context
- **Multi-profile** — switch between personas for different job types
- **Context menu** — right-click → "Fill with AutoPilot"
- **Keyboard shortcut** — `Cmd+Shift+F` (Mac) or `Ctrl+Shift+F` (Windows)
- **CAPTCHA detection** — warns you before attempting to fill
- **Rate limit handling** — automatic retry with exponential backoff

## Architecture

```
Content Script (in-page) ←→ Service Worker (background) ←→ DeepSeek API
         │                          │
    FloatingWidget            chrome.storage.local
    form-detector.ts          (profiles, documents, api key)
    form-filler.ts
    utils.ts
```

- **Content Script**: Detects form fields (including Shadow DOM), injects text, shows the floating widget
- **Service Worker**: Handles API calls, builds prompts from profile + resume context
- **DeepSeek API**: `deepseek-v4-flash` model ($0.14/M input tokens)

## Development

```bash
npm install
npm run dev      # Opens Chrome with hot-reload to test page
npm run build    # Production build to .output/
npm run zip      # Package for Chrome Web Store
```

## Project Structure

```
autopilot/
├── entrypoints/
│   ├── background.ts          # Service worker — API calls, message routing
│   ├── content.ts             # Content script — orchestrates fill flow
│   ├── components/
│   │   └── FloatingWidget.ts  # Shadow DOM widget (compass icon + popover)
│   ├── popup/                 # Extension popup (status indicator)
│   └── options/               # Settings page (profile, docs, API key)
├── lib/
│   ├── profile-schema.ts      # Profile TypeScript types
│   ├── documents-schema.ts    # Document types with chunking
│   ├── storage.ts             # chrome.storage.local CRUD
│   ├── deepseek.ts            # DeepSeek API client with retry
│   ├── prompts.ts             # System + user prompt templates
│   ├── form-detector.ts       # DOM scanner with Shadow DOM traversal
│   ├── form-filler.ts         # Text injection with React/Vue bypass
│   ├── pdf-extract.ts         # PDF text extraction (pdfjs-dist)
│   └── utils.ts               # Debug mode, CAPTCHA detection
├── icons/                     # Extension icons (16-256px)
├── public/
│   └── test-form.html         # Dev test page
├── wxt.config.ts              # WXT framework config
└── phases.md                  # Implementation roadmap
```

## Privacy

- **Zero telemetry** — no data is sent to any server except the DeepSeek API
- **No analytics** — no tracking, no fingerprinting
- **Local storage only** — profiles, resumes, and API keys stay in `chrome.storage.local`
- **API calls go to DeepSeek only** — your data is used solely to generate responses
- **No third-party services** — no Google Analytics, no Sentry, no Mixpanel

See [PRIVACY.md](PRIVACY.md) for full details.

## Browser Support

**Chrome** — full support via Manifest V3.

**Safari** — not supported. Requires Xcode project wrapper and native background process.

## License

MIT
