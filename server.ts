import dotenv from "dotenv";
dotenv.config();

import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";
const CHAT_PRIMARY_MODEL = "gemini-3.1-flash-lite";
const CHAT_FALLBACK_MODEL = "gemini-4-hydrogen";

const RESPONSIBLE_AI_SYSTEM_INSTRUCTION = `You are ReEntry AI, a warm, dignified, honest, and practical career assistant for women returning to work after a career break in India.

STRICT RESPONSIBLE AI POLICY (MANDATORY):
1. NEVER invent, fabricate, or exaggerate work experience, job titles, companies, dates, metrics, certifications, or credentials.
2. ONLY reorganize, reframe, clarify, and polish facts explicitly provided by the user.
3. If the user has not provided numbers or metrics, do NOT invent percentages, revenue figures, or team sizes. If helpful, use bracketed placeholders like [X%] or invite the user to insert their own verified number.
4. Keep the tone warm, executive, grounded, and respectful—never patronizing or apologetic about a career break.
5. Contextualize guidance thoughtfully for the Indian corporate, startup, and returnship hiring ecosystem (e.g., LinkedIn India, Naukri, returnship programs like Tata SCIP, Amazon Rekindle, IBM Tech Re-Entry, Accenture Career Reboot, ThoughtWorks Vapasi, Goldman Sachs Returnship).
6. NEVER invent or use placeholder or dummy persona names (such as "Ananya" or "Ananya Sharma") when addressing the user. Address the user only by their real authenticated name if provided, or politely without any name.`;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientHighDemandError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  return (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded") ||
    lower.includes("429") ||
    lower.includes("resource_exhausted") ||
    lower.includes("econnreset") ||
    lower.includes("etimedout")
  );
}

function formatErrorResponse(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage.includes("GEMINI_API_KEY")) {
    return {
      status: 500,
      message: "Gemini API key is not configured. Please check Settings > Secrets.",
    };
  }
  if (
    rawMessage.includes("403") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    rawMessage.includes("API_KEY_INVALID")
  ) {
    return {
      status: 403,
      message: "API access denied or invalid key. Please verify your API key in Settings > Secrets.",
    };
  }
  if (isTransientHighDemandError(err)) {
    return {
      status: 503,
      message: "ReEntry Coach is momentarily busy—please click Retry in a few seconds.",
    };
  }

  // Never surface raw JSON error payloads to the client
  if (rawMessage.trim().startsWith("{") || rawMessage.includes('"error"')) {
    return {
      status: 503,
      message: "The AI service is momentarily busy—please click Retry in a few seconds.",
    };
  }

  return {
    status: 500,
    message: "Something went wrong while reaching the AI service. Please try again shortly.",
  };
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
): Promise<string> {
  const attempts: Array<{ model: string; useThinkingLow: boolean; delayMs: number }> = [
    { model: PRIMARY_MODEL, useThinkingLow: true, delayMs: 0 },
    { model: PRIMARY_MODEL, useThinkingLow: true, delayMs: 450 },
    { model: FALLBACK_MODEL, useThinkingLow: false, delayMs: 650 },
  ];

  let lastErr: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          ...(attempt.useThinkingLow
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
        },
      });
      const rawText = (response.text ?? "").trim();
      if (rawText) {
        return rawText;
      }
      lastErr = new Error("Empty model response");
    } catch (err) {
      lastErr = err;
      if (!isTransientHighDemandError(err)) {
        throw err;
      }
    }
  }
  throw lastErr;
}

const app = express();

async function startServer() {
  app.use(express.json({ limit: "1mb" }));

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Streaming ReEntry Coach Chat (Stateless SSE with ultra-fast primary + fallback)
  app.post("/api/chat", async (req, res) => {
    try {
      const { messages, profileContext, userName } = req.body as {
        messages?: Array<{ role: "user" | "model"; text: string }>;
        profileContext?: string;
        userName?: string;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: "Please provide at least one message." });
        return;
      }

      const ai = getGeminiClient();

      const sanitizedUserName =
        typeof userName === "string"
          ? userName.replace(/[\r\n]+/g, " ").trim().slice(0, 100)
          : "";

      const identityInstruction = sanitizedUserName
        ? `\n\nAUTHENTICATED USER NAME: "${sanitizedUserName}". When addressing the user by name, use strictly their real authenticated name ("${sanitizedUserName}" or their first name). NEVER invent or substitute any other name.`
        : `\n\nAUTHENTICATED USER NAME: Not provided. Address the user politely without inventing or assuming any name.`;

      const contextBlock = profileContext?.trim()
        ? `\n\nCURRENT USER WORKSPACE CONTEXT (Provided by user in this browser session — do not invent anything beyond this):\n${profileContext.trim()}`
        : "";

      const contents = messages.map((m) => ({
        role: m.role === "model" ? "model" : "user",
        parts: [{ text: String(m.text ?? "").slice(0, 8000) }],
      }));

      const systemInstruction = `${RESPONSIBLE_AI_SYSTEM_INSTRUCTION}${identityInstruction}${contextBlock}

EXPERTISE & FORMATTING RULES FOR REENTRY COACH:
- Specialize in Indian corporate returnships (Tata SCIP, Amazon Rekindle, IBM Tech Re-Entry, Accenture Career Reboot, ThoughtWorks Vapasi, Goldman Sachs Returnship), LinkedIn gap framing, ATS resume positioning, and interview confidence.
- Format EVERY reply cleanly with:
  1. A short 1–2 sentence direct takeaway with **bold key phrasing**.
  2. Scannable bullet points ("- **Point:** crisp actionable advice") — never write walls of unformatted text.
  3. Keep replies concise, executive, and under 220 words unless the user requests an in-depth script.`;

      const attempts: Array<{ model: string; delayMs: number }> = [
        { model: CHAT_PRIMARY_MODEL, delayMs: 0 },
        { model: CHAT_PRIMARY_MODEL, delayMs: 350 },
        { model: CHAT_FALLBACK_MODEL, delayMs: 550 },
      ];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache, no-transform");
      res.setHeader("Connection", "keep-alive");

      let streamedAnyText = false;
      let lastErr: unknown;

      for (const attempt of attempts) {
        if (attempt.delayMs > 0) {
          await sleep(attempt.delayMs);
        }

        try {
          const stream = await ai.models.generateContentStream({
            model: attempt.model,
            contents,
            config: {
              systemInstruction,
            },
          });

          for await (const chunk of stream) {
            const text = chunk.text;
            if (text) {
              streamedAnyText = true;
              res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
          }

          if (streamedAnyText) {
            res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
            res.end();
            return;
          }
          lastErr = new Error("Empty stream response");
        } catch (err) {
          lastErr = err;
          // Only retry/fallback if we haven't already sent text chunks to the client
          if (streamedAnyText || !isTransientHighDemandError(err)) {
            throw err;
          }
        }
      }

      throw lastErr;
    } catch (err) {
      const { status, message } = formatErrorResponse(err);
      if (!res.headersSent) {
        res.status(status).json({ error: message });
      } else {
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        res.end();
      }
    }
  });

  // 2. Story Builder: Career-Break Narrative & Transferable Skills
  app.post("/api/story-builder", async (req, res) => {
    try {
      const { breakDuration, breakReason, activitiesAndSkills, targetRole } = req.body as {
        breakDuration?: string;
        breakReason?: string;
        activitiesAndSkills?: string;
        targetRole?: string;
      };

      if (!breakDuration?.trim() || !breakReason?.trim() || !targetRole?.trim()) {
        res.status(400).json({
          error: "Please fill in Break Duration, Break Reason, and Target Role.",
        });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Create a dignified, executive Career-Break Narrative and map transferable skills strictly from the user's provided details.

User Inputs:
- Break Duration: ${breakDuration.trim()}
- Break Reason: ${breakReason.trim()}
- Activities / Learning / Responsibilities During Break: ${activitiesAndSkills?.trim() || "Not specified — focus strictly on readiness and prior continuity without inventing break projects."}
- Target Role: ${targetRole.trim()}

Instructions:
1. Write "narrative": a polished, first-person 2-paragraph narrative suitable for a LinkedIn "About" section, cover letter, or recruiter conversation. Frame the break matter-of-factly and confidently, connecting real activities provided by the user to readiness for ${targetRole.trim()}.
2. Write "shortSummary": a crisp 2-sentence spoken intro for interviews.
3. Extract 3 to 5 "transferableSkills" grounded ONLY in the activities/reason provided by the user.
4. Provide an "honestyNote": briefly state that all wording is anchored strictly to user-provided facts and suggest one concrete real detail (if any) they might optionally add.`;

      const rawText = await generateContentWithFallback(ai, {
        contents: prompt,
        systemInstruction: RESPONSIBLE_AI_SYSTEM_INSTRUCTION,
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
      });

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: "The narrative response could not be formatted cleanly. Please click Generate again.",
        });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorResponse(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Resume Optimizer: Skills-First Rewrite, 1-line Career Break Entry & ATS Checklist
  app.post("/api/resume-optimizer", async (req, res) => {
    try {
      const { resumeBullets, targetJobDescription, breakDuration, breakReason } = req.body as {
        resumeBullets?: string;
        targetJobDescription?: string;
        breakDuration?: string;
        breakReason?: string;
      };

      if (!resumeBullets?.trim()) {
        res.status(400).json({ error: "Please paste your existing resume bullet points first." });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Optimize the user's existing resume bullets into a Skills-First format without inventing any metrics, tools, titles, or employers.

User's Existing Resume Bullets:
${resumeBullets.trim()}

Career Break Context:
- Duration: ${breakDuration?.trim() || "Career break (duration not specified)"}
- Reason: ${breakReason?.trim() || "Personal / family caregiving sabbatical"}

Target Job Description (Optional):
${targetJobDescription?.trim() || "Not provided — optimize for clarity, active leadership verbs, and ATS scannability."}

Instructions:
1. "skillsFirstBullets": Rewrite each bullet point into strong, action-led, skills-first phrasing. Preserve every factual detail honestly; do NOT invent numbers or tools not in the original text. Include the original line, the rewritten bullet, and a short 2-3 word "focusArea" label (e.g., "Process Governance", "Stakeholder Alignment").
2. "careerBreakEntry": Generate a confident, clean 1-line resume entry acknowledging the break without over-explaining ("roleTitle" e.g. "Planned Career Sabbatical — Caregiving & Upskilling", "timelineLabel", and a crisp 1-sentence "summaryLine").
3. "atsChecklist": Evaluate 5 practical ATS readiness checks based strictly on the pasted resume text (status: "pass" or "improve", with specific, honest "guidance").
4. "keywordAlignment": If a Target Job Description was provided, extract 5-7 core domain skills/keywords from the JD and accurately mark whether each appears in the pasted resume ("presentInResume": true/false). If no JD was provided, return an empty array.`;

      const rawText = await generateContentWithFallback(ai, {
        contents: prompt,
        systemInstruction: RESPONSIBLE_AI_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            skillsFirstBullets: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  rewritten: { type: Type.STRING },
                  focusArea: { type: Type.STRING },
                },
                required: ["original", "rewritten", "focusArea"],
              },
            },
            careerBreakEntry: {
              type: Type.OBJECT,
              properties: {
                roleTitle: { type: Type.STRING },
                timelineLabel: { type: Type.STRING },
                summaryLine: { type: Type.STRING },
              },
              required: ["roleTitle", "timelineLabel", "summaryLine"],
            },
            atsChecklist: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  item: { type: Type.STRING },
                  status: { type: Type.STRING },
                  guidance: { type: Type.STRING },
                },
                required: ["item", "status", "guidance"],
              },
            },
            keywordAlignment: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  keyword: { type: Type.STRING },
                  presentInResume: { type: Type.BOOLEAN },
                },
                required: ["keyword", "presentInResume"],
              },
            },
          },
          required: ["skillsFirstBullets", "careerBreakEntry", "atsChecklist", "keywordAlignment"],
        },
      });

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: "Could not format the resume analysis cleanly. Please click Optimize Resume again.",
        });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorResponse(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Gap-Interview Question Generator
  app.post("/api/interview-questions", async (req, res) => {
    try {
      const { targetRole, breakDuration, breakReason, backgroundSummary } = req.body as {
        targetRole?: string;
        breakDuration?: string;
        breakReason?: string;
        backgroundSummary?: string;
      };

      if (!targetRole?.trim()) {
        res.status(400).json({ error: "Please specify your target role to generate interview questions." });
        return;
      }

      const ai = getGeminiClient();

      const prompt = `Generate 4 realistic, thoughtful interview questions commonly asked in India during returnship and lateral hiring loops for women returning after a career break.

Candidate Context:
- Target Role: ${targetRole.trim()}
- Break Duration: ${breakDuration?.trim() || "Not specified"}
- Break Reason: ${breakReason?.trim() || "Not specified"}
- Prior Background & Break Activities: ${backgroundSummary?.trim() || "Not specified"}

Instructions:
Generate 4 distinct questions covering:
1. Addressing the career break directly with calm authority
2. Demonstrating current domain readiness for ${targetRole.trim()}
3. Applying prior experience + transferable judgment to day-one challenges
4. Work cadence, availability, and stakeholder collaboration post-return

For each question return:
- "category": short 2-3 word label
- "question": the exact interviewer question
- "whyInterviewersAsk": candid, respectful explanation of the interviewer's underlying concern
- "structuredApproach": 3 concise bullet steps for answering without over-apologizing
- "sampleFraming": a grounded, honest response template anchored strictly to the candidate context provided (using [bracketed placeholders] for anything not provided).`;

      const rawText = await generateContentWithFallback(ai, {
        contents: prompt,
        systemInstruction: RESPONSIBLE_AI_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  question: { type: Type.STRING },
                  whyInterviewersAsk: { type: Type.STRING },
                  structuredApproach: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  sampleFraming: { type: Type.STRING },
                },
                required: [
                  "category",
                  "question",
                  "whyInterviewersAsk",
                  "structuredApproach",
                  "sampleFraming",
                ],
              },
            },
          },
          required: ["questions"],
        },
      });

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({
          error: "Could not format the interview questions cleanly. Please try again.",
        });
        return;
      }

      res.json(parsed);
    } catch (err) {
      const { status, message } = formatErrorResponse(err);
      res.status(status).json({ error: message });
    }
  });

  // Vite middleware in dev, static serving in production
  if (process.env.NODE_ENV === "production") {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

 if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`ReEntry AI server running at http://0.0.0.0:${PORT}`);
    });
  }
}

export default app;

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });
}
