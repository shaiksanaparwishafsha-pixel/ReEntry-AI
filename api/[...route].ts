import express from "express";
import { GoogleGenAI } from "@google/genai";

const app = express();
app.use(express.json());

const MODELS = ["gemini-3.8-flash", "gemini-3.1-flash-lite", "gemini-3.8-pro"];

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

    let lastErr: any = null;
    for (const model of MODELS) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            maxOutputTokens: 600,
          },
        });

        const narrative = (response.text ?? "").trim();
        if (narrative) {
          return res.status(200).json({ narrative, text: narrative, story: narrative });
        }
      } catch (err: any) {
        lastErr = err;
        console.warn(`Model ${model} failed:`, err?.message || err);
      }
    }

    return res.status(503).json({
      error: lastErr?.message || "All models are temporarily busy. Please retry in a few seconds.",
    });
  } catch (err: any) {
    console.error("Story builder error:", err);
    return res.status(500).json({ error: err?.message || "Failed to generate narrative." });
  }
});

export default app;
