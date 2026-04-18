import { StudentProfile, OpportunityType } from "./types";

const TAVILY_ENDPOINT = "https://api.tavily.com/search";

export interface TavilyResult {
  title: string;
  url: string;
  content: string;
  score: number;
}

export async function searchTavily(query: string): Promise<TavilyResult[]> {
  const key = process.env.TAVILY_API_KEY || "";
  if (!key || key === "YOUR_TAVILY_KEY_HERE") return [];

  const res = await fetch(TAVILY_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: key,
      query,
      search_depth: "advanced",
      max_results: 5,
      include_answer: false,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Tavily ${res.status}: ${err}`);
  }

  const data = await res.json();
  return (data.results ?? []) as TavilyResult[];
}

export function buildSearchQueries(profile: StudentProfile): string[] {
  const queries: string[] = [];
  const degree = `${profile.degree} ${profile.program}`.trim();
  const year = new Date().getFullYear();

  // Location context — default to Pakistan unless explicitly international
  const isInternational = profile.locationPreference === "international";
  const locationContext = isInternational ? "international" : "Pakistan";

  const typeLabels: Record<OpportunityType, string> = {
    scholarship: "scholarships",
    internship: "internships",
    competition: "competitions",
    fellowship: "fellowships",
    admission: "graduate admissions",
    other: "opportunities",
  };

  const types = profile.preferredTypes.length > 0
    ? profile.preferredTypes
    : (["scholarship", "internship", "competition"] as OpportunityType[]);

  // Type + location queries
  for (const type of types.slice(0, 2)) {
    const label = typeLabels[type];
    queries.push(`${label} for ${degree} students ${locationContext} ${year}`);
  }

  // HEC / Pakistani funding bodies — always useful for Pakistani students
  if (!isInternational) {
    queries.push(`HEC scholarships ${profile.degree} ${profile.program} Pakistan ${year}`);
    if (profile.cgpa >= 3.0) {
      queries.push(`merit scholarships Pakistani university students ${year}`);
    }
  }

  // Skills-based query with location
  if (profile.skills.length > 0) {
    const topSkills = profile.skills.slice(0, 2).join(" ");
    queries.push(`${topSkills} internship opportunities ${locationContext} ${year}`);
  }

  return queries;
}
