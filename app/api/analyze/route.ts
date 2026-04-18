import { NextRequest, NextResponse } from "next/server";
import { classifyAndExtract } from "@/lib/gemini";
import { scoreAndRank } from "@/lib/scoring";
import { RawEmail, StudentProfile, AnalysisResult } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { emails, profile }: { emails: RawEmail[]; profile: StudentProfile } =
      body;

    if (!emails || emails.length === 0) {
      return NextResponse.json({ error: "No emails provided" }, { status: 400 });
    }
    if (!profile) {
      return NextResponse.json(
        { error: "Student profile required" },
        { status: 400 }
      );
    }

    const extracted = await classifyAndExtract(emails, profile);
    const rankedOpportunities = scoreAndRank(extracted, profile);
    const nonOpportunities = extracted
      .filter((e) => !e.isOpportunity)
      .map((e) => ({
        emailId: e.emailId,
        subject: e.subject,
        reason: "Not identified as an opportunity",
      }));

    const result: AnalysisResult = {
      opportunities: rankedOpportunities,
      nonOpportunities,
      processedAt: new Date().toISOString(),
    };

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Analysis error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
