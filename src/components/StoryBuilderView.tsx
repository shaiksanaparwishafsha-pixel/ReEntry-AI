import React, { useEffect, useState } from "react";
import {
  Check,
  Cloud,
  Copy,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import type { User } from "firebase/auth";
import { StoryBuilderResult, UserProfileDraft } from "../types";

interface StoryBuilderViewProps {
  profile: UserProfileDraft;
  onChangeProfile: (patch: Partial<UserProfileDraft>) => void;
  onLoadSample: () => void;
  result: StoryBuilderResult | null;
  onResult: (data: StoryBuilderResult) => void;
  user: User | null;
  onSaveWorkspace: (extras?: { storyNarrative?: string }) => Promise<void>;
  isSavingWorkspace: boolean;
  workspaceSaveStatus: "idle" | "saved" | "error";
  workspaceSaveError: string | null;
}

const REQUEST_TIMEOUT_MS = 25000;

export const StoryBuilderView: React.FC<StoryBuilderViewProps> = ({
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
  const [copiedKey, setCopiedKey] = useState<"narrative" | "pitch" | null>(null);
  const [editableNarrative, setEditableNarrative] = useState(result?.narrative ?? "");

  useEffect(() => {
    setEditableNarrative(result?.narrative ?? "");
  }, [result]);

  const isFormValid = Boolean(
    profile.breakDuration.trim() && profile.breakReason.trim() && profile.targetRole.trim()
  );

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isFormValid) {
      setError("Please complete the required fields (Break Duration, Break Reason, and Target Role).");
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setIsLoading(true);
    try {
      const response = await fetch("/api/story-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          breakDuration: profile.breakDuration,
          breakReason: profile.breakReason,
          activitiesAndSkills: profile.activitiesAndSkills,
          targetRole: profile.targetRole,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "The drafting service is temporarily busy. Please try generating your narrative again."
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to draft your narrative right now. Please try again."
        );
      }

      onResult(data as StoryBuilderResult);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          "Drafting took longer than expected because the AI service is busy. Please click Generate Career-Break Narrative to retry."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while drafting your narrative. Please try again."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleCopy = async (text: string, key: "narrative" | "pitch") => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
  };

  const isEdited = Boolean(result && editableNarrative !== result.narrative);

  return (
    <div className="mx-auto max-w-[1280px] space-y-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DC] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-editorial text-3xl font-semibold text-[#1C1917]">
            Career-Break Story Builder
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#52525B]">
            Frame your break with quiet authority for LinkedIn, cover letters, and recruiter calls
            using only facts you provide.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {user && (
            <button
              type="button"
              onClick={() => void onSaveWorkspace({ storyNarrative: editableNarrative })}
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

          {!profile.breakDuration && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#1B4332]/25 bg-[#E9F2EE] px-4 py-2 text-xs font-semibold text-[#1B4332] transition-colors hover:bg-[#DCECE5]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Fill Sample Profile</span>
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
        {/* Left Column: 4 Structured Inputs */}
        <form
          onSubmit={handleGenerate}
          noValidate
          className="space-y-5 rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs lg:col-span-5"
        >
          <div className="flex items-center justify-between text-xs text-[#52525B]">
            <span>Tell us about your break</span>
            <span>
              <span className="font-semibold text-[#1B4332]">*</span> Required
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="break-duration" className="block text-sm font-semibold text-[#1C1917]">
              1. Break Duration{" "}
              <span className="text-[#1B4332]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="break-duration"
              type="text"
              required
              aria-required="true"
              value={profile.breakDuration}
              onChange={(e) => onChangeProfile({ breakDuration: e.target.value })}
              placeholder="e.g., 3 years (2023 – 2026)"
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="break-reason" className="block text-sm font-semibold text-[#1C1917]">
              2. Break Reason{" "}
              <span className="text-[#1B4332]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="break-reason"
              type="text"
              required
              aria-required="true"
              value={profile.breakReason}
              onChange={(e) => onChangeProfile({ breakReason: e.target.value })}
              placeholder="e.g., Full-time eldercare and childcare responsibilities"
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="break-activities" className="block text-sm font-semibold text-[#1C1917]">
              3. Activities &amp; Skills Gained During Break{" "}
              <span className="font-normal text-[#52525B]">(Optional · recommended)</span>
            </label>
            <textarea
              id="break-activities"
              rows={5}
              value={profile.activitiesAndSkills}
              onChange={(e) => onChangeProfile({ activitiesAndSkills: e.target.value })}
              placeholder="e.g., Managed family healthcare coordination & finances, volunteered with community logistics, completed Google Project Management certification..."
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
            <p className="text-xs text-[#52525B]">
              Include coursework, freelance work, volunteering, or complex family coordination you
              actually handled.
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="target-role" className="block text-sm font-semibold text-[#1C1917]">
              4. Target Role{" "}
              <span className="text-[#1B4332]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="target-role"
              type="text"
              required
              aria-required="true"
              value={profile.targetRole}
              onChange={(e) => onChangeProfile({ targetRole: e.target.value })}
              placeholder="e.g., Product Operations / Program Operations Lead"
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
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
                  <span>Drafting your honest career-break narrative...</span>
                </>
              ) : (
                <span>Generate Career-Break Narrative</span>
              )}
            </button>

            {!isFormValid && (
              <p className="text-center text-xs text-[#52525B]">
                Complete required fields (1, 2, and 4) marked with{" "}
                <span className="font-semibold text-[#1B4332]">*</span> to enable generation.
              </p>
            )}
          </div>
        </form>

        {/* Right Column: Generated Narrative, Transferable Skills & User Review Box */}
        <div className="space-y-6 lg:col-span-7">
          {isLoading ? (
            <div
              aria-live="polite"
              className="space-y-5 rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs"
            >
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#1B4332]">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>Drafting your honest career-break narrative...</span>
              </div>
              <p className="text-xs text-[#52525B]">
                Organizing only the details you shared without inventing metrics or job titles.
              </p>
              <div className="space-y-2.5 pt-1">
                <div className="h-4 w-full animate-pulse rounded bg-[#FAF8F5]" />
                <div className="h-4 w-11/12 animate-pulse rounded bg-[#FAF8F5]" />
                <div className="h-4 w-4/5 animate-pulse rounded bg-[#FAF8F5]" />
              </div>
              <div className="space-y-2.5 pt-2">
                <div className="h-4 w-full animate-pulse rounded bg-[#FAF8F5]" />
                <div className="h-4 w-9/12 animate-pulse rounded bg-[#FAF8F5]" />
              </div>
              <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-2">
                <div className="h-24 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
                <div className="h-24 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
              </div>
            </div>
          ) : result ? (
            <div className="space-y-6">
              {/* 1. Executive Career-Break Narrative + 3. User Review & Edit Box */}
              <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E2DC] pb-4">
                  <div>
                    <h2 className="font-editorial text-xl font-semibold text-[#1C1917]">
                      Executive Career-Break Narrative
                    </h2>
                    <p className="text-xs text-[#52525B]">
                      Grounded strictly in your facts · Review or edit directly below before copying
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isEdited && (
                      <button
                        type="button"
                        onClick={() => setEditableNarrative(result.narrative)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#52525B] transition-colors hover:text-[#1C1917]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset Draft</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopy(editableNarrative, "narrative")}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#1B4332] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#122E22]"
                    >
                      {copiedKey === "narrative" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Narrative</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* User Review & Edit Box */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#52525B]">
                    <label
                      htmlFor="narrative-editor"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#1C1917]"
                    >
                      <Pencil className="h-3.5 w-3.5 text-[#1B4332]" />
                      <span>User Review &amp; Edit Box</span>
                    </label>
                    <span>{isEdited ? "Edited by you" : "AI draft ready"}</span>
                  </div>

                  <textarea
                    id="narrative-editor"
                    rows={8}
                    value={editableNarrative}
                    onChange={(e) => setEditableNarrative(e.target.value)}
                    className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-4 text-sm leading-relaxed text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* 2-Sentence Interview Pitch */}
                <div className="mt-5 rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#1B4332]">
                      Spoken 2-Line Interview Intro
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(result.shortSummary, "pitch")}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#52525B] hover:text-[#1C1917]"
                    >
                      {copiedKey === "pitch" ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-[#1C1917]">
                    {result.shortSummary}
                  </p>
                </div>
              </div>

              {/* 2. Transferable Skills Highlighted */}
              <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs">
                <div className="mb-4">
                  <h3 className="font-editorial text-lg font-semibold text-[#1C1917]">
                    Transferable Skills Highlighted
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    Mapped directly from what you shared for {profile.targetRole}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pb-4">
                  {result.transferableSkills.map((item) => (
                    <span
                      key={item.skill}
                      className="inline-flex items-center rounded-lg border border-[#1B4332]/20 bg-[#E9F2EE] px-3 py-1 text-xs font-semibold text-[#1B4332]"
                    >
                      {item.skill}
                    </span>
                  ))}
                </div>

                <div className="divide-y divide-[#E5E2DC] border-t border-[#E5E2DC]">
                  {result.transferableSkills.map((item) => (
                    <div key={item.skill} className="py-3.5">
                      <div className="text-sm font-semibold text-[#1C1917]">{item.skill}</div>
                      <p className="mt-1 text-xs text-[#52525B]">
                        <strong className="font-semibold text-[#1C1917]">Break evidence:</strong>{" "}
                        {item.evidenceFromBreak}
                      </p>
                      <p className="mt-0.5 text-xs text-[#52525B]">
                        <strong className="font-semibold text-[#1C1917]">Role relevance:</strong>{" "}
                        {item.relevanceToTargetRole}
                      </p>
                    </div>
                  ))}
                </div>

                <p className="mt-4 border-t border-[#E5E2DC] pt-3 text-xs text-[#52525B]">
                  <strong className="font-semibold text-[#B45309]">Responsible AI Note:</strong>{" "}
                  {result.honestyNote}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[420px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[#D6D2C9] bg-white p-8 text-center">
              <div className="max-w-md space-y-3">
                <h2 className="font-editorial text-2xl font-semibold text-[#1C1917]">
                  Your narrative will appear here
                </h2>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  Enter your break duration, reason, and target role on the left—or click{" "}
                  <strong className="font-semibold text-[#1C1917]">Load Sample Profile</strong> in
                  the top bar to preview a sample transition story.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
