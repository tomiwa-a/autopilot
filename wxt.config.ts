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
