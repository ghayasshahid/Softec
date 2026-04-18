"use client";
import { useState, useRef } from "react";
import { RawEmail } from "@/lib/types";

const MIN = 3;
const MAX = 15;

interface EmailEntry {
  id: string;
  subject: string;
  sender: string;
  body: string;
  fileName?: string;
}

function blank(index: number): EmailEntry {
  return { id: `email-${Date.now()}-${index}`, subject: "", sender: "", body: "" };
}

async function extractPdfText(file: File): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    fullText += content.items.map((item) => ("str" in item ? item.str : "")).join(" ") + "\n";
  }
  return fullText.trim();
}

interface Props {
  onEmailsReady: (emails: RawEmail[]) => void;
}

export default function EmailInput({ onEmailsReady }: Props) {
  const [entries, setEntries] = useState<EmailEntry[]>([blank(0), blank(1), blank(2)]);
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkError, setBulkError] = useState("");
  const bulkFileRef = useRef<HTMLInputElement>(null);

  function update(index: number, field: keyof EmailEntry, value: string) {
    setEntries((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function addEmail() {
    if (entries.length >= MAX) return;
    setEntries((prev) => [...prev, blank(prev.length)]);
  }

  function removeEmail(index: number) {
    if (entries.length <= MIN) return;
    setEntries((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleBulkPdfs(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const slotsLeft = MAX - entries.length;
    const toProcess = files.slice(0, slotsLeft);
    const skipped = files.length - toProcess.length;

    setBulkError("");
    if (skipped > 0) {
      setBulkError(`Only ${toProcess.length} PDF(s) added — ${skipped} skipped (max ${MAX} emails total).`);
    }

    setBulkLoading(true);
    const parsed: { file: File; text: string }[] = [];

    for (const file of toProcess) {
      try {
        const text = await extractPdfText(file);
        parsed.push({ file, text });
      } catch (err) {
        console.error("PDF parse error:", err);
        setBulkError((prev) => prev + ` Failed to read "${file.name}": ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    setEntries((prev) => {
      const updated = [...prev];
      let pdfIdx = 0;

      // Fill empty slots first
      for (let i = 0; i < updated.length && pdfIdx < parsed.length; i++) {
        if (!updated[i].body.trim()) {
          const { file, text } = parsed[pdfIdx++];
          updated[i] = {
            ...updated[i],
            subject: updated[i].subject || file.name.replace(/\.pdf$/i, ""),
            body: text,
            fileName: file.name,
          };
        }
      }

      // Remaining PDFs that didn't fit into empty slots → append
      while (pdfIdx < parsed.length && updated.length < MAX) {
        const { file, text } = parsed[pdfIdx++];
        updated.push({
          id: `email-${Date.now()}-${Math.random()}`,
          subject: file.name.replace(/\.pdf$/i, ""),
          sender: "",
          body: text,
          fileName: file.name,
        });
      }

      return updated;
    });

    setBulkLoading(false);
  }

  function handleSubmit() {
    const filled = entries.filter((e) => e.body.trim());
    if (filled.length === 0) {
      alert("Please add content to at least one email.");
      return;
    }
    const emails: RawEmail[] = filled.map((e, i) => ({
      id: `email-${i + 1}`,
      subject: e.subject.trim() || `Email ${i + 1}`,
      body: e.body.trim(),
      sender: e.sender.trim() || undefined,
    }));
    onEmailsReady(emails);
  }

  const filledCount = entries.filter((e) => e.body.trim()).length;
  const slotsLeft = MAX - entries.length;

  return (
    <div className="email-input-v2">
      <div className="email-input-header">
        <div>
          <h2>Add Your Emails</h2>
          <p className="subtitle">Paste email content in the boxes, or upload PDFs all at once.</p>
        </div>
        <div className="email-counter">{filledCount} / {entries.length} filled</div>
      </div>

      {/* Bulk PDF upload bar */}
      <div className="bulk-upload-bar">
        <div className="bulk-upload-left">
          <span className="bulk-icon">📂</span>
          <div>
            <div className="bulk-title">Upload PDFs in bulk</div>
            <div className="bulk-sub">Select multiple PDF files — each becomes a separate email entry</div>
          </div>
        </div>
        <button
          className="btn-bulk-upload"
          onClick={() => bulkFileRef.current?.click()}
          disabled={bulkLoading || entries.length >= MAX}
          title={entries.length >= MAX ? `Maximum ${MAX} emails reached` : ""}
        >
          {bulkLoading ? "Reading PDFs…" : entries.length >= MAX ? `Max ${MAX} reached` : "Choose PDFs"}
        </button>
        <input
          type="file"
          accept=".pdf"
          multiple
          ref={bulkFileRef}
          onChange={handleBulkPdfs}
          style={{ display: "none" }}
        />
      </div>

      {bulkError && <div className="bulk-error">⚠️ {bulkError}</div>}

      {/* Individual email entries */}
      <div className="email-list">
        {entries.map((entry, index) => (
          <div key={entry.id} className={`email-entry ${entry.body.trim() ? "filled" : ""}`}>
            <div className="email-entry-header">
              <span className="email-num">
                Email {index + 1}
                {entry.fileName && <span className="entry-pdf-tag">📄 {entry.fileName}</span>}
              </span>
              {entries.length > MIN && (
                <button className="btn-remove-entry" onClick={() => removeEmail(index)} title="Remove">
                  ✕
                </button>
              )}
            </div>
            <div className="entry-fields">
              <input
                className="entry-input"
                placeholder="Subject (optional)"
                value={entry.subject}
                onChange={(e) => update(index, "subject", e.target.value)}
              />
              <input
                className="entry-input"
                placeholder="From / Sender (optional)"
                value={entry.sender}
                onChange={(e) => update(index, "sender", e.target.value)}
              />
              <textarea
                className="entry-body"
                placeholder="Paste email body here…"
                value={entry.body}
                onChange={(e) => update(index, "body", e.target.value)}
                rows={5}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="email-input-footer">
        <button className="btn-add-email" onClick={addEmail} disabled={entries.length >= MAX}>
          + Add Email {slotsLeft > 0 ? `(${entries.length}/${MAX})` : `(max ${MAX})`}
        </button>
        <button className="btn-primary" onClick={handleSubmit} disabled={filledCount === 0}>
          Continue with {filledCount} email{filledCount !== 1 ? "s" : ""} →
        </button>
      </div>
    </div>
  );
}
