import { testApiKey, chatCompletion } from "../lib/deepseek";
import { buildSystemPrompt, buildFormFillPrompt, buildCoverLetterPrompt, buildChatDraftPrompt } from "../lib/prompts";
import { getApiKey, getActiveProfile, getDocuments } from "../lib/storage";

export default defineBackground(() => {
  console.log("[AutoPilot] Background service worker started");

  browser.runtime.onInstalled.addListener((details) => {
    console.log("[AutoPilot] Extension installed:", details.reason);

    if (details.reason === "install") {
      browser.contextMenus.create({
        id: "autopilot-fill",
        title: "Fill with AutoPilot",
        contexts: ["all"],
      });

      browser.contextMenus.create({
        id: "autopilot-generate",
        title: "Generate text with AutoPilot",
        contexts: ["editable"],
      });
    }
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    if (!tab?.id) return;

    if (info.menuItemId === "autopilot-fill") {
      browser.tabs.sendMessage(tab.id, { type: "DETECT_FORM" }).catch(() => {});
    }

    if (info.menuItemId === "autopilot-generate" && info.selectionText) {
      browser.tabs.sendMessage(tab.id, {
        type: "GENERATE_SELECTION",
        text: info.selectionText,
      }).catch(() => {});
    }
  });

  browser.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const msg = message as { type: string; [key: string]: unknown };

    switch (msg.type) {
      case "PING":
        sendResponse({ status: "ok" });
        return false;

      case "TEST_API_KEY":
        handleTestApiKey(msg.apiKey as string).then(sendResponse);
        return true;

      case "GENERATE_FORM_FILL":
        handleFormFill(
          msg.apiKey as string,
          msg.jobDescription as string,
          msg.fieldLabel as string,
          msg.fieldType as string,
        ).then(sendResponse).catch((err) => sendResponse({ error: err.message }));
        return true;

      case "GENERATE_COVER_LETTER":
        handleCoverLetter(
          msg.apiKey as string,
          msg.jobDescription as string,
        ).then(sendResponse).catch((err) => sendResponse({ error: err.message }));
        return true;

      case "GENERATE_CHAT_DRAFT":
        handleChatDraft(
          msg.apiKey as string,
          msg.conversationHistory as string,
          msg.intent as string,
        ).then(sendResponse).catch((err) => sendResponse({ error: err.message }));
        return true;

      default:
        return false;
    }
  });
});

async function handleTestApiKey(apiKey: string) {
  return testApiKey(apiKey);
}

async function buildContext() {
  const profile = await getActiveProfile();
  const documents = await getDocuments();
  return { profile, documents };
}

async function handleFormFill(
  apiKey: string,
  jobDescription: string,
  fieldLabel: string,
  fieldType: string,
) {
  const { profile, documents } = await buildContext();
  if (!profile) throw new Error("No active profile. Create one in Settings.");

  const systemPrompt = buildSystemPrompt(profile, documents);
  const messages = buildFormFillPrompt(systemPrompt, jobDescription, fieldLabel, fieldType);
  return chatCompletion(apiKey, messages, { max_tokens: 512 });
}

async function handleCoverLetter(apiKey: string, jobDescription: string) {
  const { profile, documents } = await buildContext();
  if (!profile) throw new Error("No active profile. Create one in Settings.");

  const systemPrompt = buildSystemPrompt(profile, documents);
  const messages = buildCoverLetterPrompt(systemPrompt, jobDescription);
  return chatCompletion(apiKey, messages, { max_tokens: 1024 });
}

async function handleChatDraft(
  apiKey: string,
  conversationHistory: string,
  intent: string,
) {
  const { profile, documents } = await buildContext();
  if (!profile) throw new Error("No active profile. Create one in Settings.");

  const systemPrompt = buildSystemPrompt(profile, documents);
  const messages = buildChatDraftPrompt(systemPrompt, conversationHistory, intent);
  return chatCompletion(apiKey, messages, { max_tokens: 512 });
}
