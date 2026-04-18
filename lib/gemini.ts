import { RawEmail, ExtractedOpportunity } from "./types";

const API_KEY = process.env.GROQ_API_KEY || "";
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.1-8b-instant";

async function callGroq(prompt: string): Promise<string> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "You are a JSON-only API. You must respond with ONLY a valid JSON array. No markdown, no code blocks, no explanation, no trailing text. Raw JSON only.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

export async function classifyAndExtract(
  emails: RawEmail[]
): Promise<ExtractedOpportunity[]> {
  const prompt = `You are an expert at analyzing university student emails to identify real opportunities.

Given the following ${emails.length} emails, for EACH email:
1. Determine if it is a real opportunity (scholarship, internship, competition, fellowship, admission, or similar)
2. If it IS an opportunity, extract all relevant structured fields
3. If it is NOT an opportunity (spam, newsletter, administrative, social), mark isOpportunity as false

EMAILS:
${emails
  .map(
    (e, i) => `--- Email ${i + 1} (id: ${e.id}) ---
Subject: ${e.subject}
Sender: ${e.sender || "unknown"}
Body: ${e.body}
`
  )
  .join("\n")}

Return ONLY a valid JSON array with exactly ${emails.length} objects, no markdown, no explanation. Each object:
{
  "emailId": "the id from above",
  "subject": "string",
  "isOpportunity": boolean,
  "type": "scholarship"|"internship"|"competition"|"fellowship"|"admission"|"other",
  "title": "opportunity name or empty string",
  "organization": "offering org or empty string",
  "deadline": "human readable deadline or null",
  "deadlineDateISO": "YYYY-MM-DD or null",
  "eligibility": ["condition1", "condition2"],
  "requiredDocuments": ["doc1", "doc2"],
  "applicationLink": "url or null",
  "contactInfo": "contact or null",
  "location": "remote/city/country or null",
  "stipendOrFunding": "funding info or null",
  "summary": "2-3 sentence summary or empty string"
}`;

  const text = await callGroq(prompt);

  // Strip markdown code fences if present
  const stripped = text.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();

  // Find the first [ and its matching closing ]
  const start = stripped.indexOf("[");
  if (start === -1) throw new Error(`No JSON array in response: ${text.slice(0, 300)}`);

  let depth = 0;
  let end = -1;
  for (let i = start; i < stripped.length; i++) {
    if (stripped[i] === "[") depth++;
    else if (stripped[i] === "]") {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }

  if (end === -1) throw new Error("Unterminated JSON array in response");

  return JSON.parse(stripped.slice(start, end + 1)) as ExtractedOpportunity[];
}
