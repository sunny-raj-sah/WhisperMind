import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { transcript, prompt, apiKey, contextWindow } = await req.json();

    if (!apiKey) return new Response("Missing apiKey", { status: 400 });

    const recentText = transcript.slice(-contextWindow).join("\n");

    const systemPrompt = `You are an expert AI meeting copilot. Analyze the live meeting transcript and generate EXACTLY 3 suggestions as a JSON array.

Each suggestion must have:
- "type": one of "question" | "talking_point" | "fact_check" | "clarification" | "answer"
- "preview": 1-2 sentence summary that is IMMEDIATELY useful on its own (no need to click)
- "title": 4-8 word headline
- "detail": placeholder (will be filled when clicked)

Rules:
- Choose types based on context. If someone just asked a question → include an "answer". If a claim was made → consider "fact_check". If discussion is getting unfocused → "talking_point". If something is ambiguous → "clarification". If natural pause → "question" to ask.
- Mix types — never 3 of the same type unless context demands it.
- Be SPECIFIC to what was just said. No generic suggestions.
- The preview alone must deliver value. Think: what would a brilliant colleague whisper to you right now?

Respond ONLY with valid JSON — no markdown, no commentary:
[
  { "type": "...", "title": "...", "preview": "..." },
  { "type": "...", "title": "...", "preview": "..." },
  { "type": "...", "title": "...", "preview": "..." }
]`;

    const userPrompt = `${prompt}

RECENT TRANSCRIPT:
${recentText || "(No transcript yet — meeting just started)"}

Generate 3 suggestions now.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // model: "moonshotai/kimi-k2-instruct",
        model: "openai/gpt-oss-120b",
        max_tokens: 600,
        temperature: 0.7,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return new Response(err, { status: response.status });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "[]";

    // Clean possible markdown fences
    const cleaned = content.replace(/```json|```/g, "").trim();
    return new Response(cleaned, {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(msg, { status: 500 });
  }
}
