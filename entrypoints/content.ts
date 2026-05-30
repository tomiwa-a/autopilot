import { FloatingWidget } from "./components/FloatingWidget";

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_end",
  main() {
    console.log("[AutoPilot] Content script loaded");

    let widget: FloatingWidget | null = null;

    function mountWidget() {
      if (!widget) {
        widget = new FloatingWidget();
      }
    }

    function unmountWidget() {
      widget?.destroy();
      widget = null;
    }

    mountWidget();

    browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      switch ((message as { type: string }).type) {
        case "PING":
          sendResponse({ status: "ok" });
          break;
        default:
          sendResponse({ status: "unknown" });
      }
    });
  },
});
