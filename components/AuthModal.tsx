"use client";
import { useState } from "react";

interface Props {
  onClose: () => void;
  onAuthenticated: (name: string) => void;
}

export default function AuthModal({ onClose, onAuthenticated }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit() {
    setError("");
    if (!name.trim()) { setError("Please enter your name."); return; }
    if (!email.trim() || !email.includes("@")) { setError("Please enter a valid email."); return; }
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    onAuthenticated(name.trim());
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-header">
          <div className="modal-badge">🔐 Account Setup</div>
          <h2>Sign up for Premium</h2>
          <p>Create your account to unlock AI-powered features.</p>
        </div>

        <div className="auth-form">
          <label className="auth-label">
            Name
            <input
              className="auth-input"
              placeholder="Ali Hassan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="auth-label">
            Email
            <input
              className="auth-input"
              type="email"
              placeholder="ali@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="auth-label">
            Password
            <input
              className="auth-input"
              type="password"
              placeholder="Min. 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />
          </label>

          {error && <div className="auth-error">⚠️ {error}</div>}

          <button className="btn-subscribe" onClick={handleSubmit}>
            Continue →
          </button>
          <button className="modal-close-link" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  );
}
