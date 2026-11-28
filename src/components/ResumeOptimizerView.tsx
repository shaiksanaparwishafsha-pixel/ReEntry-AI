import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { User } from "firebase/auth";
import { ResumeOptimizerResult, UserProfileDraft } from "../types";

interface ResumeOptimizerViewProps {
  profile: UserProfileDraft;
  onChangeProfile: (patch: Partial<UserProfileDraft>) => void;
  onLoadSample: () => void;
  result: ResumeOptimizerResult | null;
  onResult: (data: ResumeOptimizerResult) => void;
  user: User | null;
  onSaveWorkspace: (extras?: { resumeBreakEntry?: string }) => Promise<void>;
  isSavingWorkspace: boolean;
  workspaceSaveStatus: "idle" | "saved" | "error";
  workspaceSaveError: string | null;
}

const REQUEST_TIMEOUT_MS = 25000;

export const ResumeOptimizerView: React.FC<ResumeOptimizerViewProps> = ({
  profile,
  onChangeProfile,
  onLoadSample,
  result,
  onResult,
  user,
  onSaveWorkspace,
  isSavingWorkspace,
  workspaceSaveStatus,
  workspaceSaveError,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editableBreakEntry, setEditableBreakEntry] = useState("");
  const [editableBullets, setEditableBullets] = useState<string[]>([]);

  useEffect(() => {
    if (result) {
      setEditableBreakEntry(
        `${result.careerBreakEntry.roleTitle} (${result.careerBreakEntry.timelineLabel}) — ${result.careerBreakEntry.summaryLine}`
      );
      setEditableBullets(result.skillsFirstBullets.map((b) => b.rewritten));
    } else {
      setEditableBreakEntry("");
      setEditableBullets([]);
    }
  }, [result]);

  const isFormValid = Boolean(profile.resumeBullets.trim());

  const handleOptimize = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFormValid) {
      setError("Please paste your existing resume bullet points first.");
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setIsLoading(true);
    try {
      const response = await fetch("/api/resume-optimizer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          resumeBullets: profile.resumeBullets,
          targetJobDescription: profile.targetJobDescription,
          breakDuration: profile.breakDuration,
          breakReason: profile.breakReason,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "The resume optimizer is temporarily busy. Please click Optimize Resume to try again."
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to optimize your resume right now. Please try again."
        );
      }

      onResult(data as ResumeOptimizerResult);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          "Optimization took longer than expected because the AI service is busy. Please click Optimize Resume to retry."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while optimizing your resume. Please try again."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleCopy = async (text: string, id: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const copyAllBullets = () => {
    if (!editableBullets.length) return;
    const all = editableBullets.map((b) => `• ${b.trim()}`).join("\n");
    handleCopy(all, "all-bullets");
  };

  const handleBulletEdit = (idx: number, value: string) => {
    setEditableBullets((prev) => prev.map((b, i) => (i === idx ? value : b)));
  };

  const defaultBreakEntry = result
    ? `${result.careerBreakEntry.roleTitle} (${result.careerBreakEntry.timelineLabel}) — ${result.careerBreakEntry.summaryLine}`
    : "";
  const isBreakEdited = Boolean(result && editableBreakEntry !== defaultBreakEntry);
  const areBulletsEdited = Boolean(
    result &&
      editableBullets.some((b, i) => b !== result.skillsFirstBullets[i]?.rewritten)
  );

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DC] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#1C1917]">
            Skills-First Resume Optimizer
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#52525B]">
            Reframe prior work around capabilities and outcomes, add a dignified career-break
            entry, and audit ATS scannability without fabricating metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {user && (
            <button
              type="button"
              onClick={() => void onSaveWorkspace({ resumeBreakEntry: editableBreakEntry })}
              disabled={isSavingWorkspace || !isFormValid}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] border border-[#E5E2DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#1B4332]/40 hover:bg-[#FAF8F5] disabled:opacity-50"
            >
              {workspaceSaveStatus === "saved" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                  <span className="text-[#166534]">Saved to Workspace</span>
                </>
              ) : (
                <>
                  <Cloud className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>{isSavingWorkspace ? "Saving..." : "Save to My Workspace"}</span>
                </>
              )}
            </button>
          )}

          {!profile.resumeBullets && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1B4332]/25 bg-[#E9F2EE] px-4 py-2 text-xs font-semibold text-[#1B4332] transition-colors hover:bg-[#DCECE5]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fill Sample Resume</span>
            </button>
          )}
        </div>
      </div>

      {workspaceSaveStatus === "error" && workspaceSaveError && (
        <div
          role="alert"
          className="rounded-[10px] border border-[#B45309]/25 bg-[#FFFBEB] p-3 text-xs text-[#92400E]"
        >
          {workspaceSaveError}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left Column: Existing Resume & Optional Target JD */}
        <form
          onSubmit={handleOptimize}
          noValidate
          className="space-y-5 rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs lg:col-span-5"
        >
          <div className="flex items-center justify-between text-xs text-[#52525B]">
            <span>Resume &amp; role inputs</span>
            <span>
              <span className="font-semibold text-[#1B4332]">*</span> Required
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="resume-bullets" className="block text-sm font-semibold text-[#1C1917]">
              1. Existing Resume Bullet Points{" "}
              <span className="text-[#1B4332]" aria-hidden="true">
                *
              </span>
            </label>
            <textarea
              id="resume-bullets"
              rows={7}
              required
              aria-required="true"
              value={profile.resumeBullets}
              onChange={(e) => onChangeProfile({ resumeBullets: e.target.value })}
              placeholder="Paste 3–6 bullet points from your previous role(s)..."
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="target-jd" className="block text-sm font-semibold text-[#1C1917]">
              2. Target Job Description / Role Keywords{" "}
              <span className="font-normal text-[#52525B]">(Optional)</span>
            </label>
            <textarea
              id="target-jd"
              rows={5}
              value={profile.targetJobDescription}
              onChange={(e) => onChangeProfile({ targetJobDescription: e.target.value })}
              placeholder="Paste a target JD or role keywords to check real alignment..."
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="resume-break-dur" className="block text-xs font-semibold text-[#1C1917]">
                Break Duration <span className="font-normal text-[#52525B]">(Optional)</span>
              </label>
              <input
                id="resume-break-dur"
                type="text"
                value={profile.breakDuration}
                onChange={(e) => onChangeProfile({ breakDuration: e.target.value })}
                placeholder="e.g., 3 years (2023–2026)"
                className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="resume-break-rsn" className="block text-xs font-semibold text-[#1C1917]">
                Break Focus <span className="font-normal text-[#52525B]">(Optional)</span>
              </label>
              <input
                id="resume-break-rsn"
                type="text"
                value={profile.breakReason}
                onChange={(e) => onChangeProfile({ breakReason: e.target.value })}
                placeholder="e.g., Caregiving & upskilling"
                className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-xs text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-[10px] border border-[#DC2626]/25 bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#991B1B]"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="submit"
              disabled={!isFormValid || isLoading}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#122E22] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Optimizing your skills-first resume...</span>
                </>
              ) : (
                <span>Optimize Resume</span>
              )}
            </button>

            {!isFormValid && (
              <p className="text-center text-xs text-[#52525B]">
                Paste your existing resume bullet points (
                <span className="font-semibold text-[#1B4332]">*</span>) to run the optimizer.
              </p>
            )}
          </div>
        </form>

        {/* Right Column: Editable & Copyable Outputs */}
        <div className="space-y-6 lg:col-span-7">
          {isLoading ? (
            <div
              aria-live="polite"
              className="space-y-5 rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1B4332]">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Optimizing your skills-first resume...</span>
              </div>
              <p className="text-xs text-[#52525B]">
                Reframing only the facts, tools, and numbers you provided—zero invented metrics.
              </p>
              <div className="h-20 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
              <div className="space-y-3 pt-2">
                <div className="h-16 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
                <div className="h-16 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
                <div className="h-16 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
              </div>
            </div>
          ) : result ? (
            <div className="space-y-6">
              {/* 1. Confident 1-Line Career-Break Resume Entry (Editable + Copyable) */}
              <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] pb-3.5">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
                      Confident 1-Line Career-Break Resume Entry
                    </h2>
                    <p className="text-xs text-[#52525B]">
                      Place cleanly in your resume header or experience timeline—edit directly if needed
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {isBreakEdited && (
                      <button
                        type="button"
                        onClick={() => setEditableBreakEntry(defaultBreakEntry)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#52525B] hover:text-[#1C1917]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(editableBreakEntry, "break-entry")}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] bg-[#1B4332] px-3 py-1 text-xs font-semibold text-white hover:bg-[#122E22]"
                    >
                      {copiedId === "break-entry" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Entry</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <label
                    htmlFor="editable-break-entry"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#52525B]"
                  >
                    <Pencil className="h-3.5 w-3.5 text-[#1B4332]" />
                    <span>Editable Resume Timeline Line</span>
                  </label>
                  <textarea
                    id="editable-break-entry"
                    rows={2}
                    value={editableBreakEntry}
                    onChange={(e) => setEditableBreakEntry(e.target.value)}
                    className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* 2. Skills-First Rewritten Bullets (Editable + Copyable) */}
              <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E2DC] pb-4">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
                      Skills-First Rewritten Bullets
                    </h2>
                    <p className="text-xs text-[#52525B]">
                      Preserves only facts, tools, and numbers you provided · Click any line to refine
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {areBulletsEdited && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditableBullets(result.skillsFirstBullets.map((b) => b.rewritten))
                        }
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#E5E2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#52525B] hover:text-[#1C1917]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={copyAllBullets}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] bg-[#1B4332] px-3 py-1 text-xs font-semibold text-white hover:bg-[#122E22]"
                    >
                      {copiedId === "all-bullets" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy All Bullets</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-[#E5E2DC]">
                  {result.skillsFirstBullets.map((item, idx) => {
                    const currentValue = editableBullets[idx] ?? item.rewritten;
                    return (
                      <div key={idx} className="space-y-2 py-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1B4332]">
                            {item.focusArea}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(currentValue, `bullet-${idx}`)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#52525B] hover:text-[#1C1917]"
                          >
                            {copiedId === `bullet-${idx}` ? (
                              <>
                                <Check className="h-3 w-3 text-[#16A34A]" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>

                        <textarea
                          rows={2}
                          aria-label={`Rewritten bullet ${idx + 1} (${item.focusArea})`}
                          value={currentValue}
                          onChange={(e) => handleBulletEdit(idx, e.target.value)}
                          className="w-full rounded-[8px] border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-2 text-sm font-medium leading-relaxed text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                        />

                        <p className="text-xs text-[#52525B]">
                          <span className="font-medium">Original:</span> {item.original}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. ATS Scannability & Keyword Alignment Check */}
              <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs">
                <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                  ATS Scannability &amp; Keyword Alignment Check
                </h3>

                {result.keywordAlignment && result.keywordAlignment.length > 0 && (
                  <div className="mt-4 border-b border-[#E5E2DC] pb-5">
                    <div className="text-xs font-semibold text-[#1C1917]">
                      Target Job Description Keyword Alignment
                    </div>
                    <p className="mt-0.5 text-xs text-[#52525B]">
                      Only add unmentioned keywords if you genuinely hold hands-on experience with them.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {result.keywordAlignment.map((kw) => (
                        <span
                          key={kw.keyword}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-medium ${
                            kw.presentInResume
                              ? "border-[#16A34A]/25 bg-[#F0FDF4] text-[#166534]"
                              : "border-[#B45309]/25 bg-[#FFFBEB] text-[#92400E]"
                          }`}
                        >
                          {kw.presentInResume ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{kw.keyword}</span>
                          <span className="opacity-75">
                            · {kw.presentInResume ? "Matched" : "Could add if applicable"}
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-2 divide-y divide-[#E5E2DC]">
                  {result.atsChecklist.map((check, idx) => {
                    const isPass = check.status.toLowerCase() === "pass";
                    return (
                      <div key={idx} className="flex items-start gap-3 py-3.5">
                        {isPass ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A34A]" />
                        ) : (
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                        )}
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#1C1917]">
                              {check.item}
                            </span>
                            <span
                              className={`text-xs font-semibold ${
                                isPass ? "text-[#166534]" : "text-[#B45309]"
                              }`}
                            >
                              {isPass ? "Pass" : "Needs attention"}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-[#52525B]">
                            {check.guidance}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D6D2C9] bg-white p-8 text-center">
              <div className="max-w-md space-y-3">
                <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                  Ready to modernize your resume
                </h2>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  Paste your prior role bullet points on the left—or click{" "}
                  <strong className="font-semibold text-[#1C1917]">Load Sample Profile</strong> in
                  the top bar to test a sample Operations Analyst resume against a Product
                  Operations job description.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
