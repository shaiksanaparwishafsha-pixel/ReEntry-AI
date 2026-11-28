import React, { useState } from "react";
import { ArrowRight, ArrowUpRight, MessageSquareText, ShieldCheck, X } from "lucide-react";
import { ActiveTab } from "../types";

interface OverviewViewProps {
  onNavigate: (tab: ActiveTab) => void;
  onOpenCoach: () => void;
  isCoachOpen: boolean;
  isCalloutDismissed: boolean;
  onDismissCallout: () => void;
}

type PreviewTabId = "framing" | "resume" | "returnships";

const PREVIEW_TABS: Array<{
  id: PreviewTabId;
  label: string;
  beforeLabel: string;
  beforeText: string;
  afterLabel: string;
  afterText: string;
  note: string;
}> = [
  {
    id: "framing",
    label: "Career-Break Framing",
    beforeLabel: "Before",
    beforeText: "3-year gap for family care",
    afterLabel: "After",
    afterText:
      "3-Year Caregiving & Operations Sabbatical · Led multi-hospital logistics, budgeting & community scheduling while completing Project Management certification",
    note: "Anchored strictly to real caregiving & upskilling facts.",
  },
  {
    id: "resume",
    label: "Skills-First Resume",
    beforeLabel: "Before",
    beforeText: "Handled daily onboarding workflows and tickets",
    afterLabel: "After",
    afterText:
      "Orchestrated daily KYC onboarding workflows and cross-functional escalation triage between Customer Support and Engineering teams",
    note: "Elevated action verbs with zero invented metrics.",
  },
  {
    id: "returnships",
    label: "Indian Returnships",
    beforeLabel: "Before",
    beforeText: "Applying cold to generic job boards after a break",
    afterLabel: "After",
    afterText:
      "Targeted structured cohorts: Tata SCIP · Amazon Rekindle · IBM Tech Re-Entry · Accenture Career Reboot · ThoughtWorks Vapasi",
    note: "Matched to verified Indian returnee programs.",
  },
];

export const OverviewView: React.FC<OverviewViewProps> = ({
  onNavigate,
  onOpenCoach,
  isCoachOpen,
  isCalloutDismissed,
  onDismissCallout,
}) => {
  const [activePreview, setActivePreview] = useState<PreviewTabId>("framing");
  const currentPreview =
    PREVIEW_TABS.find((t) => t.id === activePreview) || PREVIEW_TABS[0];

  const featureCards: Array<{
    index: string;
    tab: ActiveTab;
    title: string;
    subtitle: string;
    description: string;
    ctaLabel: string;
  }> = [
    {
      index: "01.",
      tab: "story",
      title: "Story Builder",
      subtitle: "Career-Break Narrative · Transferable Skills",
      description:
        "Transform caregiving, sabbatical, or relocation years into an executive, matter-of-fact narrative backed strictly by real skills you practiced.",
      ctaLabel: "Draft Narrative",
    },
    {
      index: "02.",
      tab: "resume",
      title: "Resume Optimizer",
      subtitle: "Skills-First Rewrite · ATS Readiness",
      description:
        "Reframe prior impact with strong operational verbs, add a confident 1-line break summary, and check job-description keyword alignment without inventing metrics.",
      ctaLabel: "Optimize Resume",
    },
    {
      index: "03.",
      tab: "returnships",
      title: "Returnships & Prep",
      subtitle: "Verified Indian Programs · Gap Interview Practice",
      description:
        "Browse active corporate returnships across India—from Tata SCIP to Amazon Rekindle—and generate grounded interview responses tailored to your break.",
      ctaLabel: "Explore Programs",
    },
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-12 px-4 py-10 sm:px-6 lg:space-y-14 lg:px-8 lg:py-12">
      {/* Balanced Two-Column Executive Hero */}
      <section className="grid grid-cols-1 items-center gap-10 border-b border-[#E5E2DC] pb-10 lg:grid-cols-12 lg:pb-12">
        {/* Left Column (7 cols): Editorial Headline, Value Prop & CTAs */}
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold tracking-wide text-[#1B4332]">
            Executive Career Transition Suite · India
          </p>

          <h1
            className="mt-4 font-editorial text-[#1C1917]"
            style={{
              fontSize: "clamp(2.25rem, 4vw, 3.65rem)",
              lineHeight: 1.09,
              textWrap: "balance",
            }}
          >
            Your career didn&apos;t pause. Your context evolved.
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#52525B] sm:text-lg">
            Returning after caregiving, family relocation, or a health sabbatical requires clear
            framing—not apologies. ReEntry AI helps women professionals in India articulate
            transferable leadership, modernize skills-first resumes, and prepare for verified
            returnship pathways.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate("story")}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#1B4332] px-6 py-3 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#122E22] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
            >
              <span>Build Your Return Story</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("returnships")}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#E5E2DC] bg-white px-5 py-3 text-sm font-semibold text-[#1C1917] transition-colors duration-150 hover:border-[#1B4332]/40 hover:bg-[#E9F2EE]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
            >
              <span>Explore Indian Returnships</span>
            </button>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-[#52525B]">
            Honest reframing without fabricated metrics · Built for Indian lateral &amp; returnship
            hiring · Zero personal data stored
          </p>
        </div>

        {/* Right Column (5 cols): Interactive Return-Readiness & Responsible AI Trust Card */}
        <div className="lg:col-span-5">
          <div className="rounded-[12px] border border-[#E5E2DC] bg-white p-5 shadow-xs sm:p-6">
            {/* Top Header */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E5E2DC] pb-3.5">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                Executive Transition Preview
              </h2>
              <span className="inline-flex items-center rounded-md border border-[#1B4332]/20 bg-[#E9F2EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332]">
                Live Sample
              </span>
            </div>

            {/* Mini Interactive Preview Tabs */}
            <div
              role="tablist"
              aria-label="Preview career transition examples"
              className="mt-4 grid grid-cols-3 gap-1 rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-1"
            >
              {PREVIEW_TABS.map((tab) => {
                const isActive = activePreview === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActivePreview(tab.id)}
                    className={`rounded-[8px] px-2 py-1.5 text-[11px] font-semibold leading-tight transition-colors ${
                      isActive
                        ? "bg-white text-[#1B4332] shadow-xs"
                        : "text-[#52525B] hover:text-[#1C1917]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Before / After Transformation Snippet */}
            <div className="mt-4 space-y-3">
              <div className="rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-3.5">
                <div className="text-[11px] font-semibold text-[#52525B]">
                  {currentPreview.beforeLabel}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                  &ldquo;{currentPreview.beforeText}&rdquo;
                </p>
              </div>

              <div className="rounded-[10px] border border-[#1B4332]/25 bg-[#E9F2EE]/55 p-3.5">
                <div className="text-[11px] font-semibold text-[#1B4332]">
                  {currentPreview.afterLabel}
                </div>
                <p className="mt-1 text-xs font-medium leading-relaxed text-[#1C1917]">
                  &ldquo;{currentPreview.afterText}&rdquo;
                </p>
              </div>

              <p className="text-[11px] text-[#52525B]">{currentPreview.note}</p>
            </div>

            {/* Bottom Trust Metrics Row */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E2DC] pt-3.5 text-[11px] font-semibold text-[#1C1917] tabular-nums">
              <span>0% Fabricated Metrics</span>
              <span aria-hidden="true" className="text-[#D6D2C9]">
                ·
              </span>
              <span>6+ Verified Indian Programs</span>
              <span aria-hidden="true" className="text-[#D6D2C9]">
                ·
              </span>
              <span className="text-[#1B4332]">Stateless or Encrypted Save</span>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Interactive Feature Cards */}
      <section aria-labelledby="tools-heading" className="space-y-5">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 id="tools-heading" className="font-editorial text-2xl font-semibold text-[#1C1917]">
              Three focused tools for your return
            </h2>
            <p className="mt-1 text-sm text-[#52525B]">
              Move step by step—or click Load Sample Profile in the top bar to inspect every
              workflow immediately.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {featureCards.map((card) => (
            <button
              key={card.tab}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="group flex flex-col justify-between rounded-[12px] border border-[#E5E2DC] bg-white p-6 text-left shadow-xs transition-all duration-150 hover:border-[#1B4332]/45 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-editorial text-lg font-semibold text-[#1B4332] tabular-nums">
                    {card.index}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#52525B] transition-transform duration-150 group-hover:translate-x-1 group-hover:text-[#1B4332]" />
                </div>

                <div>
                  <h3 className="text-lg font-semibold text-[#1C1917]">{card.title}</h3>
                  <p className="mt-1 text-xs text-[#52525B]">{card.subtitle}</p>
                </div>

                <p className="text-sm leading-relaxed text-[#52525B]">{card.description}</p>
              </div>

              <div className="mt-6 border-t border-[#E5E2DC] pt-4 text-sm font-semibold text-[#1B4332]">
                {card.ctaLabel}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Privacy First Trust Banner */}
      <section
        aria-label="Privacy guarantee"
        className="rounded-[12px] border border-[#E5E2DC] bg-white p-6 sm:p-8"
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E9F2EE] text-[#1B4332]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">
                Privacy First: Zero personal data stored by default
              </h2>
              <p className="max-w-3xl text-sm leading-relaxed text-[#52525B]">
                In Guest Mode, your resume bullets, family break context, and coach conversations
                stay strictly in browser memory. Optionally sign in to save drafts securely to your
                private workspace.
              </p>
            </div>
          </div>

          <div className="shrink-0 text-xs font-medium text-[#B45309]">
            Guest Privacy · Optional Workspace Save
          </div>
        </div>
      </section>

      {/* Dismissible Floating ReEntry Coach Callout Bubble */}
      {!isCoachOpen && !isCalloutDismissed && (
        <div
          role="region"
          aria-label="ReEntry Coach quick prompt"
          className="fixed right-4 bottom-4 left-4 z-20 sm:right-6 sm:bottom-6 sm:left-auto sm:w-[340px]"
        >
          <div className="relative rounded-[12px] border border-[#1B4332]/25 bg-white p-4 shadow-lg transition-all duration-150 hover:border-[#1B4332]/50">
            <button
              type="button"
              onClick={onDismissCallout}
              aria-label="Dismiss ReEntry Coach prompt"
              className="absolute top-2.5 right-2.5 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#52525B] transition-colors hover:bg-[#FAF8F5] hover:text-[#1C1917]"
            >
              <X className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenCoach}
              className="flex w-full items-start gap-3 pr-6 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
            >
              <div className="relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#E9F2EE] text-[#1B4332]">
                <span
                  aria-hidden="true"
                  className="absolute inset-0 animate-pulse rounded-[10px] ring-2 ring-[#1B4332]/20"
                />
                <MessageSquareText className="relative h-4 w-4" />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs leading-relaxed text-[#52525B]">
                  Have doubts about explaining your career gap?
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332]">
                  <span>Ask ReEntry Coach</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
