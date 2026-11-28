import React from "react";
import { Check, Cloud, MessageSquareText, Sparkles, UserCheck } from "lucide-react";
import type { User } from "firebase/auth";
import { formatCapitalizedEmailPrefix } from "../firebase";
import { ActiveTab } from "../types";

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  isSampleLoaded: boolean;
  onLoadSample: () => void;
  isCoachOpen: boolean;
  onToggleCoach: () => void;
  user: User | null;
  onOpenAuthModal: () => void;
  onOpenHelpCenter: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "story", label: "Story Builder" },
  { id: "resume", label: "Resume Optimizer" },
  { id: "returnships", label: "Returnships & Prep" },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  isSampleLoaded,
  onLoadSample,
  isCoachOpen,
  onToggleCoach,
  user,
  onOpenAuthModal,
  onOpenHelpCenter,
}) => {
  const shortUserLabel = user
    ? (user.displayName?.trim().split(/\s+/)[0] ||
        (user.email ? formatCapitalizedEmailPrefix(user.email) : "Workspace"))
    : "";

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:h-16 sm:px-6 sm:py-0 lg:gap-4 lg:px-8">
        {/* Zone 1: Minimalist geometric monogram + wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab("overview")}
          className="flex shrink-0 items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="7" fill="#1B4332" />
            <path
              d="M8.5 19.5V13.5C8.5 10.4624 10.9624 8 14 8C17.0376 8 19.5 10.4624 19.5 13.5V19.5"
              stroke="#FAF8F5"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M14 19.5V12.5M14 12.5L11.5 15M14 12.5L16.5 15"
              stroke="#E9F2EE"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="font-editorial text-lg font-semibold tracking-tight text-[#1C1917]">
            ReEntry AI
          </span>
        </button>

        {/* Zone 2: Center Navigation Tabs (Desktop) */}
        <nav
          aria-label="Primary Workspace Navigation"
          className="hidden items-center gap-3.5 lg:flex xl:gap-5"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-1.5 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332] xl:text-sm ${
                  active
                    ? "text-[#1B4332]"
                    : "text-[#52525B] hover:text-[#1C1917]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 -bottom-[13px] left-0 h-[2px] bg-[#1B4332]"
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenHelpCenter}
            className="relative shrink-0 whitespace-nowrap py-1.5 text-[13px] font-medium text-[#52525B] transition-colors duration-150 hover:text-[#1C1917] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B4332] xl:text-sm"
          >
            Help Center
          </button>
        </nav>

        {/* Zone 3: Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] sm:px-3.5 ${
              isSampleLoaded
                ? "border-[#B45309]/30 bg-[#FEF3C7]/60 text-[#92400E] hover:bg-[#FEF3C7]"
                : "border-[#1B4332]/25 bg-[#E9F2EE] text-[#1B4332] hover:border-[#1B4332]/50 hover:bg-[#DCECE5]"
            }`}
            title="Populate a realistic sample career-return profile across all tools"
          >
            {isSampleLoaded ? (
              <>
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">Sample Loaded</span>
                <span className="sm:hidden">Loaded</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">Load Sample Profile</span>
                <span className="md:hidden">Sample</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuthModal}
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[10px] border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] ${
              user
                ? "border-[#16A34A]/30 bg-[#F0FDF4] text-[#166534] hover:bg-[#DCFCE7]"
                : "border-[#E5E2DC] bg-white text-[#1C1917] hover:border-[#1B4332]/40 hover:bg-[#FAF8F5]"
            }`}
            title={user ? "Manage workspace cloud save" : "Sign in to save drafts across sessions"}
          >
            {user ? (
              <>
                <UserCheck className="h-3.5 w-3.5 shrink-0" />
                <span className="max-w-[96px] truncate">{shortUserLabel}</span>
              </>
            ) : (
              <>
                <Cloud className="h-3.5 w-3.5 shrink-0 text-[#1B4332]" />
                <span className="hidden sm:inline">Sign In / Save Progress</span>
                <span className="sm:hidden">Sign In</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCoach}
            aria-expanded={isCoachOpen}
            className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] sm:px-3.5 ${
              isCoachOpen
                ? "bg-[#1C1917] text-[#FAF8F5] hover:bg-[#292524]"
                : "bg-[#1B4332] text-white shadow-xs hover:bg-[#122E22]"
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Ask ReEntry Coach</span>
            <span className="sm:hidden">Coach</span>
          </button>
        </div>
      </div>

      {/* Compact Mobile & Tablet Tab Strip */}
      <nav
        aria-label="Mobile Workspace Navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#E5E2DC] px-3 py-1.5 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? "bg-[#E9F2EE] text-[#1B4332]"
                  : "text-[#52525B] hover:text-[#1C1917]"
              }`}
            >
              {item.label}
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenHelpCenter}
          className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#52525B] transition-colors hover:text-[#1C1917]"
        >
          Help Center
        </button>
      </nav>
    </header>
  );
};
