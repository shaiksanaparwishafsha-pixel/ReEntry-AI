import React, { useEffect, useMemo, useState } from "react";
import {
  BadgeCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  MessageSquareText,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { INDIAN_RETURNSHIP_PROGRAMS } from "../data/returnships";
import { InterviewQuestion, ReturnshipProgram, UserProfileDraft } from "../types";

interface ReturnshipsPrepViewProps {
  profile: UserProfileDraft;
  onChangeProfile: (patch: Partial<UserProfileDraft>) => void;
  onLoadSample: () => void;
  questions: InterviewQuestion[] | null;
  onQuestions: (questions: InterviewQuestion[]) => void;
  onAskCoachQuestion: (promptText: string) => void;
}

type CategoryFilter =
  | "All Programs"
  | "Technology"
  | "Business & Operations"
  | "Consulting & Finance";

const CATEGORIES: CategoryFilter[] = [
  "All Programs",
  "Technology",
  "Business & Operations",
  "Consulting & Finance",
];

const REQUEST_TIMEOUT_MS = 25000;

export const ReturnshipsPrepView: React.FC<ReturnshipsPrepViewProps> = ({
  profile,
  onChangeProfile,
  onLoadSample,
  questions,
  onQuestions,
  onAskCoachQuestion,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("All Programs");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProgram, setSelectedProgram] = useState<ReturnshipProgram | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!selectedProgram) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedProgram(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProgram]);

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return INDIAN_RETURNSHIP_PROGRAMS.filter((prog: ReturnshipProgram) => {
      const matchesCat =
        selectedCategory === "All Programs" || prog.category === selectedCategory;
      const matchesQuery =
        !q ||
        prog.company.toLowerCase().includes(q) ||
        prog.programName.toLowerCase().includes(q) ||
        prog.description.toLowerCase().includes(q) ||
        prog.locations.toLowerCase().includes(q) ||
        prog.roleTracks.some((track) => track.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [selectedCategory, searchQuery]);

  const isPrepFormValid = Boolean(profile.targetRole.trim());

  const handleGenerateQuestions = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isPrepFormValid) {
      setError("Please enter your Target Role to tailor interview questions.");
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    setIsLoading(true);
    try {
      const backgroundSummary = [profile.activitiesAndSkills, profile.resumeBullets]
        .filter(Boolean)
        .join("\n");

      const response = await fetch("/api/interview-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          targetRole: profile.targetRole,
          breakDuration: profile.breakDuration,
          breakReason: profile.breakReason,
          backgroundSummary,
        }),
      });

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          "The interview prep service is temporarily busy. Please click Generate Prep to try again."
        );
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Unable to generate interview questions right now. Please try again."
        );
      }

      onQuestions((data.questions as InterviewQuestion[]) || []);
      setExpandedIndex(0);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          "Generating interview prep took longer than expected. Please click Generate Prep to retry."
        );
      } else {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while generating questions. Please try again."
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const handleCopyAnswer = async (text: string, idx: number) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Section 1: Verified Indian Returnships Directory */}
      <section aria-labelledby="directory-heading" className="space-y-6">
        <div className="flex flex-col justify-between gap-4 border-b border-[#E5E2DC] pb-5 lg:flex-row lg:items-end">
          <div>
            <h1 id="directory-heading" className="font-editorial text-3xl font-semibold text-[#1C1917]">
              Verified Returnship Programs in India
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#52525B]">
              Structured corporate re-entry fellowships offering mentorship, refresher cohorts,
              and pathways to permanent roles across India.
            </p>
          </div>

          {/* Search Bar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#52525B]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search company, city, or track..."
                aria-label="Search returnship programs"
                className="w-full rounded-[10px] border border-[#E5E2DC] bg-white py-2 pr-3 pl-9 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:outline-none sm:w-64"
              />
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter programs by track"
          className="flex flex-wrap items-center gap-1.5 rounded-[10px] border border-[#E5E2DC] bg-white p-1.5 sm:inline-flex"
        >
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-[8px] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[#1B4332] text-white"
                    : "text-[#52525B] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Directory Grid */}
        {filteredPrograms.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredPrograms.map((prog) => (
              <article
                key={prog.id}
                className="flex flex-col justify-between rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs transition-colors hover:border-[#1B4332]/35"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold text-[#1B4332]">{prog.company}</div>
                      <h2 className="mt-0.5 font-editorial text-xl font-semibold text-[#1C1917]">
                        {prog.programName}
                      </h2>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#B45309]">
                      <BadgeCheck className="h-4 w-4" />
                      <span>Verified</span>
                    </span>
                  </div>

                  {/* Clean unboxed structured details */}
                  <div className="space-y-1 text-xs text-[#52525B]">
                    <div>
                      <strong className="font-semibold text-[#1C1917]">Eligibility:</strong>{" "}
                      {prog.eligibility} <span aria-hidden="true">·</span>{" "}
                      <strong className="font-semibold text-[#1C1917]">Duration:</strong>{" "}
                      {prog.duration}
                    </div>
                    <div>
                      <strong className="font-semibold text-[#1C1917]">Location:</strong>{" "}
                      {prog.locations}
                    </div>
                    <div>
                      <strong className="font-semibold text-[#1C1917]">Tracks:</strong>{" "}
                      {prog.roleTracks.join(" · ")}
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[#52525B]">{prog.description}</p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E5E2DC] pt-4">
                  <button
                    type="button"
                    onClick={() => setSelectedProgram(prog)}
                    className="rounded-[8px] border border-[#E5E2DC] bg-[#FAF8F5] px-3 py-1.5 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#1B4332]/40 hover:bg-[#E9F2EE]"
                  >
                    View Program Details
                  </button>

                  <a
                    href={prog.programUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
                  >
                    <span>Explore Program</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-8 text-center">
            <p className="text-sm font-medium text-[#1C1917]">
              No programs match &ldquo;{searchQuery}&rdquo; in {selectedCategory}.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("All Programs");
                setSearchQuery("");
              }}
              className="mt-3 text-xs font-semibold text-[#1B4332] hover:underline"
            >
              Reset filters
            </button>
          </div>
        )}
      </section>

      {/* Section 2: Interactive Gap-Interview Question Generator */}
      <section
        aria-labelledby="interview-heading"
        className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xs sm:p-8"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-[#E5E2DC] pb-5 sm:flex-row sm:items-end">
          <div>
            <h2 id="interview-heading" className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Gap-Interview Question Generator
            </h2>
            <p className="mt-1 text-sm text-[#52525B]">
              Practice answering career-break, domain readiness, and transition questions with calm
              specificity grounded strictly in your real background.
            </p>
          </div>

          {!profile.targetRole && (
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#1B4332]/25 bg-[#E9F2EE] px-4 py-2 text-xs font-semibold text-[#1B4332] hover:bg-[#DCECE5] sm:self-auto"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Use Sample Profile</span>
            </button>
          )}
        </div>

        <form
          onSubmit={handleGenerateQuestions}
          noValidate
          className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-12"
        >
          <div className="space-y-1.5 md:col-span-4">
            <label htmlFor="prep-target-role" className="block text-xs font-semibold text-[#1C1917]">
              Target Role{" "}
              <span className="text-[#1B4332]" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id="prep-target-role"
              type="text"
              required
              aria-required="true"
              value={profile.targetRole}
              onChange={(e) => onChangeProfile({ targetRole: e.target.value })}
              placeholder="e.g., Product Operations Lead"
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <label htmlFor="prep-break-dur" className="block text-xs font-semibold text-[#1C1917]">
              Break Duration
            </label>
            <input
              id="prep-break-dur"
              type="text"
              value={profile.breakDuration}
              onChange={(e) => onChangeProfile({ breakDuration: e.target.value })}
              placeholder="e.g., 3 years"
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <label htmlFor="prep-break-rsn" className="block text-xs font-semibold text-[#1C1917]">
              Break Context
            </label>
            <input
              id="prep-break-rsn"
              type="text"
              value={profile.breakReason}
              onChange={(e) => onChangeProfile({ breakReason: e.target.value })}
              placeholder="e.g., Eldercare & childcare"
              className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-end md:col-span-2">
            <button
              type="submit"
              disabled={!isPrepFormValid || isLoading}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#122E22] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                <span>Generate Prep</span>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-[#DC2626]/25 bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#991B1B]"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading Skeleton */}
        {isLoading && (
          <div aria-live="polite" className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              <span>Preparing 4 tailored Indian returnship &amp; lateral interview questions...</span>
            </div>
            <div className="h-20 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
            <div className="h-20 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
            <div className="h-20 animate-pulse rounded-[10px] bg-[#FAF8F5]" />
          </div>
        )}

        {/* Generated Questions Accordion */}
        {!isLoading && questions && questions.length > 0 && (
          <div className="mt-6 divide-y divide-[#E5E2DC] rounded-[10px] border border-[#E5E2DC]">
            {questions.map((q, idx) => {
              const isOpen = expandedIndex === idx;
              return (
                <div key={idx} className="bg-white first:rounded-t-[10px] last:rounded-b-[10px]">
                  <button
                    type="button"
                    onClick={() => setExpandedIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[#FAF8F5]"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#1B4332]">{q.category}</div>
                      <div className="text-sm font-semibold text-[#1C1917] sm:text-base">
                        {q.question}
                      </div>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#52525B]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#52525B]" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-4 border-t border-[#E5E2DC] bg-[#FAF8F5]/60 px-5 py-5">
                      <div>
                        <div className="text-xs font-semibold text-[#52525B]">
                          Why interviewers ask this
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-[#1C1917]">
                          {q.whyInterviewersAsk}
                        </p>
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-[#52525B]">
                          3-step framing approach
                        </div>
                        <ul className="mt-1.5 space-y-1.5 text-sm text-[#1C1917]">
                          {q.structuredApproach.map((step, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-2">
                              <span className="font-semibold text-[#1B4332] tabular-nums">
                                {sIdx + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="rounded-[10px] border border-[#E5E2DC] bg-white p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#1B4332]">
                            Grounded Sample Response Framework
                          </span>
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleCopyAnswer(q.sampleFraming, idx)}
                              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E5E2DC] bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#1C1917] hover:border-[#1B4332]/40 hover:bg-[#E9F2EE]"
                            >
                              {copiedIdx === idx ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                                  <span>Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  <span>Copy Answer</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onAskCoachQuestion(
                                  `Help me practice answering this interview question for ${profile.targetRole}: "${q.question}"`
                                )
                              }
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
                            >
                              <MessageSquareText className="h-3.5 w-3.5" />
                              <span>Mock Practice in Coach</span>
                            </button>
                          </div>
                        </div>
                        <p className="mt-2.5 text-sm leading-relaxed text-[#1C1917]">
                          {q.sampleFraming}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!isLoading && (!questions || questions.length === 0) && (
          <div className="mt-6 rounded-[10px] border border-dashed border-[#D6D2C9] bg-[#FAF8F5] p-6 text-center text-sm text-[#52525B]">
            Enter your target role above and select{" "}
            <strong className="font-semibold text-[#1C1917]">Generate Prep</strong> to receive 4
            tailored Indian returnship &amp; lateral interview questions.
          </div>
        )}
      </section>

      {/* Program Details Modal */}
      {selectedProgram && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="program-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
          onClick={() => setSelectedProgram(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[12px] border border-[#E5E2DC] bg-white p-6 shadow-xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4">
              <div>
                <div className="text-xs font-semibold text-[#1B4332]">
                  {selectedProgram.company} · {selectedProgram.category}
                </div>
                <h3
                  id="program-modal-title"
                  className="mt-1 font-editorial text-2xl font-semibold text-[#1C1917]"
                >
                  {selectedProgram.programName}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProgram(null)}
                aria-label="Close program details"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-1 gap-3 rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-4 text-xs sm:grid-cols-2">
                <div>
                  <div className="font-semibold text-[#52525B]">Eligibility</div>
                  <div className="mt-0.5 font-semibold text-[#1C1917]">
                    {selectedProgram.eligibility}
                  </div>
                </div>
                <div>
                  <div className="font-semibold text-[#52525B]">Duration &amp; Format</div>
                  <div className="mt-0.5 font-semibold text-[#1C1917]">
                    {selectedProgram.duration} · {selectedProgram.format}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="font-semibold text-[#52525B]">Locations</div>
                  <div className="mt-0.5 font-medium text-[#1C1917]">
                    {selectedProgram.locations}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="font-semibold text-[#52525B]">Role Tracks</div>
                  <div className="mt-0.5 font-medium text-[#1C1917]">
                    {selectedProgram.roleTracks.join(" · ")}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#1C1917]">Program Overview</h4>
                <p className="text-sm leading-relaxed text-[#52525B]">
                  {selectedProgram.description}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-[#1C1917]">Key Program Features</h4>
                <ul className="space-y-1.5 text-sm text-[#1C1917]">
                  {selectedProgram.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[10px] border border-[#1B4332]/20 bg-[#E9F2EE]/70 p-4">
                <div className="text-xs font-semibold text-[#1B4332]">Application Prep Tip</div>
                <p className="mt-1 text-xs leading-relaxed text-[#1C1917]">
                  {selectedProgram.prepTip}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E2DC] pt-4">
              <button
                type="button"
                onClick={() => {
                  const prog = selectedProgram;
                  setSelectedProgram(null);
                  onAskCoachQuestion(
                    `How should I tailor my application and narrative for ${prog.company}'s ${prog.programName}?`
                  );
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332] hover:underline"
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                <span>Ask Coach about this program</span>
              </button>

              <a
                href={selectedProgram.programUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#1B4332] px-4 py-2 text-xs font-semibold text-white hover:bg-[#122E22]"
              >
                <span>Visit Official Program Page</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
