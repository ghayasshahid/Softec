"use client";
import { useState } from "react";
import EmailInput from "@/components/EmailInput";
import ProfileForm from "@/components/ProfileForm";
import ResultsDashboard from "@/components/ResultsDashboard";
import { RawEmail, StudentProfile, AnalysisResult } from "@/lib/types";

type Step = "emails" | "profile" | "loading" | "results";

export default function Home() {
  const [step, setStep] = useState<Step>("emails");
  const [emails, setEmails] = useState<RawEmail[]>([]);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function handleEmailsReady(parsedEmails: RawEmail[]) {
    setEmails(parsedEmails);
    setStep("profile");
  }

  async function handleProfileReady(submittedProfile: StudentProfile) {
    setProfile(submittedProfile);
    const profile = submittedProfile;
    setStep("loading");
    setError(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emails, profile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Analysis failed");
      setResult(data);
      setStep("results");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setStep("profile");
    }
  }

  function reset() {
    setStep("emails");
    setEmails([]);
    setProfile(null);
    setResult(null);
    setError(null);
  }

  return (
    <main className="app-container">
      <header className="app-header">
        <div className="logo">
          <span className="logo-icon">📬</span>
          <span className="logo-text">Opportunity Inbox Copilot</span>
        </div>
        <p className="tagline">AI-powered email analysis for student opportunities</p>
      </header>

      <div className="step-indicator">
        {(["emails", "profile", "results"] as const).map((s, i) => (
          <div key={s} className={`step ${step === s || (step === "loading" && s === "profile") ? "active" : ""} ${(step === "results" && i < 2) || (step === "profile" && i < 1) ? "done" : ""}`}>
            <div className="step-num">{i + 1}</div>
            <span>{s === "emails" ? "Upload Emails" : s === "profile" ? "Your Profile" : "Results"}</span>
          </div>
        ))}
      </div>

      {error && (
        <div className="error-banner">
          ⚠️ {error}
        </div>
      )}

      <div className="step-content">
        {step === "emails" && <EmailInput onEmailsReady={handleEmailsReady} />}

        {step === "profile" && (
          <ProfileForm
            onProfileReady={handleProfileReady}
            onBack={() => setStep("emails")}
          />
        )}

        {step === "loading" && (
          <div className="loading-state">
            <div className="spinner" />
            <h3>Analyzing your emails...</h3>
            <p>Classifying opportunities, extracting details, and ranking by relevance.</p>
          </div>
        )}

        {step === "results" && result && profile && (
          <ResultsDashboard result={result} profile={profile} onReset={reset} />
        )}
      </div>
    </main>
  );
}
