import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  HelpCircle,
  Mail,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import type { User } from "firebase/auth";

interface HelpCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
}

const SUPPORT_EMAIL = "reentryai.support@gmail.com";

type SupportTopic = "General Inquiry" | "Technical Issue" | "Returnship Listing";

const FAQS: Array<{ id: string; question: string; answer: string }> = [
  {
    id: "responsible-ai",
    question: "How does ReEntry AI's Responsible AI approach work?",
    answer:
      "ReEntry AI strictly organizes, clarifies, and reframes only the facts, responsibilities, and credentials you explicitly share. It never fabricates metrics, job titles, employers, or skills—and uses bracketed placeholders whenever a real number has not yet been provided.",
  },
  {
    id: "privacy-storage",
    question: "What is the difference between Guest Mode and Cloud Save?",
    answer:
      "In Guest Mode, Story Builder and Resume Optimizer drafts remain strictly in your current browser session with zero personal data stored on our servers. When you choose to sign in via Firebase Authentication, you can save drafts privately to your own Firestore workspace, and you gain access to personalized ReEntry Coach guidance.",
  },
  {
    id: "returnship-eligibility",
    question: "How does Indian returnship eligibility typically work?",
    answer:
      "Most structured Indian returnships—such as Tata SCIP (6+ months break), Amazon Rekindle (12+ months), IBM Tech Re-Entry (1+ year), Accenture Career Reboot (1+ year), ThoughtWorks Vapasi (1.5+ years), and Goldman Sachs Returnship (2+ years)—welcome women returning from caregiving, relocation, or health sabbaticals. Always confirm current cohort windows on each company's official portal.",
  },
];

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({ isOpen, onClose, user }) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string>("responsible-ai");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<SupportTopic>("General Inquiry");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationNote, setConfirmationNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (user) {
      setName((prev) => prev || user.displayName?.trim() || "");
      setEmail((prev) => prev || user.email?.trim() || "");
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, user, onClose]);

  if (!isOpen) return null;

  const handleCopySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard fallback ignored if restricted
    }
  };

  const buildMailtoHref = (
    senderName: string,
    senderEmail: string,
    selectedTopic: SupportTopic,
    bodyMessage: string
  ) => {
    const subject = encodeURIComponent(`[ReEntry AI Support · ${selectedTopic}] from ${senderName}`);
    const body = encodeURIComponent(
      `Name: ${senderName}\nReply Email: ${senderEmail}\nTopic: ${selectedTopic}\n\nMessage:\n${bodyMessage}`
    );
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setConfirmationNote(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setSubmitError("Please fill in your name, email address, and message before sending.");
      return;
    }

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);
    if (!emailValid) {
      setSubmitError("Please enter a valid email address so our support team can reply.");
      return;
    }

    const web3FormsKey = (import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined)?.trim();

    setIsSubmitting(true);
    try {
      if (web3FormsKey) {
        const res = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            access_key: web3FormsKey,
            subject: `[ReEntry AI Support · ${topic}] from ${trimmedName}`,
            from_name: trimmedName,
            email: trimmedEmail,
            topic,
            message: trimmedMessage,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || data?.success === false) {
          throw new Error("Web3Forms submission unavailable");
        }

        setConfirmationNote(
          `Your ${topic.toLowerCase()} message has been sent to ${SUPPORT_EMAIL}. We will reply to ${trimmedEmail} soon.`
        );
        setMessage("");
        return;
      }

      // Direct pre-filled email draft to reentryai.support@gmail.com
      const mailtoHref = buildMailtoHref(trimmedName, trimmedEmail, topic, trimmedMessage);
      const anchor = document.createElement("a");
      anchor.href = mailtoHref;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setConfirmationNote(
        `Your pre-filled email draft to ${SUPPORT_EMAIL} has been prepared in your mail client. If no mail app opened, email ${SUPPORT_EMAIL} directly above.`
      );
      setMessage("");
    } catch {
      const mailtoHref = buildMailtoHref(trimmedName, trimmedEmail, topic, trimmedMessage);
      const anchor = document.createElement("a");
      anchor.href = mailtoHref;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      setConfirmationNote(
        `Your pre-filled email draft to ${SUPPORT_EMAIL} is ready in your mail app.`
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-center-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[12px] border border-[#E5E2DC] bg-[#FAF8F5] p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E2DC] pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E9F2EE] text-[#1B4332]">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[#1B4332]">Help Center &amp; Support</div>
              <h2
                id="help-center-title"
                className="mt-0.5 font-editorial text-2xl font-semibold text-[#1C1917]"
              >
                How can we help your career return?
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Help Center"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#52525B] transition-colors hover:bg-white hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Official Support Email Card */}
        <div className="mt-5 flex flex-col justify-between gap-3 rounded-[12px] border border-[#1B4332]/20 bg-white p-4 sm:flex-row sm:items-center sm:p-5">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">Official Support Email</p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="mt-0.5 inline-block text-base font-semibold text-[#1C1917] underline decoration-[#E5E2DC] underline-offset-4 hover:text-[#1B4332] hover:decoration-[#1B4332]"
            >
              {SUPPORT_EMAIL}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopySupportEmail()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-1.5 text-xs font-semibold text-[#1C1917] transition-colors hover:border-[#1B4332]/40 hover:bg-white"
            >
              {copiedEmail ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" />
                  <span className="text-[#166534]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#1B4332]" />
                  <span>Copy Email</span>
                </>
              )}
            </button>

            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#1B4332] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#122E22]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Email Directly</span>
            </a>
          </div>
        </div>

        {/* Concise FAQs */}
        <section aria-labelledby="faq-heading" className="mt-6 space-y-2.5">
          <h3 id="faq-heading" className="font-editorial text-lg font-semibold text-[#1C1917]">
            Frequently Asked Questions
          </h3>

          <div className="space-y-2">
            {FAQS.map((faq) => {
              const isOpenFaq = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="rounded-[12px] border border-[#E5E2DC] bg-white transition-colors"
                >
                  <button
                    type="button"
                    aria-expanded={isOpenFaq}
                    onClick={() => setOpenFaqId(isOpenFaq ? "" : faq.id)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-[#1C1917] hover:text-[#1B4332]"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#52525B] transition-transform duration-150 ${
                        isOpenFaq ? "rotate-180 text-[#1B4332]" : ""
                      }`}
                    />
                  </button>
                  {isOpenFaq && (
                    <div className="border-t border-[#E5E2DC] px-4 py-3 text-xs leading-relaxed text-[#52525B]">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Contact Support Form */}
        <section
          aria-labelledby="contact-support-heading"
          className="mt-6 rounded-[12px] border border-[#E5E2DC] bg-white p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E5E2DC] pb-3">
            <div>
              <h3
                id="contact-support-heading"
                className="font-editorial text-lg font-semibold text-[#1C1917]"
              >
                Contact Support
              </h3>
              <p className="text-xs text-[#52525B]">
                Send a question, report a technical issue, or suggest an Indian returnship listing.
              </p>
            </div>
            <ShieldCheck className="hidden h-5 w-5 shrink-0 text-[#1B4332] sm:block" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3.5">
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="support-name" className="block text-xs font-semibold text-[#1C1917]">
                  Name <span className="text-[#1B4332]">*</span>
                </label>
                <input
                  id="support-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="support-email" className="block text-xs font-semibold text-[#1C1917]">
                  Email <span className="text-[#1B4332]">*</span>
                </label>
                <input
                  id="support-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="support-topic" className="block text-xs font-semibold text-[#1C1917]">
                Topic
              </label>
              <select
                id="support-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as SupportTopic)}
                className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Technical Issue">Technical Issue</option>
                <option value="Returnship Listing">Returnship Listing</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="support-message" className="block text-xs font-semibold text-[#1C1917]">
                Message <span className="text-[#1B4332]">*</span>
              </label>
              <textarea
                id="support-message"
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share how we can help..."
                className="w-full rounded-[10px] border border-[#E5E2DC] bg-[#FAF8F5] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#71717A] focus:border-[#1B4332] focus:bg-white focus:outline-none"
              />
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-[10px] border border-[#DC2626]/25 bg-[#FEF2F2] p-3 text-xs text-[#991B1B]"
              >
                {submitError}
              </div>
            )}

            {confirmationNote && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-[10px] border border-[#16A34A]/25 bg-[#F0FDF4] p-3 text-xs leading-relaxed text-[#166534]"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{confirmationNote}</span>
              </div>
            )}

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-[#1B4332] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#122E22] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                <span>{isSubmitting ? "Sending..." : "Send to Support"}</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};
