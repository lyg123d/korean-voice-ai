import { Buffer } from "node:buffer";
import { APP_JS, INDEX_HTML, STYLES_CSS } from "./ui";

export interface Env {
  AI: Ai;
}

const STT_MODEL = "@cf/openai/whisper-large-v3-turbo";
const LLM_MODEL = "@cf/google/gemma-4-26b-a4b-it";
const MAX_HISTORY_MESSAGES = 20;

const SYSTEM_PROMPT =
  "당신은 한국어로 실시간 음성 대화를 나누는 친절하고 똑똑한 AI 비서입니다. " +
  "사용자가 말하듯 자연스럽고 간결하게 답변하세요. " +
  "별도 요청이 없는 한 보통 1~4문장 이내로 핵심만 말하세요. " +
  "답변은 음성 합성(TTS)으로 그대로 읽히므로 마크다운 기호(별표, 샵, 백틱, 목록 기호, 코드 블록 등)나 이모지를 절대 사용하지 말고, " +
  "순수한 자연어 문장으로만 작성하세요.";

type ChatRole = "system" | "user" | "assistant";

interface ChatMessage {
  role: ChatRole;
  content: string;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function sanitizeMessages(raw: unknown): ChatMessage[] {
  if (!Array.isArray(raw)) return [];
  const valid: ChatMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role === "user" || role === "assistant") && typeof content === "string") {
      const trimmed = content.trim();
      if (trimmed) valid.push({ role, content: trimmed });
    }
  }
  return valid.slice(-MAX_HISTORY_MESSAGES);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (request.method === "GET" && pathname === "/") {
      return new Response(INDEX_HTML, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }
    if (request.method === "GET" && pathname === "/styles.css") {
      return new Response(STYLES_CSS, {
        headers: { "Content-Type": "text/css; charset=utf-8" },
      });
    }
    if (request.method === "GET" && pathname === "/app.js") {
      return new Response(APP_JS, {
        headers: { "Content-Type": "application/javascript; charset=utf-8" },
      });
    }

    if (request.method === "GET" && pathname === "/api/health") {
      return jsonResponse({
        status: "ok",
        platform: "cloudflare-workers-ai",
        stt: STT_MODEL,
        llm: LLM_MODEL,
      });
    }

    if (request.method === "POST" && pathname === "/api/stt") {
      try {
        const audioBuf = await request.arrayBuffer();
        if (audioBuf.byteLength < 500) {
          return jsonResponse({ text: "" });
        }
        const base64Audio = Buffer.from(audioBuf).toString("base64");
        const result = (await env.AI.run(STT_MODEL as keyof AiModels, {
          audio: base64Audio,
          language: "ko",
          task: "transcribe",
        } as never)) as { text?: string };

        const text = typeof result?.text === "string" ? result.text.trim() : "";
        console.log(JSON.stringify({ event: "stt_ok", bytes: audioBuf.byteLength, chars: text.length }));
        return jsonResponse({ text });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(JSON.stringify({ event: "stt_error", error: message }));
        return jsonResponse({ error: message }, 500);
      }
    }

    if (request.method === "POST" && pathname === "/api/chat") {
      try {
        const body = (await request.json()) as { messages?: unknown };
        const userMessages = sanitizeMessages(body?.messages);
        if (userMessages.length === 0) {
          return jsonResponse({ error: "messages array is required" }, 400);
        }

        const messages: ChatMessage[] = [
          { role: "system", content: SYSTEM_PROMPT },
          ...userMessages,
        ];

        const stream = await env.AI.run(LLM_MODEL as keyof AiModels, {
          messages,
          stream: true,
          max_tokens: 512,
          chat_template_kwargs: { enable_thinking: false },
        } as never);

        console.log(JSON.stringify({ event: "chat_stream_start", turns: userMessages.length }));
        return new Response(stream as unknown as ReadableStream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
          },
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(JSON.stringify({ event: "chat_error", error: message }));
        return jsonResponse({ error: message }, 500);
      }
    }

    return new Response("Not Found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
