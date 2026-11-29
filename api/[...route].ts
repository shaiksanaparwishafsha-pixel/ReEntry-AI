import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

app.post("/api/story-builder", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is missing on the server." });
    }

    const ai = new GoogleGenAI({ apiKey });
    const prompt = [
      "Write a concise, clear, dignified career-break narrative (under 250 words) for a returning professional.",
      "Do NOT invent fake metrics, job titles, companies, dates, or credentials.",
      `Input details: ${JSON.stringify(req.body ?? {})}`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        thinkingConfig: { thinkingBudget: 0 },
        maxOutputTokens: 600,
      },
    });

    const narrative = (response.text ?? "").trim();
    if (!narrative) {
      return res.status(500).json({ error: "Empty response from model." });
    }

    return res.status(200).json({ narrative, text: narrative, story: narrative });
  } catch (err: any) {
    console.error("Story builder error:", err);
    return res.status(500).json({ error: err?.message || "Failed to generate narrative." });
  }
});

export default app;
