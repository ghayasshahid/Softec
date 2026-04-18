import { ExtractedOpportunity, ScoredOpportunity, StudentProfile } from "./types";

function calcUrgency(
  deadlineISO: string | null,
  deadlineHoursFromNow: number | null,
  deadlineText: string | null
): { score: number; label: ScoredOpportunity["urgencyLabel"] } {

  // 1. Relative deadline (e.g. "48 hours", "apply by tomorrow")
  if (deadlineHoursFromNow !== null && deadlineHoursFromNow > 0) {
    if (deadlineHoursFromNow <= 24)  return { score: 40, label: "critical" };
    if (deadlineHoursFromNow <= 48)  return { score: 40, label: "critical" };
    if (deadlineHoursFromNow <= 72)  return { score: 36, label: "critical" };
    if (deadlineHoursFromNow <= 168) return { score: 30, label: "high" };
    return { score: 22, label: "medium" };
  }

  // 2. Fallback: parse urgency keywords from deadline text
  if (deadlineText) {
    const t = deadlineText.toLowerCase();
    if (t.includes("today") || t.includes("tonight") || t.includes("24 hour"))
      return { score: 40, label: "critical" };
    if (t.includes("tomorrow") || t.includes("48 hour"))
      return { score: 40, label: "critical" };
    if (t.includes("this week") || t.includes("3 day") || t.includes("72 hour"))
      return { score: 34, label: "critical" };
    if (t.includes("next week") || t.includes("7 day"))
      return { score: 28, label: "high" };
    if (t.includes("this month") || t.includes("30 day"))
      return { score: 20, label: "medium" };
    if (t.includes("urgent") || t.includes("immediate") || t.includes("asap"))
      return { score: 38, label: "critical" };
  }

  // 3. Absolute ISO date
  if (!deadlineISO) {
    // deadline text exists but couldn't be parsed — still a real deadline
    if (deadlineText) return { score: 15, label: "low" };
    return { score: 10, label: "no-deadline" };
  }

  const now = new Date();
  const deadline = new Date(deadlineISO);
  const daysLeft = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysLeft < 0)   return { score: 0,  label: "low" };
  if (daysLeft <= 1)  return { score: 40, label: "critical" };
  if (daysLeft <= 2)  return { score: 40, label: "critical" };
  if (daysLeft <= 3)  return { score: 36, label: "critical" };
  if (daysLeft <= 7)  return { score: 30, label: "high" };
  if (daysLeft <= 14) return { score: 24, label: "high" };
  if (daysLeft <= 30) return { score: 18, label: "medium" };
  if (daysLeft <= 60) return { score: 12, label: "medium" };
  return { score: 6, label: "low" };
}

function calcCompleteness(opp: ExtractedOpportunity): number {
  let score = 0;
  if (opp.deadline) score += 5;
  const hasEligibility = opp.eligibility.length > 0 || opp.inferredRequirements.length > 0;
  if (hasEligibility) score += 4;
  if (opp.requiredDocuments.length > 0) score += 4;
  if (opp.applicationLink) score += 5;
  if (opp.stipendOrFunding) score += 2;
  return Math.min(20, score);
}

function buildChecklist(opp: ExtractedOpportunity, profile: StudentProfile): string[] {
  const list: string[] = [];
  if (opp.deadline) list.push(`Mark deadline: ${opp.deadline}`);
  if (opp.applicationLink) list.push(`Open application page: ${opp.applicationLink}`);
  if (opp.requiredDocuments.length > 0)
    list.push(`Prepare: ${opp.requiredDocuments.slice(0, 4).join(", ")}`);

  const reqs = opp.eligibility.length > 0 ? opp.eligibility : opp.inferredRequirements;
  if (reqs.length > 0) list.push(`Verify eligibility: ${reqs[0]}`);

  if (opp.contactInfo) list.push(`Contact: ${opp.contactInfo}`);
  if (profile.skills.length > 0)
    list.push(`Highlight in CV: ${profile.skills.slice(0, 3).join(", ")}`);
  list.push(`Write tailored statement for ${opp.organization || "the organization"}`);
  return list;
}

export function scoreAndRank(
  opportunities: ExtractedOpportunity[],
  profile: StudentProfile
): ScoredOpportunity[] {
  const scored: ScoredOpportunity[] = opportunities
    .filter((o) => o.isOpportunity)
    .map((opp) => {
      const { score: urgencyScore, label: urgencyLabel } = calcUrgency(
        opp.deadlineDateISO,
        opp.deadlineHoursFromNow ?? null,
        opp.deadline
      );

      // Use LLM fit score if present, else fall back to 0
      const fitScore = Math.min(40, Math.max(0, opp.llmFitScore ?? 0));
      const fitReasons = opp.llmFitReasons?.length
        ? opp.llmFitReasons
        : ["Profile evaluated against opportunity requirements"];

      const completenessScore = calcCompleteness(opp);
      const total = urgencyScore + fitScore + completenessScore;

      return {
        ...opp,
        scores: { urgency: urgencyScore, profileFit: fitScore, completeness: completenessScore, total },
        rank: 0,
        fitReasons,
        actionChecklist: buildChecklist(opp, profile),
        urgencyLabel,
      };
    });

  scored.sort((a, b) => b.scores.total - a.scores.total);
  scored.forEach((o, i) => (o.rank = i + 1));
  return scored;
}
