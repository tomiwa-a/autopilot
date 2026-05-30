document.getElementById("options-btn")?.addEventListener("click", () => {
  browser.runtime.openOptionsPage();
});

document.addEventListener("DOMContentLoaded", async () => {
  const statusText = document.getElementById("status-text")!;
  const statusDot = document.getElementById("status-dot")!;

  try {
    const [tab] = await browser.tabs.query({
      active: true,
      currentWindow: true,
    });

    if (!tab?.id) {
      statusText.textContent = "No active tab";
      statusDot.style.background = "#ff9800";
      return;
    }

    const response = await browser.tabs.sendMessage(tab.id, { type: "PING" });

    if ((response as { status: string })?.status === "ok") {
      statusText.textContent = "Connected";
      statusDot.style.background = "#4caf50";
    }
  } catch {
    statusText.textContent = "Page not supported";
    statusDot.style.background = "#f44336";
  }
});
