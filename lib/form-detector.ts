export interface DetectedField {
  selector: string;
  element: HTMLElement;
  label: string;
  type: string;
  name: string;
  placeholder: string;
}

export interface DetectedForm {
  fields: DetectedField[];
  jobDescription: string;
  jobTitle: string;
  companyName: string;
}

function generateSelector(el: HTMLElement): string {
  if (el.id) return `#${CSS.escape(el.id)}`;
  if (el.getAttribute("name"))
    return `${el.tagName.toLowerCase()}[name="${CSS.escape(el.getAttribute("name")!)}"]`;
  if (el.className && typeof el.className === "string") {
    const cls = el.className.split(/\s+/).filter(Boolean)[0];
    if (cls) return `${el.tagName.toLowerCase()}.${CSS.escape(cls)}`;
  }
  const parent = el.parentElement;
  if (!parent) return el.tagName.toLowerCase();
  const index = Array.from(parent.children).indexOf(el);
  return `${generateSelector(parent as HTMLElement)} > ${el.tagName.toLowerCase()}:nth-child(${index + 1})`;
}

function getFieldLabel(el: HTMLElement): string {
  if (el.getAttribute("aria-label")) return el.getAttribute("aria-label")!;
  if (el.getAttribute("placeholder")) return el.getAttribute("placeholder")!;
  if (el.getAttribute("name")) return el.getAttribute("name")!;

  const id = el.id;
  if (id) {
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label) return label.textContent?.trim() || id;
  }

  const parentLabel = el.closest("label");
  if (parentLabel) return parentLabel.textContent?.trim() || "";

  const prev = el.previousElementSibling;
  if (prev && prev.tagName === "LABEL") return prev.textContent?.trim() || "";

  return "";
}

function classifyFieldType(el: HTMLElement): string {
  const tag = el.tagName.toLowerCase();
  if (tag === "textarea") return "textarea";
  if (tag === "select") return "select";
  if (tag === "input") return (el.getAttribute("type") || "text").toLowerCase();
  if (el.getAttribute("contenteditable") === "true") return "contenteditable";
  return "text";
}

function extractJobDescription(): string {
  const selectors = [
    '[class*="description"]',
    '[class*="job-desc"]',
    '[class*="posting"]',
    '[data-qa*="description"]',
    '[class*="role"]',
    '[class*="about"]',
  ];

  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.textContent && el.textContent.length > 100) {
      return el.textContent.trim().slice(0, 5000);
    }
  }

  const main = document.querySelector("main, article, [role='main']");
  if (main && main.textContent && main.textContent.length > 200) {
    return main.textContent.trim().slice(0, 5000);
  }

  return "";
}

function extractJobTitle(): string {
  const h1 = document.querySelector("h1");
  if (h1) return h1.textContent?.trim() || "";

  const og = document.querySelector('meta[property="og:title"]');
  if (og) return og.getAttribute("content") || "";

  return document.title.split(" - ")[0].trim();
}

function extractCompanyName(): string {
  const selectors = [
    '[class*="company"]',
    '[class*="org"]',
    '[data-qa*="company"]',
  ];

  for (const sel of selectors) {
    const el = document.querySelector(sel);
    if (el && el.textContent && el.textContent.length < 100) {
      return el.textContent.trim();
    }
  }

  const og = document.querySelector('meta[property="og:site_name"]');
  if (og) return og.getAttribute("content") || "";

  return "";
}

export function detectForm(): DetectedForm {
  const elements = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    "input, textarea, select, [contenteditable='true']"
  );

  const fields: DetectedField[] = [];
  const seen = new Set<string>();

  for (const el of elements) {
    const htmlEl = el as HTMLElement;
    if (htmlEl.offsetParent === null && !el.closest("[open], details[open]")) continue;
    if (el.closest("#autopilot-widget-host")) continue;

    const selector = generateSelector(htmlEl);
    if (seen.has(selector)) continue;
    seen.add(selector);

    const label = getFieldLabel(htmlEl);
    const type = classifyFieldType(htmlEl);
    const name = el.getAttribute("name") || "";
    const placeholder = el.getAttribute("placeholder") || "";

    fields.push({
      selector,
      element: htmlEl,
      label,
      type,
      name,
      placeholder,
    });
  }

  return {
    fields,
    jobDescription: extractJobDescription(),
    jobTitle: extractJobTitle(),
    companyName: extractCompanyName(),
  };
}
