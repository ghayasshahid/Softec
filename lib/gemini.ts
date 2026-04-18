import { RawEmail, ExtractedOpportunity, StudentProfile } from "./types";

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

function parseJson(text: string): ExtractedOpportunity[] {
  const stripped = text.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
  const start = stripped.indexOf("[");
  if (start === -1) throw new Error(`No JSON array in response: ${text.slice(0, 300)}`);

  let depth = 0, end = -1;
  for (let i = start; i < stripped.length; i++) {
    if (stripped[i] === "[") depth++;
    else if (stripped[i] === "]") { depth--; if (depth === 0) { end = i; break; } }
  }

  if (end === -1) throw new Error("Unterminated JSON array in response");
  return JSON.parse(stripped.slice(start, end + 1)) as ExtractedOpportunity[];
}

export async function classifyAndExtract(
  emails: RawEmail[],
  profile: StudentProfile
): Promise<ExtractedOpportunity[]> {
  const today = new Date().toISOString().split("T")[0];

  const prompt = `You are an expert at analyzing university student emails. Today's date is ${today}.

STUDENT PROFILE (use this to score fit):
- Degree: ${profile.degree} in ${profile.program}, Semester ${profile.semester}
- CGPA: ${profile.cgpa}
- Skills: ${profile.skills.join(", ") || "none listed"}
- Interests: ${profile.interests.join(", ") || "none listed"}
- Preferred opportunity types: ${profile.preferredTypes.join(", ") || "any"}
- Past experience: ${profile.pastExperience || "none"}

For EACH of the ${emails.length} emails below:
1. Determine if it contains a real opportunity
2. Extract all structured fields
3. For deadlines: be aggressive — extract ANY mention of time limit, closing date, last date, due date, submission deadline, or expiry.
   - Relative: "apply within 48 hours", "closes in 3 days", "by tomorrow" → set deadlineHoursFromNow (e.g. 48, 72, 24). Do NOT leave null if a relative time is mentioned.
   - Absolute: "May 15", "15th May 2025", "31/05/2025" → convert to deadlineDateISO (YYYY-MM-DD). Use today's year (${today.slice(0,4)}) if year is missing.
   - Always set the human-readable "deadline" field if ANY deadline is found.
4. If NO eligibility/requirements are listed, infer what skills/qualifications are typically needed for this type of role/opportunity and put them in inferredRequirements.
5. Score profile fit (llmFitScore 0-40) by semantically matching the student's skills and profile to the opportunity. IMPORTANT: use semantic matching — React matches frontend/web development jobs, Python matches data science/ML roles, etc. Do not require exact keyword matches.
6. List specific fit reasons in llmFitReasons.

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

Return ONLY a valid JSON array with exactly ${emails.length} objects:
{
  "emailId": "id from above",
  "subject": "string",
  "isOpportunity": boolean,
  "type": "scholarship"|"internship"|"competition"|"fellowship"|"admission"|"other",
  "title": "opportunity name or empty string",
  "organization": "org name or empty string",
  "deadline": "human readable deadline string or null",
  "deadlineDateISO": "YYYY-MM-DD for absolute dates, or null",
  "deadlineHoursFromNow": number (e.g. 48 for '48 hours', 24 for 'tomorrow', null if not relative),
  "eligibility": ["listed condition 1", "listed condition 2"],
  "inferredRequirements": ["inferred skill 1", "inferred skill 2"] (only if eligibility is empty),
  "requiredDocuments": ["doc1", "doc2"],
  "applicationLink": "url or null",
  "contactInfo": "contact or null",
  "location": "city/country/remote or null",
  "stipendOrFunding": "funding info or null",
  "summary": "2-3 sentence summary or empty string",
  "llmFitScore": 0-40 integer,
  "llmFitReasons": ["specific reason 1", "specific reason 2"]
}`;

  const text = await callGroq(prompt);
  return parseJson(text);
}
