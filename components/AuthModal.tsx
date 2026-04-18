"use client";
import { useState } from "react";
import { signup, login, hasAccount } from "@/lib/auth";

interface Props {
  onClose: () => void;
  onAuthenticated: (name: string) => void;
}

export default function AuthModal({ onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function switchMode(m: "login" | "signup") {
    setMode(m);
    setError("");
  }

  function handleEmailBlur() {
    if (email && mode === "signup" && hasAccount(email)) {
      setMode("login");
      setError("Account found — please log in.");
    }
  }

  function handleSubmit() {
    setError("");
    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }
    if (mode === "signup") {
      if (!name.trim()) { setError("Please enter your name."); return; }
      const result = signup(name.trim(), email.trim(), password);
      if (!result.ok) { setError(result.error ?? "Signup failed."); return; }
      onAuthenticated(name.trim());
    } else {
      const result = login(email.trim(), password);
      if (!result.ok) { setError(result.error ?? "Login failed."); return; }
      onAuthenticated(result.user?.name ?? email);
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-header">
          <div className="modal-badge">🔐 {mode === "signup" ? "Create Account" : "Welcome Back"}</div>
          <h2>{mode === "signup" ? "Sign up for Premium" : "Log in to continue"}</h2>
          <p>{mode === "signup"
            ? "Create a free account to unlock Premium features."
            : "Enter your credentials to access Premium."}</p>
        </div>

        <div className="auth-form">
          {mode === "signup" && (
            <label className="auth-label">
              Name
              <input
                className="auth-input"
                placeholder="Ali Hassan"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
          )}
          <label className="auth-label">
            Email
            <input
              className="auth-input"
              type="email"
              placeholder="ali@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={handleEmailBlur}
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
            {mode === "signup" ? "Create Account →" : "Log In →"}
          </button>

          <button className="modal-close-link" onClick={() => switchMode(mode === "signup" ? "login" : "signup")}>
            {mode === "signup" ? "Already have an account? Log in" : "No account? Sign up"}
          </button>
        </div>
      </div>
    </div>
  );
}
