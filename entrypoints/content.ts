import { FloatingWidget } from "./components/FloatingWidget";
import { detectForm } from "../lib/form-detector";
import { injectFieldValue, highlightField } from "../lib/form-filler";
import { debug, detectCaptcha, isFieldEditable } from "../lib/utils";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_end",
  main() {
    debug("Content script loaded on", window.location.href);

    let widget: FloatingWidget | null = null;
    let idleTimeout: ReturnType<typeof setTimeout> | null = null;
    let formObserver: MutationObserver | null = null;
    let lastFieldCount = 0;

    function mountWidget() {
      if (widget) return;
      widget = new FloatingWidget(() => handleFill());
      detectAndUpdateUI();
      resetIdleTimer();
      startFormWatcher();
    }

    function startFormWatcher() {
      if (formObserver) return;

      formObserver = new MutationObserver(() => {
        const form = detectForm();
        if (form.fields.length !== lastFieldCount) {
          lastFieldCount = form.fields.length;
          debug("DOM mutation detected, fields:", form.fields.length);
          detectAndUpdateUI();
        }
      });

      formObserver.observe(document.body, {
        childList: true,
        subtree: true,
      });

      setTimeout(() => {
        formObserver?.disconnect();
        formObserver = null;
      }, 60000);
    }

    function resetIdleTimer() {
      if (idleTimeout) clearTimeout(idleTimeout);
      widget?.setIdle(false);
      idleTimeout = setTimeout(() => {
        widget?.setIdle(true);
      }, 30000);
    }

    function detectAndUpdateUI() {
      if (!widget) return;
      const form = detectForm();
      widget.setJobInfo(form.jobTitle, form.companyName);
      widget.setFieldCount(form.fields.length);
      debug("Detected fields:", form.fields.length, "Job:", form.jobTitle);
    }

    async function handleFill() {
      if (!widget) return;
      resetIdleTimer();

      if (detectCaptcha()) {
        widget.showToast("CAPTCHA detected — please solve it first", "error");
        return;
      }

      let apiKey = "";
      try {
        const result = await browser.storage.local.get("autopilot_api_key");
        apiKey = (result["autopilot_api_key"] as string) || "";
      } catch {}

      if (!apiKey) {
        widget.showToast("Set your API key in Settings first", "error");
        return;
      }

      let hasProfile = false;
      try {
        const result = await browser.storage.local.get("autopilot_profiles");
        const store = result["autopilot_profiles"];
        hasProfile = store?.profiles?.length > 0 && !!store?.active_profile_id;
      } catch {}

      if (!hasProfile) {
        widget.showToast("Create a profile in Settings first", "error");
        return;
      }

      const form = detectForm();
      if (form.fields.length === 0) {
        widget.showToast("No form fields detected on this page", "error");
        return;
      }

      const editableFields = form.fields.filter(isFieldEditable);
      if (editableFields.length === 0) {
        widget.showToast("All fields are disabled or read-only", "error");
        return;
      }

      debug("Filling", editableFields.length, "editable fields");

      widget.setLoading(true);

      let filledCount = 0;
      let failedCount = 0;

      for (const field of editableFields) {
        try {
          debug("Filling field:", field.label || field.name || field.type);
          const response = await browser.runtime.sendMessage({
            type: "GENERATE_FORM_FILL",
            apiKey,
            jobDescription: form.jobDescription,
            fieldLabel: field.label || field.name || field.placeholder || field.type,
            fieldType: field.type,
          });

          if (response?.content) {
            injectFieldValue(field, response.content);
            highlightField(field, "#22c55e");
            filledCount++;
            debug("Filled:", field.label, "→", response.content.slice(0, 50));
          } else if (response?.error) {
            failedCount++;
            console.warn(`[AutoPilot] Failed to fill "${field.label}":`, response.error);
          }
        } catch (err) {
          failedCount++;
          console.warn(`[AutoPilot] Error filling "${field.label}":`, err);
        }
      }

      widget.setLoading(false);

      if (filledCount > 0) {
        const msg = failedCount > 0
          ? `Filled ${filledCount} field${filledCount !== 1 ? "s" : ""} (${failedCount} failed)`
          : `Filled ${filledCount} field${filledCount !== 1 ? "s" : ""}`;
        widget.showToast(msg, "success");
      } else {
        widget.showToast("Could not fill any fields", "error");
      }

      debug("Done:", filledCount, "filled,", failedCount, "failed");
      detectAndUpdateUI();
    }

    mountWidget();

    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      switch ((message as { type: string }).type) {
        case "PING":
          sendResponse({ status: "ok" });
          break;
        case "DETECT_FORM":
          detectAndUpdateUI();
          sendResponse({ status: "ok" });
          break;
        case "TOGGLE_DEBUG":
          debug("Debug mode toggled");
          sendResponse({ status: "ok" });
          break;
        default:
          sendResponse({ status: "unknown" });
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.metaKey && e.shiftKey && e.key === "f") {
        e.preventDefault();
        handleFill();
      }
    });

    let scrollTimeout: ReturnType<typeof setTimeout> | null = null;
    window.addEventListener("scroll", () => {
      if (scrollTimeout) clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        widget?.setIdle(false);
        resetIdleTimer();
      }, 100);
    }, { passive: true });
  },
});
