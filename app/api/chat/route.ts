import { NextRequest, NextResponse } from "next/server";
import { ScoredOpportunity, StudentProfile } from "@/lib/types";

const API_KEY = process.env.GROQ_API_KEY || "";
const ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

function buildSystemPrompt(
  opportunities: ScoredOpportunity[],
  profile: StudentProfile
): string {
  const oppSummaries = opportunities
    .map(
      (o) =>
        `[#${o.rank} - Score ${o.scores.total}/100] ${o.title || o.subject} (${o.type})
  Organization: ${o.organization}
  Deadline: ${o.deadline || "Not specified"}
  Eligibility: ${o.eligibility.join("; ") || "Not specified"}
  Required docs: ${o.requiredDocuments.join(", ") || "Not specified"}
  Funding: ${o.stipendOrFunding || "None mentioned"}
  Summary: ${o.summary}`
    )
    .join("\n\n");

  return `You are a personal opportunity advisor for a university student. You have full context of the student's profile and their ranked opportunity emails.

STUDENT PROFILE:
- Name: ${profile.name}
- Degree: ${profile.degree} in ${profile.program}, Semester ${profile.semester}
- CGPA: ${profile.cgpa}
- Skills: ${profile.skills.join(", ") || "Not specified"}
- Interests: ${profile.interests.join(", ") || "Not specified"}
- Preferred opportunity types: ${profile.preferredTypes.join(", ") || "Any"}
- Financial need: ${profile.financialNeed}
- Location preference: ${profile.locationPreference}
- Past experience: ${profile.pastExperience || "Not provided"}

RANKED OPPORTUNITIES (${opportunities.length} total):
${oppSummaries}

Your role:
- Give specific, actionable advice based on the student's actual profile and their actual opportunities above
- Help them understand how to apply, what to improve, which to prioritize
- Be concise and direct — bullet points where helpful
- Always ground your advice in the specific opportunities listed above
- If asked about something outside these opportunities, still use the student profile to give relevant general advice`;
}

export async function POST(req: NextRequest) {
  try {
    const { messages, opportunities, profile }: {
      messages: ChatMessage[];
      opportunities: ScoredOpportunity[];
      profile: StudentProfile;
    } = await req.json();

    const systemPrompt = buildSystemPrompt(opportunities, profile);

    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 1024,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Groq ${res.status}: ${err}`);
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content ?? "Sorry, I could not generate a response.";
    return NextResponse.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
