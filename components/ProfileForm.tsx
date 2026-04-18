"use client";
import { useState } from "react";
import { StudentProfile, OpportunityType } from "@/lib/types";

interface Props {
  onProfileReady: (profile: StudentProfile) => void;
  onBack: () => void;
}

const OPPORTUNITY_TYPES: OpportunityType[] = [
  "scholarship",
  "internship",
  "competition",
  "fellowship",
  "admission",
  "other",
];

const COMMON_SKILLS = [
  "Python", "JavaScript", "React", "Machine Learning", "Data Science",
  "Java", "C++", "SQL", "Research", "Leadership", "Communication",
  "Design", "Flutter", "Node.js", "DevOps",
];

export default function ProfileForm({ onProfileReady, onBack }: Props) {
  const [form, setForm] = useState<StudentProfile>({
    name: "",
    degree: "BS",
    program: "",
    semester: 1,
    cgpa: 3.0,
    skills: [],
    interests: [],
    preferredTypes: [],
    financialNeed: "none",
    locationPreference: "any",
    pastExperience: "",
  });
  const [customSkill, setCustomSkill] = useState("");
  const [customInterest, setCustomInterest] = useState("");

  function set(field: keyof StudentProfile, value: unknown) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function toggleSkill(skill: string) {
    set(
      "skills",
      form.skills.includes(skill)
        ? form.skills.filter((s) => s !== skill)
        : [...form.skills, skill]
    );
  }

  function toggleType(type: OpportunityType) {
    set(
      "preferredTypes",
      form.preferredTypes.includes(type)
        ? form.preferredTypes.filter((t) => t !== type)
        : [...form.preferredTypes, type]
    );
  }

  function addCustomSkill() {
    if (customSkill.trim() && !form.skills.includes(customSkill.trim())) {
      set("skills", [...form.skills, customSkill.trim()]);
      setCustomSkill("");
    }
  }

  function addCustomInterest() {
    if (customInterest.trim() && !form.interests.includes(customInterest.trim())) {
      set("interests", [...form.interests, customInterest.trim()]);
      setCustomInterest("");
    }
  }

  function handleSubmit() {
    if (!form.name || !form.program) {
      alert("Please fill in your name and program.");
      return;
    }
    onProfileReady(form);
  }

  return (
    <div className="profile-form">
      <h2>Your Student Profile</h2>
      <p className="subtitle">This helps us personalize the opportunity ranking for you.</p>

      <div className="form-section">
        <h3>Basic Information</h3>
        <div className="form-row">
          <label>
            Full Name
            <input
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="Ali Hassan"
            />
          </label>
          <label>
            Degree
            <select value={form.degree} onChange={(e) => set("degree", e.target.value)}>
              <option>BS</option>
              <option>MS</option>
              <option>PhD</option>
              <option>BBA</option>
              <option>MBA</option>
              <option>BE</option>
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>
            Program / Major
            <input
              value={form.program}
              onChange={(e) => set("program", e.target.value)}
              placeholder="Computer Science"
            />
          </label>
          <label>
            Semester
            <input
              type="number"
              min={1}
              max={12}
              value={form.semester}
              onChange={(e) => set("semester", parseInt(e.target.value) || 1)}
            />
          </label>
          <label>
            CGPA
            <input
              type="number"
              step="0.1"
              min={0}
              max={4}
              value={form.cgpa}
              onChange={(e) => set("cgpa", parseFloat(e.target.value) || 0)}
            />
          </label>
        </div>
      </div>

      <div className="form-section">
        <h3>Skills</h3>
        <div className="chip-grid">
          {COMMON_SKILLS.map((s) => (
            <button
              key={s}
              className={form.skills.includes(s) ? "chip selected" : "chip"}
              onClick={() => toggleSkill(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="custom-input-row">
          <input
            placeholder="Add custom skill..."
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomSkill()}
          />
          <button className="btn-secondary" onClick={addCustomSkill}>Add</button>
        </div>
        {form.skills.length > 0 && (
          <p className="selected-list">Selected: {form.skills.join(", ")}</p>
        )}
      </div>

      <div className="form-section">
        <h3>Preferred Opportunity Types</h3>
        <div className="chip-grid">
          {OPPORTUNITY_TYPES.map((t) => (
            <button
              key={t}
              className={form.preferredTypes.includes(t) ? "chip selected" : "chip"}
              onClick={() => toggleType(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="form-section">
        <h3>Preferences</h3>
        <div className="form-row">
          <label>
            Financial Need
            <select
              value={form.financialNeed}
              onChange={(e) =>
                set("financialNeed", e.target.value as StudentProfile["financialNeed"])
              }
            >
              <option value="none">None</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label>
            Location Preference
            <select
              value={form.locationPreference}
              onChange={(e) =>
                set(
                  "locationPreference",
                  e.target.value as StudentProfile["locationPreference"]
                )
              }
            >
              <option value="any">Any</option>
              <option value="local">Local</option>
              <option value="national">National</option>
              <option value="international">International</option>
            </select>
          </label>
        </div>
      </div>

      <div className="form-section">
        <h3>Past Experience (optional)</h3>
        <textarea
          placeholder="e.g. Research assistant for 1 semester, won a national coding competition, completed ML course..."
          value={form.pastExperience}
          onChange={(e) => set("pastExperience", e.target.value)}
          rows={3}
        />
      </div>

      <div className="form-actions">
        <button className="btn-secondary" onClick={onBack}>
          ← Back
        </button>
        <button className="btn-primary" onClick={handleSubmit}>
          Analyze Emails →
        </button>
      </div>
    </div>
  );
}
