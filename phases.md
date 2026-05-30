# AutoPilot — Implementation Phases

## Phase 1: Project Scaffolding
- [x] Initialize npm project with `package.json`
- [x] Create `manifest.json` (Manifest V3) with permissions
- [x] Set up folder structure: `entrypoints/popup/`, `.output/`
- [x] Install and configure WXT with TypeScript
- [x] Create `popup/index.html`, `main.ts`, `style.css`
- [x] Create `content.ts` that logs "content script loaded"
- [x] Create `background.ts` with `chrome.runtime.onInstalled`
- [x] Add `.gitignore` (node_modules, dist, *.pem, .output, .wxt)
- [x] Wire up dev script (`npm run dev` via wxt CLI)
- [x] Build extension and verify all scripts compile (28.93 kB)

## Phase 2: Floating Widget UI
- [ ] Create floating widget div with absolute positioning
- [ ] Attach widget to DOM from content script
- [ ] Style widget as a small circular icon (CSS, no external deps)
- [ ] Make widget draggable with mouse events
- [ ] Add click handler that opens a mini popover/modal
- [ ] Design popover with "Fill Form" button
- [ ] Add smooth show/hide transitions
- [ ] Ensure widget persists across page navigation (SPA support)
- [ ] Test widget on multiple sites (no layout breakage)
- [ ] Add a close/minimize button to the popover

## Phase 3: Profile Storage
- [ ] Design profile JSON schema (name, email, phone, location, skills, work history)
- [ ] Create popup options page with profile form fields
- [ ] Save profile to `chrome.storage.local` on form submit
- [ ] Load and populate profile fields on options page open
- [ ] Add "Clear Profile" button with confirmation
- [ ] Create a simple profile viewer/editor UI
- [ ] Validate required fields before saving
- [ ] Store multiple profiles (support switching personas)
- [ ] Add export profile as JSON button
- [ ] Add import profile from JSON button

## Phase 4: Resume / Context Upload
- [ ] Add PDF file input to the options page
- [ ] Read PDF content using `pdfjs-dist` (bundled in extension)
- [ ] Extract text content from uploaded PDF
- [ ] Store extracted text in `chrome.storage.local`
- [ ] Show uploaded file name and status in UI
- [ ] Add "Remove Resume" button
- [ ] Support multiple document uploads (resume + cover letter samples)
- [ ] Chunk large documents for context window limits
- [ ] Display character/word count of uploaded content
- [ ] Store document metadata (upload date, filename, type)

## Phase 5: DeepSeek API Integration
- [ ] Create API key input field in options page
- [ ] Save API key to `chrome.storage.local`
- [ ] Build `background.js` function to call DeepSeek chat completions
- [ ] Handle HTTP errors, timeouts, and rate limits
- [ ] Construct system prompt with profile + resume context
- [ ] Create prompt template for form fill generation
- [ ] Create prompt template for cover letter generation
- [ ] Test API call manually with hardcoded context
- [ ] Stream response back to content script (optional)
- [ ] Add "Test Connection" button to verify API key works

## Phase 6: Form Detection & Scraping
- [ ] Scan DOM for `<input>`, `<textarea>`, `<select>` elements
- [ ] Classify fields by type (text, email, phone, URL, date, textarea)
- [ ] Extract field labels from `id`, `name`, `placeholder`, `aria-label`, adjacent labels
- [ ] Build a field metadata object: `{ selector, label, type, value }`
- [ ] Detect rich text editors (contenteditable divs, iframes)
- [ ] Map common job application fields (firstName, lastName, email, phone, resume, coverLetter)
- [ ] Identify the job description on the page (look for `description`, `about`, `role` sections)
- [ ] Extract company name and job title from page meta/headings
- [ ] Handle Shadow DOM fields with recursive `shadowRoot` traversal
- [ ] Build a "detected fields" preview in the widget popover

## Phase 7: Form Filling Engine
- [ ] Map static profile fields to detected form fields (name, email, phone, etc.)
- [ ] Auto-fill static fields without AI call
- [ ] Build "Fill Form" flow: scrape → bundle context → call API → inject
- [ ] Inject text into `<input>` and `<textarea>` with proper value setting
- [ ] Dispatch `input` and `change` events after injection (React/Vue fix)
- [ ] Handle `contenteditable` divs with `innerText` + event dispatch
- [ ] Handle `<select>` dropdowns by matching label text to options
- [ ] Highlight injected fields with a colored border
- [ ] Add "Regenerate" button next to AI-filled fields
- [ ] Add "Clear All" button to reset form

## Phase 8: Widget UX Polish
- [ ] Add "idle" state — widget dims/minimizes after inactivity
- [ ] Show loading spinner during API calls
- [ ] Display success/error toast notifications
- [ ] Add keyboard shortcut (Cmd+Shift+F) to trigger fill
- [ ] Animate widget position to follow scroll
- [ ] Remember widget position across page loads
- [ ] Add theme toggle (light/dark mode)
- [ ] Show detected job title + company in the popover
- [ ] Add field-by-field fill option (fill just one field)
- [ ] Right-click context menu integration ("Fill with AutoPilot")

## Phase 9: Error Handling & Edge Cases
- [ ] Handle no API key — show setup prompt
- [ ] Handle no profile — prompt user to create one
- [ ] Handle API errors with user-friendly messages
- [ ] Handle rate limiting with retry backoff
- [ ] Handle very long job descriptions (truncate with summary)
- [ ] Handle iframes — detect and attempt cross-frame messaging
- [ ] Handle dynamically loaded forms (watch DOM mutations)
- [ ] Handle CAPTCHA detection — warn user
- [ ] Handle disabled inputs and read-only fields gracefully
- [ ] Add debug mode that logs all actions to console

## Phase 10: Polish & Distribution Prep
- [ ] Write comprehensive README with screenshots
- [ ] Create demo GIF showing the fill flow
- [ ] Add privacy policy explaining zero telemetry
- [ ] Minify and tree-shake production build
- [ ] Generate extension icons (16, 32, 48, 128, 256)
- [ ] Create Chrome Web Store listing assets
- [ ] Set up CI/CD with GitHub Actions for build + lint
- [ ] Run security audit of permissions and API calls
- [ ] Write user guide / onboarding flow
- [ ] Tag v1.0.0 release
