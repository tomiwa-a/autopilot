# AutoPilot

An AI browser extension that lives as a floating widget — always there, never in the way. Tap it to auto-fill job applications with text tailored to your experience, resume, and skills.

## How It Works

```
[You click the floating button] 
  → Extension scrapes the job description + form fields
  → Bundles it with your saved profile + resume 
  → Sends to DeepSeek API for generation
  → Injects the text into the form
  → You review and submit
```

No auto-submit. Human-in-the-loop always.

## MVP Features

- **Floating widget** — sits unobtrusively on the page, follows you around like Grammarly
- **Manual trigger** — tap the widget to fill the current form
- **Profile storage** — save your name, skills, work history directly in the extension
- **Resume upload** — upload PDFs so the AI knows your actual experience
- **DeepSeek-powered** — cheap, fast LLM for generating tailored responses
- **Form detection** — finds job application fields on any page

## Architecture

```
Content Script (in-page) ←→ Service Worker (background) ←→ DeepSeek API
```

- **Content Script**: Scrapes DOM, injects text, shows the floating widget
- **Service Worker**: Orchestrates, stores profile, calls DeepSeek
- **DeepSeek API**: Generates responses from job context + your data

Data lives in `chrome.storage.local`. No external databases. No local daemon. No telemetry.

## Launcher

```json
{
  "name": "AutoPilot",
  "description": "AI job application assistant",
  "version": "0.1.0",
  "manifest_version": 3,
  "permissions": ["storage", "activeTab"],
  "host_permissions": ["https://api.deepseek.com/*"],
  "action": {
    "default_popup": "popup.html"
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content.js"]
    }
  ],
  "background": {
    "service_worker": "background.js"
  }
}
```

## Browser Support

**Chrome** — full support via Manifest V3.

**Safari** — not supported out of the box. Safari uses a different extension model (Safari Web Extensions) that requires:
- An Xcode project wrapping the extension
- Native macOS code for the background process (no service worker support)
- Converting `chrome.*` APIs to `browser.*` APIs via polyfill
- Submission through the Mac App Store

Cross-browser support would need a platform like [WXT](https://wxt.dev) or a build pipeline that targets both Chromium and Safari separately.
