import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { CheckCircle2, X } from "lucide-react";
import { AuthModal } from "./components/AuthModal";
import { HelpCenterModal } from "./components/HelpCenterModal";
import { Navbar } from "./components/Navbar";
import { OverviewView } from "./components/OverviewView";
import { ReEntryCoachDrawer } from "./components/ReEntryCoachDrawer";
import { ResumeOptimizerView } from "./components/ResumeOptimizerView";
import { ReturnshipsPrepView } from "./components/ReturnshipsPrepView";
import { StoryBuilderView } from "./components/StoryBuilderView";
import { EMPTY_PROFILE, SAMPLE_PROFILE } from "./data/returnships";
import {
  auth,
  formatCapitalizedEmailPrefix,
  loadWorkspaceDraft,
  resolveGoogleRedirectResult,
  saveWorkspaceDraft,
} from "./firebase";
import {
  ActiveTab,
  InterviewQuestion,
  ResumeOptimizerResult,
  StoryBuilderResult,
  UserProfileDraft,
} from "./types";

function getUserFirstName(user: User): string {
  const display = user.displayName?.trim();
  if (display) {
    return display.split(/\s+/)[0] || display;
  }
  return user.email ? formatCapitalizedEmailPrefix(user.email) : "there";
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("overview");
  const [profile, setProfile] = useState<UserProfileDraft>(EMPTY_PROFILE);
  const [isSampleLoaded, setIsSampleLoaded] = useState(false);
  const [isCoachOpen, setIsCoachOpen] = useState(false);
  const [isCoachCalloutDismissed, setIsCoachCalloutDismissed] = useState(false);
  const [queuedCoachPrompt, setQueuedCoachPrompt] = useState<string | null>(null);

  // Firebase Auth, Welcome Toast & Optional Workspace Save State
  const [user, setUser] = useState<User | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [redirectAuthError, setRedirectAuthError] = useState<unknown | null>(null);
  const [isHelpCenterOpen, setIsHelpCenterOpen] = useState(false);
  const [welcomeToast, setWelcomeToast] = useState<string | null>(null);
  const [isSavingWorkspace, setIsSavingWorkspace] = useState(false);
  const [workspaceSaveStatus, setWorkspaceSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const [workspaceSaveError, setWorkspaceSaveError] = useState<string | null>(null);

  const authInitializedRef = useRef(false);
  const prevUidRef = useRef<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Cached tool outputs across tab switches within the current session
  const [storyResult, setStoryResult] = useState<StoryBuilderResult | null>(null);
  const [resumeResult, setResumeResult] = useState<ResumeOptimizerResult | null>(null);
  const [interviewQuestions, setInterviewQuestions] = useState<InterviewQuestion[] | null>(null);

  useEffect(() => {
    if (!auth) return;

    void resolveGoogleRedirectResult().then(({ user: redirectUser, error: redirectErr }) => {
      if (redirectErr) {
        setRedirectAuthError(redirectErr);
        setIsAuthModalOpen(true);
      } else if (redirectUser) {
        const firstName = getUserFirstName(redirectUser);
        setWelcomeToast(`Welcome to ReEntry AI, ${firstName}!`);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setWelcomeToast(null), 5000);
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      const nextUid = nextUser?.uid ?? null;
      const wasSignedOut = prevUidRef.current === null;

      if (authInitializedRef.current && wasSignedOut && nextUser) {
        const firstName = getUserFirstName(nextUser);
        setWelcomeToast(`Welcome to ReEntry AI, ${firstName}!`);
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setWelcomeToast(null), 5000);
      }

      authInitializedRef.current = true;
      prevUidRef.current = nextUid;
      setUser(nextUser);

      if (nextUser && nextUser.emailVerified) {
        try {
          const saved = await loadWorkspaceDraft(nextUser.uid);
          if (saved) {
            setProfile((prev) => ({
              ...prev,
              breakDuration: saved.breakDuration || prev.breakDuration,
              breakReason: saved.breakReason || prev.breakReason,
              activitiesAndSkills: saved.activitiesAndSkills || prev.activitiesAndSkills,
              targetRole: saved.targetRole || prev.targetRole,
              resumeBullets: saved.resumeBullets || prev.resumeBullets,
              targetJobDescription: saved.targetJobDescription || prev.targetJobDescription,
            }));
          }
        } catch {
          // Graceful fallback if no saved draft or offline
        }
      }
    });
    return () => {
      unsubscribe();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleLoadSampleProfile = () => {
    setProfile(SAMPLE_PROFILE);
    setIsSampleLoaded(true);
    setStoryResult(null);
    setResumeResult(null);
    setInterviewQuestions(null);
  };

  const handleProfilePatch = (patch: Partial<UserProfileDraft>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    if (isSampleLoaded) {
      setIsSampleLoaded(false);
    }
    if (workspaceSaveStatus !== "idle") {
      setWorkspaceSaveStatus("idle");
    }
  };

  const handleAskCoachQuestion = (promptText: string) => {
    setQueuedCoachPrompt(promptText);
    setIsCoachOpen(true);
  };

  const handleSaveWorkspace = async (extras?: {
    storyNarrative?: string;
    resumeBreakEntry?: string;
  }) => {
    if (!user) {
      setIsAuthModalOpen(true);
      return;
    }

    if (!user.emailVerified) {
      setWorkspaceSaveStatus("error");
      setWorkspaceSaveError(
        "Please verify your email address (or sign in with Google) to save drafts to your Firestore workspace."
      );
      return;
    }

    setIsSavingWorkspace(true);
    setWorkspaceSaveStatus("idle");
    setWorkspaceSaveError(null);

    try {
      const authenticatedName =
        user.displayName?.trim() || user.email?.split("@")[0]?.trim() || "";
      await saveWorkspaceDraft(
        user.uid,
        { ...profile, name: authenticatedName },
        {
          storyNarrative: extras?.storyNarrative ?? storyResult?.narrative,
          resumeBreakEntry: extras?.resumeBreakEntry ?? resumeResult?.careerBreakEntry?.summaryLine,
        }
      );
      setWorkspaceSaveStatus("saved");
      setTimeout(() => setWorkspaceSaveStatus("idle"), 2800);
    } catch {
      setWorkspaceSaveStatus("error");
      setWorkspaceSaveError(
        "Unable to save your draft right now. Please verify your connection and try again."
      );
    } finally {
      setIsSavingWorkspace(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1C1917]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isSampleLoaded={isSampleLoaded}
        onLoadSample={handleLoadSampleProfile}
        isCoachOpen={isCoachOpen}
        onToggleCoach={() => setIsCoachOpen((prev) => !prev)}
        user={user}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenHelpCenter={() => setIsHelpCenterOpen(true)}
      />

      {/* Welcome Toast on Sign-In / Sign-Up */}
      <AnimatePresence>
        {welcomeToast && (
          <motion.div
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-20 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-[12px] border border-[#1B4332]/25 bg-white px-4 py-3 text-sm font-semibold text-[#1C1917] shadow-lg sm:right-6"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
            <span>{welcomeToast}</span>
            <button
              type="button"
              onClick={() => setWelcomeToast(null)}
              aria-label="Dismiss welcome notification"
              className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#52525B] hover:bg-[#FAF8F5] hover:text-[#1C1917]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <main
        className={`flex-1 transition-[padding] duration-200 ease-out ${
          isCoachOpen ? "sm:pr-[420px]" : ""
        }`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {activeTab === "overview" && (
              <OverviewView
                onNavigate={setActiveTab}
                onOpenCoach={() => setIsCoachOpen(true)}
                isCoachOpen={isCoachOpen}
                isCalloutDismissed={isCoachCalloutDismissed}
                onDismissCallout={() => setIsCoachCalloutDismissed(true)}
              />
            )}

            {activeTab === "story" && (
              <StoryBuilderView
                profile={profile}
                onChangeProfile={handleProfilePatch}
                onLoadSample={handleLoadSampleProfile}
                result={storyResult}
                onResult={setStoryResult}
                user={user}
                onSaveWorkspace={handleSaveWorkspace}
                isSavingWorkspace={isSavingWorkspace}
                workspaceSaveStatus={workspaceSaveStatus}
                workspaceSaveError={workspaceSaveError}
              />
            )}

            {activeTab === "resume" && (
              <ResumeOptimizerView
                profile={profile}
                onChangeProfile={handleProfilePatch}
                onLoadSample={handleLoadSampleProfile}
                result={resumeResult}
                onResult={setResumeResult}
                user={user}
                onSaveWorkspace={handleSaveWorkspace}
                isSavingWorkspace={isSavingWorkspace}
                workspaceSaveStatus={workspaceSaveStatus}
                workspaceSaveError={workspaceSaveError}
              />
            )}

            {activeTab === "returnships" && (
              <ReturnshipsPrepView
                profile={profile}
                onChangeProfile={handleProfilePatch}
                onLoadSample={handleLoadSampleProfile}
                questions={interviewQuestions}
                onQuestions={setInterviewQuestions}
                onAskCoachQuestion={handleAskCoachQuestion}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer
        className={`mt-12 border-t border-[#E5E2DC] bg-[#FAF8F5] pt-7 pb-12 transition-[padding] duration-200 ${
          isCoachOpen ? "sm:pr-[420px]" : ""
        }`}
      >
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-3 px-4 text-xs text-[#52525B] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <p className="leading-relaxed">
            ReEntry AI · Career Return Assistant for Women in India · Zero personal data stored ·
            Responsible AI
          </p>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <button
              type="button"
              onClick={() => setIsHelpCenterOpen(true)}
              className="font-semibold text-[#1B4332] underline decoration-[#1B4332]/30 underline-offset-4 transition-colors hover:text-[#122E22] hover:decoration-[#1B4332]"
            >
              Help Center
            </button>
            <span aria-hidden="true" className="text-[#D6D2C9]">
              ·
            </span>
            <a
              href="mailto:reentryai.support@gmail.com"
              className="transition-colors hover:text-[#1C1917]"
            >
              Support:{" "}
              <span className="font-medium text-[#1C1917]">reentryai.support@gmail.com</span>
            </a>
          </div>
        </div>
      </footer>

      <ReEntryCoachDrawer
        isOpen={isCoachOpen}
        onClose={() => setIsCoachOpen(false)}
        profile={profile}
        queuedPrompt={queuedCoachPrompt}
        onConsumeQueuedPrompt={() => setQueuedCoachPrompt(null)}
        user={user}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        user={user}
        initialError={redirectAuthError}
        onClearInitialError={() => setRedirectAuthError(null)}
      />

      <HelpCenterModal
        isOpen={isHelpCenterOpen}
        onClose={() => setIsHelpCenterOpen(false)}
        user={user}
      />
    </div>
  );
}
