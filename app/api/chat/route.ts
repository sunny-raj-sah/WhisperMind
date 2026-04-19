import { NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { messages, transcript, chatPrompt, apiKey, contextWindow } = await req.json();

    if (!apiKey) return new Response("Missing apiKey", { status: 400 });

    const transcriptContext = transcript.slice(-contextWindow).join("\n");

    const systemPrompt = `${chatPrompt}

You are an expert AI meeting copilot. You have access to the live meeting transcript below. Answer questions with depth, clarity, and practical value.

When answering:
- Be specific and reference what was actually said in the transcript
- For "answer" type: give a direct, complete answer to the question asked in the meeting
- For "fact_check": verify the claim and provide accurate context
- For "talking_point": expand with 3-5 key points the speaker could make
- For "question": explain why this is a good question to ask and what it might uncover
- For "clarification": explain the ambiguity and offer a clear definition or distinction
- Always be concise but substantive. Use bullet points where helpful.

LIVE TRANSCRIPT:
${transcriptContext || "(Meeting just started — no transcript yet)"}`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // model: "moonshotai/kimi-k2-instruct",
        model: "openai/gpt-oss-120b",
        max_tokens: 1000,
        temperature: 0.5,
        stream: true,
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return new Response(err, { status: response.status });
    }

    // Pipe Groq SSE stream directly to client
    return new Response(response.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return new Response(msg, { status: 500 });
  }
}
