"use client";
import { useState } from "react";
import { StudentProfile } from "@/lib/types";
import { DiscoveredOpportunity } from "@/app/api/discover/route";

const TYPE_ICONS: Record<string, string> = {
  scholarship: "🎓", internship: "💼", competition: "🏆",
  fellowship: "🔬", admission: "🏛️", other: "📌",
};

interface Props {
  profile: StudentProfile;
}

export default function DiscoverOpportunities({ profile }: Props) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [opportunities, setOpportunities] = useState<DiscoveredOpportunity[]>([]);
  const [queries, setQueries] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);

  async function discover() {
    setState("loading");
    setError("");
    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setOpportunities(data.opportunities);
      setQueries(data.queriesUsed);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Discovery failed");
      setState("error");
    }
  }

  function scoreColor(score: number) {
    if (score >= 75) return "#16a34a";
    if (score >= 50) return "#ca8a04";
    return "#dc2626";
  }

  return (
    <div className="discover-section">
      <div className="discover-header">
        <div className="discover-header-left">
          <span className="discover-icon">🌐</span>
          <div>
            <div className="discover-title">Real-Time Opportunity Discovery</div>
            <div className="discover-sub">
              Searches the web for opportunities matching your profile right now
            </div>
          </div>
        </div>
        {state !== "loading" && (
          <button className="btn-discover" onClick={discover}>
            {state === "done" ? "🔄 Search Again" : "🔍 Discover Now"}
          </button>
        )}
      </div>

      {state === "loading" && (
        <div className="discover-loading">
          <div className="discover-spinner" />
          <div>
            <div className="discover-loading-title">Searching the web for you…</div>
            <div className="discover-loading-sub">
              Running multiple targeted searches based on your profile
            </div>
          </div>
        </div>
      )}

      {state === "error" && (
        <div className="discover-error">⚠️ {error}</div>
      )}

      {state === "done" && (
        <>
          <div className="discover-meta">
            <span>Found <strong>{opportunities.length}</strong> opportunities</span>
            <div className="queries-used">
              {queries.map((q) => (
                <span key={q} className="query-chip">🔍 {q}</span>
              ))}
            </div>
          </div>

          {opportunities.length === 0 ? (
            <div className="discover-empty">
              No opportunities found for this profile. Try adjusting your skills or preferred types.
            </div>
          ) : (
            <div className="discovered-list">
              {opportunities.map((opp, i) => (
                <div
                  key={i}
                  className={`discovered-card ${expanded === i ? "open" : ""}`}
                >
                  <div className="discovered-card-header" onClick={() => setExpanded(expanded === i ? null : i)}>
                    <span className="disc-icon">{TYPE_ICONS[opp.type] || "📌"}</span>
                    <div className="disc-info">
                      <div className="disc-title">{opp.title}</div>
                      <div className="disc-meta">
                        <span>{opp.organization}</span>
                        {opp.deadline && <span>📅 {opp.deadline}</span>}
                        {opp.funding && <span>💰 {opp.funding}</span>}
                      </div>
                    </div>
                    <div
                      className="disc-score"
                      style={{ color: scoreColor(opp.relevanceScore) }}
                    >
                      {opp.relevanceScore}<small>%</small>
                    </div>
                    <span className="expand-arrow">{expanded === i ? "▲" : "▼"}</span>
                  </div>

                  {expanded === i && (
                    <div className="discovered-card-body">
                      <p className="disc-summary">{opp.summary}</p>

                      {opp.relevanceReasons.length > 0 && (
                        <div className="disc-reasons">
                          <h4>Why it matches you</h4>
                          <ul>
                            {opp.relevanceReasons.map((r, j) => <li key={j}>✓ {r}</li>)}
                          </ul>
                        </div>
                      )}

                      {opp.eligibility.length > 0 && (
                        <div className="disc-eligibility">
                          <h4>Eligibility</h4>
                          <ul>
                            {opp.eligibility.map((e, j) => <li key={j}>{e}</li>)}
                          </ul>
                        </div>
                      )}

                      <a
                        href={opp.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary disc-apply-btn"
                      >
                        View Opportunity →
                      </a>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {state === "idle" && (
        <div className="discover-idle">
          <p>Click <strong>Discover Now</strong> to search for live opportunities tailored to your profile — degree, skills, location, and preferences.</p>
        </div>
      )}
    </div>
  );
}
