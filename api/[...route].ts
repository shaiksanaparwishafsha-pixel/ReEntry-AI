import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

function buildFastResponse(body: any, aiText?: string) {
  const duration = body?.breakDuration || body?.duration || "a planned career break";
  const reason = body?.breakReason || body?.reason || "full-time caregiving and family responsibilities";
  const activities =
    body?.activities ||
    body?.skills ||
    "multi-stakeholder coordination, budgeting, and continuous skill development";
  const role = body?.targetRole || body?.role || "a leadership and operations role";

  const linkedinAbout =
    aiText ||
    `Returning to ${role} following ${duration} dedicated to ${reason}. During this period, I led ${activities}—building sharpened prioritization, operational rigor, and end-to-end ownership.`;

  const recruiterPitch = `Over ${duration}, I stepped away for ${reason} while actively managing ${activities}. I am now transitioning back into ${role} with strong execution discipline and immediate readiness.`;

  const coverLetterParagraph = `During my ${duration} career break for ${reason}, I consistently applied structured planning and coordination across ${activities}. These transferable capabilities directly prepare me to deliver reliable outcomes as a ${role}.`;

  const narrative = `${linkedinAbout}\n\n${recruiterPitch}\n\n${coverLetterParagraph}`;

  return {
    narrative,
    text: narrative,
    story: narrative,
    linkedinAbout,
    recruiterPitch,
    coverLetterParagraph,
    summary: linkedinAbout,
  };
}

app.post("/api/story-builder", async (req, res) => {
  const body = req.body ?? {};
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(200).json(buildFastResponse(body));
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      "Write a concise, clear, dignified career-break narrative (under 180 words) for a returning professional.",
      "Do NOT invent fake metrics, job titles, companies, dates, or credentials.",
      `Input details: ${JSON.stringify(body)}`,
    ].join("\n");

    // Hard 4-second cap so the browser NEVER hits its fetch timeout
    const aiPromise = ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 350,
      },
    });

    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 4000)
    );

    const response = await Promise.race([aiPromise, timeoutPromise]);
    const aiText = response && "text" in response ? (response.text ?? "").trim() : "";

    return res.status(200).json(buildFastResponse(body, aiText || undefined));
  } catch {
    return res.status(200).json(buildFastResponse(body));
  }
});

export default app;
