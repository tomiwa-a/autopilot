import { FloatingWidget } from "./components/FloatingWidget";
import { detectForm } from "../lib/form-detector";
import { injectFieldValue, highlightField, mapProfileToField } from "../lib/form-filler";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_end",
  main() {
    console.log("[AutoPilot] Content script loaded");

    let widget: FloatingWidget | null = null;
    let idleTimeout: ReturnType<typeof setTimeout> | null = null;

    function mountWidget() {
      if (widget) return;
      widget = new FloatingWidget(() => handleFill());
      detectAndUpdateUI();
      resetIdleTimer();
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
    }

    async function handleFill() {
      if (!widget) return;
      resetIdleTimer();

      const form = detectForm();
      if (form.fields.length === 0) {
        widget.showToast("No form fields detected on this page", "error");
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

      widget.setLoading(true);

      let filledCount = 0;

      for (const field of form.fields) {
        if (field.isStatic) {
          try {
            const profileResult = await browser.storage.local.get("autopilot_profiles");
            const store = profileResult["autopilot_profiles"];
            if (store?.profiles && store?.active_profile_id) {
              const profile = store.profiles.find(
                (p: { id: string }) => p.id === store.active_profile_id,
              );
              if (profile) {
                const value = mapProfileToField(field, profile);
                if (value) {
                  injectFieldValue(field, value);
                  highlightField(field, "#F97316");
                  filledCount++;
                  continue;
                }
              }
            }
          } catch {}
        }

        if (field.type === "textarea" || (!field.isStatic && field.type === "text")) {
          try {
            const response = await browser.runtime.sendMessage({
              type: "GENERATE_FORM_FILL",
              apiKey,
              jobDescription: form.jobDescription,
              fieldLabel: field.label || field.name || field.placeholder,
              fieldType: field.type,
            });

            if (response?.content) {
              injectFieldValue(field, response.content);
              highlightField(field, "#22c55e");
              filledCount++;
            } else if (response?.error) {
              console.warn(`[AutoPilot] Failed to fill "${field.label}":`, response.error);
            }
          } catch (err) {
            console.warn(`[AutoPilot] Error filling "${field.label}":`, err);
          }
        }
      }

      widget.setLoading(false);

      if (filledCount > 0) {
        widget.showToast(`Filled ${filledCount} field${filledCount !== 1 ? "s" : ""}`, "success");
      } else {
        widget.showToast("Could not fill any fields", "error");
      }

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
