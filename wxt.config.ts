import { defineConfig } from "wxt";

export default defineConfig({
  manifest: {
    name: "AutoPilot",
    version: "0.1.0",
    description: "AI job application assistant",
    permissions: ["storage", "activeTab"],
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
