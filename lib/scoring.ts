import {
  ExtractedOpportunity,
  ScoredOpportunity,
  StudentProfile,
} from "./types";

function calcUrgency(deadlineISO: string | null): {
  score: number;
  label: ScoredOpportunity["urgencyLabel"];
} {
  if (!deadlineISO) return { score: 10, label: "no-deadline" };

  const now = new Date();
  const deadline = new Date(deadlineISO);
  const daysLeft = Math.ceil(
    (deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (daysLeft < 0) return { score: 0, label: "low" };
  if (daysLeft <= 3) return { score: 40, label: "critical" };
  if (daysLeft <= 7) return { score: 35, label: "high" };
  if (daysLeft <= 14) return { score: 28, label: "high" };
  if (daysLeft <= 30) return { score: 20, label: "medium" };
  if (daysLeft <= 60) return { score: 13, label: "medium" };
  return { score: 6, label: "low" };
}

function calcProfileFit(
  opp: ExtractedOpportunity,
  profile: StudentProfile
): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  // Type preference match (0-15)
  if (profile.preferredTypes.includes(opp.type)) {
    score += 15;
    reasons.push(`Matches your preferred type: ${opp.type}`);
  }

  // Skills match (0-10)
  const profileSkillsLower = profile.skills.map((s) => s.toLowerCase());
  const eligibilityText = opp.eligibility.join(" ").toLowerCase();
  const summaryText = opp.summary.toLowerCase();
  const matchedSkills = profileSkillsLower.filter(
    (s) => eligibilityText.includes(s) || summaryText.includes(s)
  );
  if (matchedSkills.length > 0) {
    const skillScore = Math.min(10, matchedSkills.length * 4);
    score += skillScore;
    reasons.push(`Your skills match: ${matchedSkills.slice(0, 3).join(", ")}`);
  }

  // Financial need (0-7)
  if (
    profile.financialNeed !== "none" &&
    opp.stipendOrFunding &&
    opp.stipendOrFunding.toLowerCase() !== "null"
  ) {
    const needMap = { low: 3, medium: 5, high: 7 };
    score += needMap[profile.financialNeed];
    reasons.push(`Funded opportunity matches your financial need`);
  }

  // Location preference (0-5)
  if (profile.locationPreference === "any") {
    score += 3;
  } else if (opp.location) {
    const loc = opp.location.toLowerCase();
    if (
      profile.locationPreference === "international" &&
      (loc.includes("international") ||
        loc.includes("abroad") ||
        loc.includes("remote"))
    ) {
      score += 5;
      reasons.push("Matches your international preference");
    } else if (
      profile.locationPreference === "local" &&
      (loc.includes("pakistan") || loc.includes("lahore") || loc.includes("local"))
    ) {
      score += 5;
      reasons.push("Local opportunity matches your preference");
    } else if (profile.locationPreference === "national") {
      score += 3;
    }
  }

  // CGPA eligibility check (0-3)
  const cgpaMatch = eligibilityText.match(/cgpa\s*[>≥>=]+\s*(\d+\.?\d*)/);
  if (cgpaMatch) {
    const required = parseFloat(cgpaMatch[1]);
    if (profile.cgpa >= required) {
      score += 3;
      reasons.push(`Your CGPA ${profile.cgpa} meets the requirement (${required})`);
    }
  } else {
    score += 2;
  }

  return { score: Math.min(40, score), reasons };
}

function calcCompleteness(opp: ExtractedOpportunity): number {
  let score = 0;
  if (opp.deadline) score += 5;
  if (opp.eligibility.length > 0) score += 5;
  if (opp.requiredDocuments.length > 0) score += 4;
  if (opp.applicationLink) score += 4;
  if (opp.stipendOrFunding) score += 2;
  return Math.min(20, score);
}

function buildChecklist(
  opp: ExtractedOpportunity,
  profile: StudentProfile
): string[] {
  const list: string[] = [];

  if (opp.deadline) list.push(`Note deadline: ${opp.deadline}`);
  if (opp.applicationLink) list.push(`Visit application page: ${opp.applicationLink}`);
  if (opp.requiredDocuments.length > 0) {
    list.push(`Prepare documents: ${opp.requiredDocuments.slice(0, 4).join(", ")}`);
  }
  if (opp.eligibility.length > 0) {
    list.push(`Verify eligibility: ${opp.eligibility[0]}`);
  }
  if (opp.contactInfo) list.push(`Contact: ${opp.contactInfo}`);
  list.push(`Update your CV/resume highlighting: ${profile.skills.slice(0, 2).join(", ")}`);
  list.push(`Write a tailored statement for ${opp.organization || "the organization"}`);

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
        opp.deadlineDateISO
      );
      const { score: fitScore, reasons: fitReasons } = calcProfileFit(
        opp,
        profile
      );
      const completenessScore = calcCompleteness(opp);
      const total = urgencyScore + fitScore + completenessScore;

      return {
        ...opp,
        scores: {
          urgency: urgencyScore,
          profileFit: fitScore,
          completeness: completenessScore,
          total,
        },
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
