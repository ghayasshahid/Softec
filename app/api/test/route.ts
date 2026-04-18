import { NextResponse } from "next/server";

export async function GET() {
  const key = process.env.GROQ_API_KEY || "";

  if (!key) {
    return NextResponse.json({ ok: false, error: "GROQ_API_KEY not set" }, { status: 500 });
  }

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [{ role: "user", content: "Reply with exactly: GROQ_OK" }],
      max_tokens: 10,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    return NextResponse.json({ ok: false, error: err }, { status: res.status });
  }

  const data = await res.json();
  const reply = data.choices?.[0]?.message?.content ?? "";

  return NextResponse.json({
    ok: true,
    reply,
    model: data.model,
    tokens_used: data.usage?.total_tokens,
  });
}
