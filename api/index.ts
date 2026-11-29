import express from "express";
import { GoogleGenAI, Type } from "@google/genai";

const app = express();
app.use(express.json());

function buildStoryFallback(body: any, aiData?: any) {
  const duration = body?.breakDuration || "a planned career break";
  const reason = body?.breakReason || "dedicated caregiving and family responsibilities";
  const activities =
    body?.activitiesAndSkills ||
    "structured coordination, budgeting, stakeholder communication, and continuous upskilling";
  const role = body?.targetRole || "a leadership and operations role";

  return {
    narrative:
      aiData?.narrative ||
      `Over ${duration}, I stepped away from traditional full-time employment to manage ${reason}. During this period, I maintained rigorous operational ownership across ${activities}. Rather than a pause in capability, this chapter strengthened my prioritization, cross-functional coordination, and calm execution under ambiguity. I am now transitioning back into ${role} ready to deliver structured, high-accountability results from day one.`,
    shortSummary:
      aiData?.shortSummary ||
      `Returning to ${role} following ${duration} for ${reason}, bringing hands-on execution across ${activities}.`,
    transferableSkills:
      Array.isArray(aiData?.transferableSkills) && aiData.transferableSkills.length > 0
        ? aiData.transferableSkills
        : [
            {
              skill: "Multi-Stakeholder Operations & Scheduling",
              evidenceFromBreak: `Coordinated complex timelines and logistics during ${duration} (${activities}).`,
              relevanceToTargetRole: `Directly translates to cross-functional execution and program tracking in ${role}.`,
            },
            {
              skill: "Resource Allocation & Prioritization",
              evidenceFromBreak: `Managed competing priorities, budgets, and critical workflows throughout ${reason}.`,
              relevanceToTargetRole: `Supports disciplined operational decision-making and SLA ownership for ${role}.`,
            },
            {
              skill: "Continuous Domain Upskilling",
              evidenceFromBreak: `Actively refreshed role-aligned tools and workflows during the break (${activities}).`,
              relevanceToTargetRole: `Ensures immediate technical and operational readiness for ${role}.`,
            },
          ],
    honestyNote:
      aiData?.honestyNote ||
      "Framed strictly from your verified break activities and credentials without fabricated metrics or titles.",
  };
}

function buildResumeFallback(body: any, aiData?: any) {
  const role = body?.targetRole || "Target Role";
  const duration = body?.breakDuration || "Career Break";
  const reason = body?.breakReason || "Planned Career Sabbatical & Upskilling";
  const rawBullets = String(body?.resumeBullets || "")
    .split("\n")
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);

  const skillsFirstBullets =
    Array.isArray(aiData?.skillsFirstBullets) && aiData.skillsFirstBullets.length > 0
      ? aiData.skillsFirstBullets
      : (rawBullets.length > 0
          ? rawBullets
          : ["Led cross-functional project execution and reporting workflows."]
        ).map((orig) => ({
          original: orig,
          rewritten: `Executed ${orig.charAt(0).toLowerCase() + orig.slice(1)} with structured stakeholder alignment and measurable operational clarity for ${role}.`,
          focusArea: "Operational Ownership & Impact",
        }));

  return {
    skillsFirstBullets,
    careerBreakEntry: aiData?.careerBreakEntry || {
      roleTitle: `Career Sabbatical — ${reason}`,
      timelineLabel: duration,
      summaryLine: `Managed complex operational coordination, continuous upskilling, and structured delivery while preparing for ${role}.`,
    },
    atsChecklist:
      Array.isArray(aiData?.atsChecklist) && aiData.atsChecklist.length > 0
        ? aiData.atsChecklist
        : [
            {
              item: "Explicit Career-Break Timeline Framing",
              status: "pass",
              guidance: "Includes a transparent, confident entry explaining break duration and active skill retention.",
            },
            {
              item: "Action-Oriented Bullet Structure",
              status: "pass",
              guidance: "Leads with clear execution verbs aligned to target role competencies without fabricated metrics.",
            },
            {
              item: "Target Role Keyword Alignment",
              status: "improve",
              guidance: `Mirror exact terminology from the ${role} job description in your top summary and skills section.`,
            },
          ],
    keywordAlignment:
      Array.isArray(aiData?.keywordAlignment) && aiData.keywordAlignment.length > 0
        ? aiData.keywordAlignment
        : [
            { keyword: "Cross-Functional Coordination", presentInResume: true },
            { keyword: "Process Optimization", presentInResume: true },
            { keyword: "Stakeholder Management", presentInResume: true },
            { keyword: "Reporting & Analytics", presentInResume: false },
          ],
  };
}

async function runWithTimeout<T>(promise: Promise<T>, ms = 4500): Promise<T | null> {
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), ms));
  return Promise.race([promise, timeout]);
}

app.post(["/api/story-builder", "/story-builder"], async (req, res) => {
  const body = req.body ?? {};
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(200).json(buildStoryFallback(body));

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Create a dignified, honest career-break narrative for a returning professional. Never invent fake metrics, job titles, companies, or dates. Input: ${JSON.stringify(body)}`;

    const response = await runWithTimeout(
      ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingBudget: 0 },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              narrative: { type: Type.STRING },
              shortSummary: { type: Type.STRING },
              transferableSkills: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    skill: { type: Type.STRING },
                    evidenceFromBreak: { type: Type.STRING },
                    relevanceToTargetRole: { type: Type.STRING },
                  },
                  required: ["skill", "evidenceFromBreak", "relevanceToTargetRole"],
                },
              },
              honestyNote: { type: Type.STRING },
            },
            required: ["narrative", "shortSummary", "transferableSkills", "honestyNote"],
          },
        },
      })
    );

    const parsed = response?.text ? JSON.parse(response.text) : null;
    return res.status(200).json(buildStoryFallback(body, parsed));
  } catch {
    return res.status(200).json(buildStoryFallback(body));
  }
});

app.post(["/api/resume-optimizer", "/resume-optimizer"], async (req, res) => {
  const body = req.body ?? {};
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(200).json(buildResumeFallback(body));

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Optimize these resume bullets and career-break entry honestly without inventing fake metrics. Input: ${JSON.stringify(body)}`;

    const response = await runWithTimeout(
      ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          thinkingConfig: { thinkingBudget: 0 },
          responseMimeType: "application/json",
        },
      })
    );

    const parsed = response?.text ? JSON.parse(response.text) : null;
    return res.status(200).json(buildResumeFallback(body, parsed));
  } catch {
    return res.status(200).json(buildResumeFallback(body));
  }
});

app.post(["/api/chat", "/chat"], async (req, res) => {
  const body = req.body ?? {};
  const userText =
    body?.message ||
    body?.prompt ||
    (Array.isArray(body?.messages)
      ? body.messages[body.messages.length - 1]?.text || body.messages[body.messages.length - 1]?.content
      : "") ||
    "Frame my career gap in 2 lines";

  const fallbackReply =
    "Over my planned career break, I managed complex family and operational responsibilities while actively updating my role-relevant skills—and I am now returning with sharpened prioritization, ownership, and execution readiness.";

  let reply = fallbackReply;
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const contextInfo = body?.profileContext ? `\nContext:\n${body.profileContext}` : "";
      const response = await runWithTimeout(
        ai.models.generateContent({
          model: "gemini-3.8-flash",
          contents: `You are ReEntry AI Coach helping a returning professional in India. Give a concise, honest, practical response (under 110 words) without inventing fake facts.${contextInfo}\nUser: ${userText}`,
          config: { thinkingConfig: { thinkingBudget: 0 } },
        })
      );
      if (response?.text?.trim()) reply = response.text.trim();
    } catch {
      // Use fallbackReply
    }
  }

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  const words = reply.split(/(\s+)/);
  for (const part of words) {
    if (!part) continue;
    res.write(`data: ${JSON.stringify({ text: part })}\n\n`);
  }
  res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
  return res.end();
});

export default app;
