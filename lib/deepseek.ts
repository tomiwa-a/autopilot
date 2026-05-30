export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatCompletionResponse {
  id: string;
  choices: {
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

const API_BASE = "https://api.deepseek.com";
const TIMEOUT_MS = 30000;

export async function chatCompletion(
  apiKey: string,
  messages: ChatMessage[],
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
  } = {},
): Promise<{ content: string; usage: ChatCompletionResponse["usage"] }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: options.model || "deepseek-v4-flash",
        messages,
        temperature: options.temperature ?? 0.7,
        max_tokens: options.max_tokens ?? 1024,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      let message = `API error ${response.status}`;

      try {
        const parsed = JSON.parse(errorBody);
        message = parsed.error?.message || message;
      } catch {
        message = errorBody || message;
      }

      if (response.status === 429) {
        message = "Rate limit exceeded. Please wait and try again.";
      } else if (response.status === 401) {
        message = "Invalid API key. Please check your key.";
      }

      throw new Error(message);
    }

    const data: ChatCompletionResponse = await response.json();
    return {
      content: data.choices[0]?.message?.content || "",
      usage: data.usage,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Request timed out. Please try again.");
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function testApiKey(apiKey: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await chatCompletion(apiKey, [{ role: "user", content: "Say hello" }], {
      max_tokens: 10,
    });
    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
