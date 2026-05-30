document.addEventListener("DOMContentLoaded", async () => {
  document.getElementById("settings-btn")!.addEventListener("click", () => {
    browser.runtime.openOptionsPage();
  });

  const statusText = document.getElementById("status-text")!;
  const statusDot = document.getElementById("status-dot")!;
  const urlDisplay = document.getElementById("page-url")!;

  const [tab] = await browser.tabs.query({
    active: true,
    currentWindow: true,
  });

  if (!tab?.id || !tab.url) {
    statusText.textContent = "No active tab";
    statusDot.style.background = "#ff9800";
    return;
  }

  urlDisplay.textContent = new URL(tab.url).hostname;

  if (
    tab.url.startsWith("chrome://") ||
    tab.url.startsWith("chrome-extension://") ||
    tab.url.startsWith("about:")
  ) {
    statusText.textContent = "Extension pages not supported";
    statusDot.style.background = "#f44336";
    return;
  }

  try {
    const response = await browser.tabs.sendMessage(tab.id, { type: "PING" });

    if ((response as { status: string })?.status === "ok") {
      statusText.textContent = "Ready";
      statusDot.style.background = "#4caf50";
    }
  } catch {
    statusText.textContent = "Page not ready — reload or navigate to a job page";
    statusDot.style.background = "#ff9800";
  }
});
