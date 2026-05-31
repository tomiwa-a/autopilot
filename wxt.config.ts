import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "AutoPilot",
    version: "0.1.0",
    description: "AI job application assistant",
    permissions: ["storage", "activeTab", "contextMenus"],
    options_ui: {
      page: "options/index.html",
      open_in_tab: true,
    },
    icons: {
      "16": "icons/icon-16.png",
      "32": "icons/icon-32.png",
      "48": "icons/icon-48.png",
      "128": "icons/icon-128.png",
    },
    action: {
      default_icon: {
        "16": "icons/icon-16.png",
        "32": "icons/icon-32.png",
        "48": "icons/icon-48.png",
      },
    },
  },
  runner: {
    startUrls: ["http://localhost:3000/test-form.html"],
  },
  dev: {
    server: {
      port: 3000,
    },
  },
});
