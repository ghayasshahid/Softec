import { NextRequest, NextResponse } from "next/server";
import { searchTavily, buildSearchQueries, TavilyResult } from "@/lib/tavily";
import { StudentProfile } from "@/lib/types";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_KEY = process.env.GROQ_API_KEY || "";

export interface DiscoveredOpportunity {
  title: string;
  type: string;
  organization: string;
  deadline: string | null;
  eligibility: string[];
  funding: string | null;
  link: string;
  summary: string;
  relevanceScore: number;
  relevanceReasons: string[];
  query: string;
}

async function extractWithGroq(
  results: TavilyResult[],
  profile: StudentProfile,
  query: string
): Promise<DiscoveredOpportunity[]> {
  if (results.length === 0) return [];

  const resultsText = results
    .map((r, i) => `[${i + 1}] ${r.title}\nURL: ${r.url}\n${r.content}`)
    .join("\n\n---\n\n");

  const prompt = `You are extracting opportunity details from web search results for a Pakistani university student.

STUDENT PROFILE:
- Degree: ${profile.degree} ${profile.program}, Semester ${profile.semester}
- CGPA: ${profile.cgpa}
- Skills: ${profile.skills.join(", ") || "not specified"}
- Preferred types: ${profile.preferredTypes.join(", ") || "any"}
- Location preference: ${profile.locationPreference} (student is based in Pakistan)
- Financial need: ${profile.financialNeed}

IMPORTANT: Prioritize opportunities open to Pakistani students. Include Pakistani funding bodies (HEC, PEEF, Punjab Educational Endowment Fund, Ehsaas, etc.), Pakistani companies for internships, and international opportunities explicitly open to Pakistani applicants.

SEARCH QUERY USED: "${query}"

SEARCH RESULTS:
${resultsText}

For each distinct opportunity found in the results above, extract the details and score how relevant it is for this specific student (0-100).

Return ONLY a valid JSON array, no markdown, no explanation:
[{
  "title": "opportunity name",
  "type": "scholarship|internship|competition|fellowship|admission|other",
  "organization": "offering organization",
  "deadline": "deadline string or null",
  "eligibility": ["condition1", "condition2"],
  "funding": "funding/stipend info or null",
  "link": "application URL from results",
  "summary": "2 sentence description",
  "relevanceScore": 0-100,
  "relevanceReasons": ["reason1", "reason2"],
  "query": "${query}"
}]

Only include genuine opportunities. Skip news articles, general info pages, or irrelevant results.`;

  const res = await fetch(GROQ_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: "You are a JSON-only API. Respond with ONLY a valid JSON array. No markdown, no code blocks, no explanation.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 2048,
    }),
  });

  if (!res.ok) return [];

  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";

  const stripped = text.replace(/```(?:json)?\s*/gi, "").replace(/```/g, "").trim();
  const start = stripped.indexOf("[");
  if (start === -1) return [];

  let depth = 0, end = -1;
  for (let i = start; i < stripped.length; i++) {
    if (stripped[i] === "[") depth++;
    else if (stripped[i] === "]") { depth--; if (depth === 0) { end = i; break; } }
  }

  if (end === -1) return [];

  try {
    return JSON.parse(stripped.slice(start, end + 1)) as DiscoveredOpportunity[];
  } catch {
    return [];
  }
}

export async function POST(req: NextRequest) {
  try {
    const { profile }: { profile: StudentProfile } = await req.json();

    if (!process.env.TAVILY_API_KEY || process.env.TAVILY_API_KEY === "YOUR_TAVILY_KEY_HERE") {
      return NextResponse.json({ error: "Tavily API key not configured" }, { status: 400 });
    }

    const queries = buildSearchQueries(profile);

    // Search all queries in parallel
    const searchResults = await Promise.allSettled(
      queries.map((q) => searchTavily(q).then((r) => ({ query: q, results: r })))
    );

    // Extract opportunities from each set of results in parallel
    const extractionJobs = searchResults
      .filter((r): r is PromiseFulfilledResult<{ query: string; results: TavilyResult[] }> => r.status === "fulfilled")
      .map(({ value }) => extractWithGroq(value.results, profile, value.query));

    const extracted = (await Promise.all(extractionJobs)).flat();

    // Deduplicate by title similarity, sort by relevance
    const seen = new Set<string>();
    const unique = extracted.filter((o) => {
      const key = o.title.toLowerCase().slice(0, 40);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    unique.sort((a, b) => b.relevanceScore - a.relevanceScore);

    return NextResponse.json({ opportunities: unique, queriesUsed: queries });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
