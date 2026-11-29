import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

function buildFallbackNarrative(body: any): string {
  const duration = body?.breakDuration || body?.duration || "a planned career break";
  const reason = body?.breakReason || body?.reason || "dedicated family and personal responsibilities";
  const activities =
    body?.activities ||
    body?.skills ||
    "structured household operations, stakeholder coordination, and continuous skill development";
  const role = body?.targetRole || body?.role || "a leadership and operations role";

  return [
    `**Executive Career-Break Narrative (${role})**`,
    ``,
    `Over ${duration}, I stepped away from traditional full-time employment to manage ${reason}. Far from a pause in execution, this period required continuous operational ownership—spanning ${activities}.`,
    ``,
    `**Transferable Value for ${role}:**`,
    `• **Structured Execution & Coordination:** Applied rigorous scheduling, resource allocation, and multi-stakeholder communication under high-accountability conditions.`,
    `• **Domain Readiness:** Maintained active analytical, project management, and problem-solving readiness tailored for ${role}.`,
    ``,
    `I am now returning to full-time impact with sharpened prioritization, resilience, and end-to-end ownership ready to contribute immediately as a ${role}.`,
  ].join("\n");
}

app.post("/api/story-builder", async (req, res) => {
  const body = req.body ?? {};
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const narrative = buildFallbackNarrative(body);
      return res.status(200).json({ narrative, text: narrative, story: narrative });
    }

    const ai = new GoogleGenAI({ apiKey });

    // Dynamically discover models actually available on this API key
    const candidateModels: string[] = ["gemini-3.8-flash"];
    try {
      const pager = await ai.models.list();
      for await (const m of pager) {
        const name = (m.name || "").replace(/^models\//, "");
        if (
          name.includes("gemini") &&
          !name.includes("embedding") &&
          !name.includes("imagen") &&
          !name.includes("veo") &&
          !candidateModels.includes(name)
        ) {
          candidateModels.push(name);
        }
      }
    } catch {
      // Ignore list error and try default candidate
    }

    const prompt = [
      "Write a concise, clear, dignified career-break narrative (under 220 words) for a returning professional.",
      "Do NOT invent fake metrics, job titles, companies, dates, or credentials.",
      `Input details: ${JSON.stringify(body)}`,
    ].join("\n");

    for (const model of candidateModels.slice(0, 4)) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            maxOutputTokens: 500,
          },
        });

        const narrative = (response.text ?? "").trim();
        if (narrative) {
          return res.status(200).json({ narrative, text: narrative, story: narrative });
        }
      } catch {
        // Try next available model on this key
      }
    }

    // Guaranteed clean response even during temporary Google API 503 spikes
    const fallback = buildFallbackNarrative(body);
    return res.status(200).json({ narrative: fallback, text: fallback, story: fallback });
  } catch {
    const fallback = buildFallbackNarrative(body);
    return res.status(200).json({ narrative: fallback, text: fallback, story: fallback });
  }
});

export default app;
