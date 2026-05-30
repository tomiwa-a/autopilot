export default defineBackground(() => {
  console.log("[AutoPilot] Background service worker started");

  chrome.runtime.onInstalled.addListener((details) => {
    console.log("[AutoPilot] Extension installed:", details.reason);
  });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if ((message as { type: string }).type === "PING") {
      sendResponse({ status: "ok" });
    }
  });
});
