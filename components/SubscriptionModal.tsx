"use client";
import { useState } from "react";
import { subscribe } from "@/lib/subscription";

interface Props {
  onClose: () => void;
  onSubscribed: () => void;
}

export default function SubscriptionModal({ onClose, onSubscribed }: Props) {
  const [step, setStep] = useState<"plans" | "confirm" | "success">("plans");
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">("monthly");

  function handleSubscribe() {
    setStep("confirm");
  }

  function handleConfirm() {
    subscribe();
    setStep("success");
  }

  function handleDone() {
    onSubscribed();
    onClose();
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        {step === "plans" && (
          <>
            <div className="modal-header">
              <div className="modal-badge">✨ Premium</div>
              <h2>Unlock AI Chat Advisor</h2>
              <p>Get personalized advice on every opportunity — ask anything about your emails, how to apply, what to improve, and more.</p>
            </div>

            <div className="feature-list">
              {[
                ["💬", "Chat with AI about your opportunities"],
                ["🎯", "Personalized application strategy"],
                ["📝", "CV & SOP improvement tips"],
                ["⚡", "Deadline & priority reminders"],
                ["🔍", "Deep-dive into any opportunity"],
              ].map(([icon, text]) => (
                <div key={text} className="feature-item">
                  <span>{icon}</span>
                  <span>{text}</span>
                </div>
              ))}
            </div>

            <div className="plan-toggle">
              <button
                className={selectedPlan === "monthly" ? "plan-btn active" : "plan-btn"}
                onClick={() => setSelectedPlan("monthly")}
              >
                Monthly<br /><strong>$4.99</strong><small>/mo</small>
              </button>
              <button
                className={selectedPlan === "yearly" ? "plan-btn active" : "plan-btn"}
                onClick={() => setSelectedPlan("yearly")}
              >
                Yearly<br /><strong>$2.99</strong><small>/mo</small>
                <span className="save-badge">Save 40%</span>
              </button>
            </div>

            <button className="btn-subscribe" onClick={handleSubscribe}>
              Subscribe Now →
            </button>
            <button className="modal-close-link" onClick={onClose}>Maybe later</button>
          </>
        )}

        {step === "confirm" && (
          <>
            <div className="modal-header">
              <div className="modal-badge">🔒 Confirm</div>
              <h2>Confirm Subscription</h2>
              <p>You are subscribing to the <strong>{selectedPlan}</strong> plan.</p>
            </div>

            <div className="confirm-box">
              <div className="confirm-row">
                <span>Plan</span>
                <span>Premium {selectedPlan === "monthly" ? "Monthly" : "Yearly"}</span>
              </div>
              <div className="confirm-row">
                <span>Price</span>
                <span>{selectedPlan === "monthly" ? "$4.99/month" : "$2.99/month (billed yearly)"}</span>
              </div>
              <div className="confirm-row">
                <span>Features</span>
                <span>AI Chat Advisor + all future features</span>
              </div>
            </div>

            <div className="confirm-note">
              ℹ️ This is a demo subscription — no payment is required.
            </div>

            <div className="confirm-actions">
              <button className="btn-secondary" onClick={() => setStep("plans")}>← Back</button>
              <button className="btn-subscribe" onClick={handleConfirm}>Confirm & Subscribe</button>
            </div>
          </>
        )}

        {step === "success" && (
          <div className="success-state">
            <div className="success-icon">🎉</div>
            <h2>You&apos;re now Premium!</h2>
            <p>Your AI Chat Advisor is unlocked. Ask anything about your opportunities — strategy, applications, deadlines, and more.</p>
            <button className="btn-subscribe" onClick={handleDone}>Start Chatting →</button>
          </div>
        )}
      </div>
    </div>
  );
}
