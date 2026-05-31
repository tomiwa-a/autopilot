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
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function chatCompletion(
  apiKey: string,
  messages: ChatMessage[],
  options: {
    model?: string;
    temperature?: number;
    max_tokens?: number;
  } = {},
): Promise<{ content: string; usage: ChatCompletionResponse["usage"] }> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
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

      if (response.status === 429) {
        const retryAfter = response.headers.get("Retry-After");
        const waitMs = retryAfter
          ? parseInt(retryAfter, 10) * 1000
          : BASE_DELAY_MS * Math.pow(2, attempt);

        if (attempt < MAX_RETRIES) {
          console.warn(`[AutoPilot] Rate limited, retrying in ${waitMs}ms (attempt ${attempt + 1}/${MAX_RETRIES})`);
          await delay(waitMs);
          continue;
        }
      }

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
        } else if (response.status >= 500) {
          if (attempt < MAX_RETRIES) {
            const waitMs = BASE_DELAY_MS * Math.pow(2, attempt);
            console.warn(`[AutoPilot] Server error, retrying in ${waitMs}ms`);
            await delay(waitMs);
            continue;
          }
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
        lastError = new Error("Request timed out. Please try again.");
        if (attempt < MAX_RETRIES) {
          console.warn(`[AutoPilot] Timeout, retrying (attempt ${attempt + 1}/${MAX_RETRIES})`);
          continue;
        }
      } else if (err instanceof Error) {
        lastError = err;
        if (attempt < MAX_RETRIES) {
          const waitMs = BASE_DELAY_MS * Math.pow(2, attempt);
          console.warn(`[AutoPilot] Request failed, retrying in ${waitMs}ms:`, err.message);
          await delay(waitMs);
          continue;
        }
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError || new Error("Request failed after retries");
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
