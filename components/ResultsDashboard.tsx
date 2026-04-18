"use client";
import { AnalysisResult, ScoredOpportunity, StudentProfile } from "@/lib/types";
import { useState, useEffect } from "react";
import { isSubscribed } from "@/lib/subscription";
import SubscriptionModal from "./SubscriptionModal";
import AuthModal from "./AuthModal";
import AiChat from "./AiChat";
import DiscoverOpportunities from "./DiscoverOpportunities";
import { getLoggedInUser } from "@/lib/auth";

interface Props {
  result: AnalysisResult;
  profile: StudentProfile;
  onReset: () => void;
}

const URGENCY_COLORS: Record<ScoredOpportunity["urgencyLabel"], string> = {
  critical: "#dc2626",
  high: "#ea580c",
  medium: "#ca8a04",
  low: "#16a34a",
  "no-deadline": "#6b7280",
};

const TYPE_ICONS: Record<string, string> = {
  scholarship: "🎓",
  internship: "💼",
  competition: "🏆",
  fellowship: "🔬",
  admission: "🏛️",
  other: "📌",
};

function ScoreBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  return (
    <div className="score-bar-row">
      <span className="score-label">{label}</span>
      <div className="score-bar-track">
        <div
          className="score-bar-fill"
          style={{ width: `${(value / max) * 100}%`, background: color }}
        />
      </div>
      <span className="score-value">{value}/{max}</span>
    </div>
  );
}

function OpportunityCard({ opp }: { opp: ScoredOpportunity }) {
  const [expanded, setExpanded] = useState(false);
  const urgencyColor = URGENCY_COLORS[opp.urgencyLabel];

  return (
    <div className="opp-card">
      <div className="opp-card-header" onClick={() => setExpanded(!expanded)}>
        <div className="opp-rank">#{opp.rank}</div>
        <div className="opp-info">
          <div className="opp-title-row">
            <span className="opp-icon">{TYPE_ICONS[opp.type] || "📌"}</span>
            <h3 className="opp-title">{opp.title || opp.subject}</h3>
            <span
              className="urgency-badge"
              style={{ background: urgencyColor }}
            >
              {opp.urgencyLabel}
            </span>
          </div>
          <div className="opp-meta">
            <span>{opp.organization}</span>
            {opp.deadline && <span>📅 {opp.deadline}</span>}
            {opp.location && <span>📍 {opp.location}</span>}
          </div>
        </div>
        <div className="opp-total-score">{opp.scores.total}<small>/100</small></div>
        <span className="expand-arrow">{expanded ? "▲" : "▼"}</span>
      </div>

      {expanded && (
        <div className="opp-card-body">
          <p className="opp-summary">{opp.summary}</p>

          <div className="scores-section">
            <h4>Score Breakdown</h4>
            <ScoreBar label="Urgency" value={opp.scores.urgency} max={40} color="#dc2626" />
            <ScoreBar label="Profile Fit" value={opp.scores.profileFit} max={40} color="#2563eb" />
            <ScoreBar label="Completeness" value={opp.scores.completeness} max={20} color="#16a34a" />
          </div>

          {opp.fitReasons.length > 0 && (
            <div className="reasons-section">
              <h4>Why this matches you</h4>
              <ul>
                {opp.fitReasons.map((r, i) => <li key={i}>✓ {r}</li>)}
              </ul>
            </div>
          )}

          {(opp.eligibility.length > 0 || opp.inferredRequirements?.length > 0) && (
            <div className="details-section">
              <h4>
                {opp.eligibility.length > 0 ? "Eligibility" : "Typical Requirements"}
                {opp.eligibility.length === 0 && (
                  <span className="inferred-tag">AI inferred</span>
                )}
              </h4>
              <ul>
                {(opp.eligibility.length > 0 ? opp.eligibility : opp.inferredRequirements).map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {opp.requiredDocuments.length > 0 && (
            <div className="details-section">
              <h4>Required Documents</h4>
              <ul>
                {opp.requiredDocuments.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>
          )}

          {opp.stipendOrFunding && (
            <div className="funding-badge">
              💰 {opp.stipendOrFunding}
            </div>
          )}

          <div className="checklist-section">
            <h4>Action Checklist</h4>
            {opp.actionChecklist.map((item, i) => (
              <label key={i} className="checklist-item">
                <input type="checkbox" />
                <span>{item}</span>
              </label>
            ))}
          </div>

          <div className="opp-links">
            {opp.applicationLink && (
              <a href={opp.applicationLink} target="_blank" rel="noopener noreferrer" className="btn-primary">
                Apply Now →
              </a>
            )}
            {opp.contactInfo && (
              <span className="contact-info">Contact: {opp.contactInfo}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

type SortMode = "priority" | "deadline-asc" | "deadline-desc";

function sortOpportunities(opps: ScoredOpportunity[], mode: SortMode): ScoredOpportunity[] {
  const copy = [...opps];
  if (mode === "priority") {
    return copy.sort((a, b) => a.rank - b.rank);
  }

  const getMs = (opp: ScoredOpportunity): number => {
    // prefer hours-based relative deadline
    if (opp.deadlineHoursFromNow != null && opp.deadlineHoursFromNow > 0) {
      return Date.now() + opp.deadlineHoursFromNow * 3600000;
    }
    if (opp.deadlineDateISO) return new Date(opp.deadlineDateISO).getTime();
    return Infinity; // no deadline goes to end
  };

  if (mode === "deadline-asc") return copy.sort((a, b) => getMs(a) - getMs(b));
  return copy.sort((a, b) => getMs(b) - getMs(a));
}

export default function ResultsDashboard({ result, profile, onReset }: Props) {
  const { opportunities, nonOpportunities } = result;
  const [subscribed, setSubscribed] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);
  const [userName, setUserName] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("priority");

  useEffect(() => {
    // subscription is in-memory only — always false on mount
    const user = getLoggedInUser();
    if (user) setUserName(user.name);
  }, []);

  function handleUnlockClick() {
    const user = getLoggedInUser();
    if (user) {
      setUserName(user.name);
      setShowSubscription(true);
    } else {
      setShowAuth(true);
    }
  }

  function handleAuthenticated(name: string) {
    setUserName(name);
    setShowAuth(false);
    setShowSubscription(true);
  }

  const sorted = sortOpportunities(opportunities, sortMode);

  return (
    <div className="results-dashboard">
      <div className="results-header">
        <div>
          <h2>Your Opportunity Priority List</h2>
          <p className="subtitle">
            Found <strong>{opportunities.length}</strong> opportunities from{" "}
            {opportunities.length + nonOpportunities.length} emails.
          </p>
        </div>
        <button className="btn-secondary" onClick={onReset}>
          Start Over
        </button>
      </div>

      {opportunities.length > 0 && (
        <div className="sort-bar">
          <span className="sort-label">Sort by:</span>
          {(["priority", "deadline-asc", "deadline-desc"] as SortMode[]).map((mode) => (
            <button
              key={mode}
              className={sortMode === mode ? "sort-btn active" : "sort-btn"}
              onClick={() => setSortMode(mode)}
            >
              {mode === "priority" && "⭐ Priority"}
              {mode === "deadline-asc" && "📅 Deadline (Soonest)"}
              {mode === "deadline-desc" && "📅 Deadline (Latest)"}
            </button>
          ))}
        </div>
      )}

      {opportunities.length === 0 ? (
        <div className="empty-state">
          <p>No real opportunities were detected in the provided emails.</p>
        </div>
      ) : (
        <div className="opportunities-list">
          {sorted.map((opp) => (
            <OpportunityCard key={opp.emailId} opp={opp} />
          ))}
        </div>
      )}

      {nonOpportunities.length > 0 && (
        <div className="non-opps-section">
          <h3>Filtered Out ({nonOpportunities.length})</h3>
          <div className="non-opps-list">
            {nonOpportunities.map((n) => (
              <div key={n.emailId} className="non-opp-item">
                <span>✕</span>
                <span>{n.subject}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Premium Section */}
      <div className="chat-section">
        {subscribed ? (
          <div className="premium-unlocked">
            <div className="premium-user-bar">
              ✨ Premium active{userName ? ` · ${userName}` : ""}
            </div>
            <DiscoverOpportunities profile={profile} />
            <AiChat opportunities={opportunities} profile={profile} />
          </div>
        ) : (
          <div className="chat-locked" onClick={handleUnlockClick}>
            <div className="chat-locked-inner">
              <div className="lock-icon">🔒</div>
              <div>
                <div className="lock-title">Premium Features</div>
                <div className="lock-sub">
                  Real-time opportunity discovery (web search) + AI Chat Advisor for personalized application advice.
                </div>
              </div>
              <button className="btn-unlock">✨ Unlock Premium</button>
            </div>
          </div>
        )}
      </div>

      {showAuth && (
        <AuthModal
          onClose={() => setShowAuth(false)}
          onAuthenticated={handleAuthenticated}
        />
      )}

      {showSubscription && (
        <SubscriptionModal
          onClose={() => setShowSubscription(false)}
          onSubscribed={() => { setSubscribed(true); setShowSubscription(false); }}
        />
      )}
    </div>
  );
}
