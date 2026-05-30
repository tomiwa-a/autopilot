import { DetectedField } from "./form-detector";
import { Profile } from "./profile-schema";

export function injectFieldValue(field: DetectedField, value: string): void {
  const el = field.element;
  const tag = el.tagName.toLowerCase();

  if (tag === "select") {
    injectSelect(el as HTMLSelectElement, value);
    return;
  }

  if (el.getAttribute("contenteditable") === "true") {
    el.textContent = value;
    dispatchEvents(el);
    return;
  }

  const input = el as HTMLInputElement | HTMLTextAreaElement;
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    tag === "textarea" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype,
    "value",
  )?.set;

  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(input, value);
  } else {
    input.value = value;
  }

  dispatchEvents(input);
}

function injectSelect(select: HTMLSelectElement, value: string): void {
  const lowerValue = value.toLowerCase();
  let matched = false;

  for (const option of Array.from(select.options)) {
    if (
      option.value.toLowerCase() === lowerValue ||
      option.textContent?.toLowerCase().trim() === lowerValue
    ) {
      select.value = option.value;
      matched = true;
      break;
    }
  }

  if (!matched) {
    for (const option of Array.from(select.options)) {
      if (
        option.textContent?.toLowerCase().includes(lowerValue) ||
        lowerValue.includes(option.textContent?.toLowerCase().trim() || "")
      ) {
        select.value = option.value;
        matched = true;
        break;
      }
    }
  }

  if (matched) {
    dispatchEvents(select);
  }
}

function dispatchEvents(el: HTMLElement): void {
  el.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new Event("change", { bubbles: true, cancelable: true }));
  el.dispatchEvent(new Event("blur", { bubbles: true, cancelable: true }));
}

export function highlightField(field: DetectedField, color: string = "#F97316"): void {
  const el = field.element;
  (el as HTMLElement).style.outline = `2px solid ${color}`;
  (el as HTMLElement).style.outlineOffset = "2px";

  setTimeout(() => {
    (el as HTMLElement).style.outline = "";
    (el as HTMLElement).style.outlineOffset = "";
  }, 3000);
}

export function mapProfileToField(
  field: DetectedField,
  profile: Profile,
): string | null {
  if (!field.isStatic || !field.staticKey) return null;

  const key = field.staticKey;

  switch (key) {
    case "first_name":
      return profile.personal.first_name;
    case "last_name":
      return profile.personal.last_name;
    case "email":
      return profile.personal.email;
    case "phone":
      return profile.personal.phone;
    case "location":
      return profile.personal.location;
    case "github_url":
      return profile.personal.github_url;
    case "linkedin_url":
      return profile.personal.linkedin_url;
    default:
      return null;
  }
}
