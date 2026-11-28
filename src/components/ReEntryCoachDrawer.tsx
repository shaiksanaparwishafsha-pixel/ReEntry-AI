import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Check,
  Copy,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import type { User } from "firebase/auth";
import { formatCapitalizedEmailPrefix, signInWithGooglePopup } from "../firebase";
import { extractAuthErrorDetails, type FormattedAuthError } from "./AuthModal";
import { ChatMessage, UserProfileDraft } from "../types";

interface ReEntryCoachDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfileDraft;
  queuedPrompt: string | null;
  onConsumeQueuedPrompt: () => void;
  user: User | null;
  onOpenAuthModal: () => void;
}

const QUICK_ACTION_CHIPS = [
  "Frame my career gap in 2 lines",
  "Which Indian returnship fits me?",
  "How to answer 'Why the gap?'",
  "Audit my LinkedIn headline",
];

function getAuthenticatedNames(user: User | null): { fullName: string; firstName: string } {
  if (!user) return { fullName: "", firstName: "" };
  const display = user.displayName?.trim() || "";
  if (display) {
    return {
      fullName: display,
      firstName: display.split(/\s+/)[0] || display,
    };
  }
  const capitalizedPrefix = user.email ? formatCapitalizedEmailPrefix(user.email) : "";
  return {
    fullName: capitalizedPrefix,
    firstName: capitalizedPrefix,
  };
}

function createWelcomeMessage(firstName: string): ChatMessage {
  const greeting = firstName
    ? `**Welcome to ReEntry Coach, ${firstName}.**`
    : "**Welcome to ReEntry Coach.**";
  return {
    id: "welcome",
    role: "model",
    text: `${greeting} I can help you frame your career break, match your background to Indian returnship programs, and sharpen your LinkedIn or resume positioning.\n- **Responsible AI:** I never invent experience, titles, or metrics.\n- **Actionable Guidance:** Ask anything below or pick a quick prompt to begin.`,
  };
}

const BUSY_MESSAGE = "ReEntry Coach is momentarily busy—please click Retry in a few seconds.";

function sanitizeClientError(raw: unknown): string {
  const str = raw instanceof Error ? raw.message : String(raw ?? "");
  const trimmed = str.trim();
  if (
    !trimmed ||
    trimmed.startsWith("{") ||
    trimmed.includes('"error"') ||
    trimmed.includes("503") ||
    trimmed.toLowerCase().includes("unavailable") ||
    trimmed.toLowerCase().includes("high demand")
  ) {
    return BUSY_MESSAGE;
  }
  return trimmed;
}

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#1C1917]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const FormattedCoachMessage: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);

  return (
    <div className="space-y-2">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return null;

        const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1B4332]"
              />
              <span className="leading-relaxed">{renderInlineBold(bulletMatch[1])}</span>
            </div>
          );
        }

        const numberedMatch = line.match(/^(\d+\.)\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="shrink-0 font-semibold text-[#1B4332] tabular-nums">
                {numberedMatch[1]}
              </span>
              <span className="leading-relaxed">{renderInlineBold(numberedMatch[2])}</span>
            </div>
          );
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
};

export const ReEntryCoachDrawer: React.FC<ReEntryCoachDrawerProps> = ({
  isOpen,
  onClose,
  profile,
  queuedPrompt,
  onConsumeQueuedPrompt,
  user,
  onOpenAuthModal,
}) => {
  const { fullName: realFullName, firstName: realFirstName } = getAuthenticatedNames(user);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(realFirstName),
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [authLockError, setAuthLockError] = useState<FormattedAuthError | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [failedPrompt, setFailedPrompt] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setMessages((prev) => {
      const rest = prev.filter((m) => m.id !== "welcome");
      return [createWelcomeMessage(realFirstName), ...rest];
    });
    if (!user) {
      setError(null);
      setFailedPrompt(null);
      setAuthLockError(null);
    }
  }, [user?.uid, realFirstName, user]);

  useEffect(() => {
    if (isOpen && user) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, error]);

  // Build workspace context strictly without any dummy or form-override persona name
  const buildProfileContext = (): string => {
    const parts: string[] = [];
    if (profile.targetRole) parts.push(`Target Role: ${profile.targetRole}`);
    if (profile.breakDuration) parts.push(`Break Duration: ${profile.breakDuration}`);
    if (profile.breakReason) parts.push(`Break Reason: ${profile.breakReason}`);
    if (profile.activitiesAndSkills)
      parts.push(`Break Activities & Learning: ${profile.activitiesAndSkills}`);
    if (profile.resumeBullets) parts.push(`Resume Bullets:\n${profile.resumeBullets}`);
    if (profile.targetJobDescription)
      parts.push(`Target Job Description:\n${profile.targetJobDescription}`);
    return parts.join("\n");
  };

  const runChatStream = async (
    historyForRequest: Array<{ role: "user" | "model"; text: string }>,
    assistantMsgId: string,
    originalUserPrompt: string
  ) => {
    setIsStreaming(true);
    setError(null);
    setFailedPrompt(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: historyForRequest,
          profileContext: buildProfileContext(),
          userName: realFullName,
        }),
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(sanitizeClientError(errData?.error));
        }
        throw new Error(BUSY_MESSAGE);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming is unavailable in this browser.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const dataLine = line.split("\n").find((l) => l.startsWith("data: "));
          if (!dataLine) continue;

          const payloadStr = dataLine.slice(6).trim();
          if (!payloadStr) continue;

          let payload: { text?: string; done?: boolean; error?: string };
          try {
            payload = JSON.parse(payloadStr);
          } catch {
            continue;
          }

          if (payload.error) {
            throw new Error(sanitizeClientError(payload.error));
          }

          if (payload.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId ? { ...m, text: m.text + payload.text } : m
              )
            );
          }
        }
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false } : m))
      );
    } catch (err) {
      setError(sanitizeClientError(err));
      setFailedPrompt(originalUserPrompt);
      setMessages((prev) => prev.filter((m) => m.id !== assistantMsgId || m.text.length > 0));
    } finally {
      setIsStreaming(false);
    }
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!user || !trimmed || isStreaming) return;

    setInput("");

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const assistantMsgId = `model-${Date.now()}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: "model",
      text: "",
      isStreaming: true,
    };

    const conversationHistory = [...messages, userMsg]
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    await runChatStream(conversationHistory, assistantMsgId, trimmed);
  };

  const handleRetry = async () => {
    if (!user || !failedPrompt || isStreaming) return;

    const assistantMsgId = `model-${Date.now()}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: "model",
      text: "",
      isStreaming: true,
    };

    const conversationHistory = messages
      .filter((m) => m.id !== "welcome")
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, placeholderAssistant]);
    await runChatStream(conversationHistory, assistantMsgId, failedPrompt);
  };

  useEffect(() => {
    if (isOpen && user && queuedPrompt && !isStreaming) {
      const promptToSend = queuedPrompt;
      onConsumeQueuedPrompt();
      void sendMessage(promptToSend);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user, queuedPrompt]);

  const handleClearChat = () => {
    if (!user || isStreaming) return;
    setMessages([createWelcomeMessage(realFirstName)]);
    setError(null);
    setFailedPrompt(null);
  };

  const handleCopyAdvice = async (text: string, id: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 2000);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  const handleGoogleUnlock = async () => {
    setAuthLockError(null);
    setIsSigningInGoogle(true);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthLockError(extractAuthErrorDetails(err));
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (user) {
        void sendMessage(input);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <aside
      aria-label="ReEntry Coach AI Assistant"
      className="fixed right-3 bottom-3 left-3 z-40 flex h-[78vh] flex-col overflow-hidden rounded-[12px] border border-[#E5E2DC] bg-white shadow-xl sm:top-[65px] sm:right-0 sm:bottom-0 sm:left-auto sm:h-auto sm:w-[420px] sm:rounded-none sm:border-t-0 sm:border-r-0 sm:border-b-0 sm:border-l sm:shadow-lg"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#E5E2DC] bg-[#FAF8F5] px-4 py-3.5">
        <div>
          <h2 className="font-editorial text-lg font-semibold text-[#1C1917]">ReEntry Coach</h2>
          <p className="text-xs text-[#52525B]">Indian returnships · LinkedIn &amp; ATS guidance</p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleClearChat}
            disabled={!user || isStreaming}
            className="inline-flex items-center gap-1 rounded-[8px] border border-[#E5E2DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#52525B] transition-colors hover:text-[#1C1917] disabled:cursor-not-allowed disabled:opacity-45"
            title="Clear chat history"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Clear Chat</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ReEntry Coach"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[#52525B] transition-colors hover:bg-[#E5E2DC]/50 hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Responsible AI Note */}
      <div className="flex items-center gap-2 border-b border-[#E5E2DC] bg-[#E9F2EE]/60 px-4 py-2 text-[11px] text-[#1B4332]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
        <span>Never fabricates experience or metrics. Refines only facts you share.</span>
      </div>

      {/* Authenticated Active Context Banner */}
      {user && (
        <div className="border-b border-[#E5E2DC] bg-white px-4 py-2 text-[11px] text-[#52525B]">
          <span>
            Signed in as:{" "}
            <span className="font-semibold text-[#1C1917]">
              {realFullName || user.email || "Authenticated User"}
            </span>
          </span>
          {(profile.targetRole || profile.breakDuration) && (
            <span className="text-[#52525B]">
              {" · "}
              {[profile.targetRole, profile.breakDuration].filter(Boolean).join(" · ")}
            </span>
          )}
        </div>
      )}

      {/* Body: Editorial Auth Lock Screen OR Chat Stream */}
      {!user ? (
        <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-6 py-8 text-center">
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E2DC] bg-[#FAF8F5] p-6">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#E9F2EE] text-[#1B4332]">
              <Lock className="h-5 w-5" />
            </div>

            <h3 className="mt-4 font-editorial text-xl font-semibold text-[#1C1917]">
              Sign in to unlock ReEntry Coach
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-[#52525B]">
              Connect your account to get personalized, honest career-return guidance grounded in
              your real profile.
            </p>

            {authLockError && (
              <div
                role="alert"
                className="mt-4 space-y-1 rounded-[8px] border border-[#DC2626]/25 bg-[#FEF2F2] p-2.5 text-left text-[11px] leading-relaxed text-[#991B1B]"
              >
                <p className="font-semibold">{authLockError.hint}</p>
                <p className="font-mono text-[10px] break-all text-[#7F1D1D]">
                  {authLockError.code}: {authLockError.message}
                </p>
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={() => void handleGoogleUnlock()}
                disabled={isSigningInGoogle}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#122E22] disabled:opacity-60"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#FFFFFF"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#E9F2EE"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#DCECE5"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#FFFFFF"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span>{isSigningInGoogle ? "Signing in..." : "Sign in with Google"}</span>
              </button>

              <button
                type="button"
                onClick={onOpenAuthModal}
                disabled={isSigningInGoogle}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#E5E2DC] bg-white px-4 py-2 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#1B4332]/40 hover:bg-[#FAF8F5] disabled:opacity-60"
              >
                <Mail className="h-3.5 w-3.5 text-[#1B4332]" />
                <span>Sign in with Email</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.map((msg) => {
            const isUser = msg.role === "user";
            const showCopyAdvice =
              !isUser && msg.id !== "welcome" && !msg.isStreaming && msg.text.trim();

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-[12px] px-3.5 py-2.5 text-sm ${
                    isUser
                      ? "bg-[#1B4332] text-white whitespace-pre-wrap"
                      : "border border-[#E5E2DC] bg-[#FAF8F5] text-[#1C1917]"
                  }`}
                >
                  {isUser ? (
                    msg.text
                  ) : msg.text ? (
                    <FormattedCoachMessage text={msg.text} />
                  ) : (
                    <span className="text-xs text-[#52525B]">Drafting advice...</span>
                  )}
                </div>

                {showCopyAdvice && (
                  <button
                    type="button"
                    onClick={() => void handleCopyAdvice(msg.text, msg.id)}
                    className="mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold text-[#52525B] transition-colors hover:bg-[#FAF8F5] hover:text-[#1B4332]"
                  >
                    {copiedMsgId === msg.id ? (
                      <>
                        <Check className="h-3 w-3 text-[#16A34A]" />
                        <span className="text-[#166534]">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Advice</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            );
          })}

          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-[10px] border border-[#B45309]/25 bg-[#FFFBEB] p-3 text-xs text-[#92400E]"
            >
              <span className="leading-relaxed">{error}</span>
              {failedPrompt && (
                <button
                  type="button"
                  onClick={() => void handleRetry()}
                  disabled={isStreaming}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#B45309]/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FEF3C7] disabled:opacity-50"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Quick-Action Chips & Input Area (strictly disabled until authenticated) */}
      <div className="border-t border-[#E5E2DC] bg-white p-3">
        <div className="mb-2.5 flex gap-1.5 overflow-x-auto pb-1">
          {QUICK_ACTION_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={!user || isStreaming}
              onClick={() => void sendMessage(chip)}
              className="shrink-0 rounded-full border border-[#1B4332]/20 bg-[#E9F2EE] px-3 py-1 text-[11px] font-medium whitespace-nowrap text-[#1B4332] transition-colors hover:border-[#1B4332]/45 hover:bg-[#DCECE5] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {chip}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (user) {
              void sendMessage(input);
            }
          }}
        >
          <div
            className={`flex items-end gap-2 rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] p-2 ${
              user ? "focus-within:border-[#1B4332] focus-within:bg-white" : "opacity-60"
            }`}
          >
            <textarea
              ref={inputRef}
              rows={2}
              disabled={!user}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                user
                  ? "Ask about explaining your gap, LinkedIn edits, or returnships..."
                  : "Sign in above to unlock ReEntry Coach..."
              }
              className="max-h-28 flex-1 resize-none bg-transparent px-1.5 py-1 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:outline-none disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={!user || !input.trim() || isStreaming}
              aria-label="Send message"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#1B4332] text-white transition-colors hover:bg-[#122E22] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </aside>
  );
};
