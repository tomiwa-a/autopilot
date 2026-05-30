export default defineBackground(() => {
  console.log("[AutoPilot] Background service worker started");

  browser.runtime.onInstalled.addListener((details) => {
    console.log("[AutoPilot] Extension installed:", details.reason);
  });

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if ((message as { type: string }).type === "PING") {
      sendResponse({ status: "ok" });
    }
  });
});
