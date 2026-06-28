import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";
// @ts-ignore
import pdfParse from "pdf-parse";
import mammoth from "mammoth";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "10mb" }));
  
  const upload = multer({ storage: multer.memoryStorage() });

  // API Routes
  app.post("/api/extract-text", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file provided" });
      }
      const buffer = req.file.buffer;
      const originalname = req.file.originalname.toLowerCase();

      let text = "";
      if (originalname.endsWith(".pdf")) {
        const data = await pdfParse(buffer);
        text = data.text;
      } else if (originalname.endsWith(".docx")) {
        const data = await mammoth.extractRawText({ buffer });
        text = data.value;
      } else if (originalname.endsWith(".txt")) {
        text = buffer.toString("utf-8");
      } else {
        return res.status(400).json({ error: "Unsupported file type. Use .txt, .pdf, or .docx" });
      }

      res.json({ text });
    } catch (error) {
      console.error("Error extracting text:", error);
      res.status(500).json({ error: "Failed to extract text from file" });
    }
  });

  app.post("/api/analyze-claims", async (req, res) => {
    try {
      const { manuscriptText, sections, outputLanguage } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing" });
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      const prompt = `
        Analyze the following scientific manuscript sections for strong claims.
        Identify claims related to novelty, performance, methodology, clinical utility, generalization, reproducibility, or comparisons.
        Particularly look for phrases like "we show", "we demonstrate", "significantly outperforms", "state-of-the-art", "demostramos", "supera".
        
        Output Language: ${outputLanguage === 'es' ? 'Spanish' : 'English'}. The \`reason\` field MUST be in this language. DO NOT translate the JSON keys, they must remain exactly as shown below.
        Return a JSON array of objects with this exact structure:
        [
          {
            "id": "claim_1",
            "text": "The exact sentence containing the claim",
            "sectionId": "The ID of the section provided",
            "claimType": "novelty" | "performance" | "methodological" | "clinical" | "generalization" | "reproducibility" | "comparison" | "ai_use" | "other",
            "strength": "low" | "medium" | "high",
            "risk": "low" | "medium" | "high",
            "reason": "Brief explanation of why this is a claim and its risk level"
          }
        ]

        Sections to analyze:
        ${JSON.stringify(sections)}
      `;

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      let claims = [];
      try {
        const cleanedText = (response.text || "[]").replace(/```(?:json)?\s*/g, '').replace(/\s*```/g, '').trim();
        claims = JSON.parse(cleanedText);
      } catch (e) {
        console.error("Failed to parse LLM response:", e, "Raw text:", response.text);
      }
      
      res.json({ claims });
    } catch (error) {
      console.error("Error analyzing claims:", error);
      res.status(500).json({ error: "Failed to analyze claims" });
    }
  });

  app.post("/api/generate-slides", async (req, res) => {
    try {
      const { text, tone, audience, durationMinutes, outputLanguage } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing" });
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      const prompt = `
        You are an expert at creating academic and professional presentations.
        Convert the following text into a structured slide deck draft.
        The presentation tone should be: ${tone || 'academic'}.
        The audience is: ${audience || 'general'}.
        Target duration: ${durationMinutes || 10} minutes.
        Output Language: ${outputLanguage === 'es' ? 'Spanish' : 'English'}. The generated presentation content (titles, bullets, notes) MUST be in this language.

        Return a JSON object with this exact structure:
        {
          "title": "Presentation Title",
          "audience": "...",
          "durationMinutes": 10,
          "slides": [
            {
              "id": "slide_1",
              "title": "Slide Title",
              "subtitle": "Optional subtitle",
              "bullets": ["Point 1", "Point 2"],
              "speakerNotes": "What the speaker should say",
              "visualSuggestion": "Idea for a chart or image",
              "slideType": "title" | "motivation" | "problem" | "method" | "architecture" | "experiment" | "result" | "chart" | "limitation" | "conclusion" | "backup"
            }
          ]
        }

        Input text:
        ${text}
      `;

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const deck = JSON.parse(response.text || "{}");
      res.json({ deck });
    } catch (error) {
      console.error("Error generating slides:", error);
      res.status(500).json({ error: "Failed to generate slides" });
    }
  });

  app.post("/api/suggest-chart", async (req, res) => {
    try {
      const { data, headers, contextText, outputLanguage } = req.body;
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing" });
      }

      const ai = new GoogleGenAI({ apiKey });
      const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

      const prompt = `
        You are a data visualization expert. I have parsed a tabular dataset.
        Headers: ${JSON.stringify(headers)}
        Sample Data: ${JSON.stringify(data.slice(0, 5))}
        ${contextText ? `Additional Context from user:\n${contextText}\n` : ''}

        Suggest the best academic chart configuration for this data, taking into account any additional context provided.
        Output Language: ${outputLanguage === 'es' ? 'Spanish' : 'English'}. All textual recommendations, warnings, captions, and titles MUST be in this language.
        Return a JSON object with this structure:
        {
          "chartType": "bar" | "line" | "scatter",
          "title": "A good title for the chart",
          "xKey": "Column name for X axis (if applicable)",
          "yKey": "Column name for Y axis (if applicable)",
          "groupKey": "Column name for grouping (if applicable)",
          "caption": "An academic caption explaining the chart",
          "warnings": ["Warning about missing data, non-numeric columns, or if this chart type isn't perfect"],
          "recommendationReason": "Explain why this specific chart type is best for the provided data",
          "generalAdvice": "Give brief advice on when to use bar, line, and scatter charts in academic contexts"
        }
      `;

      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const suggestion = JSON.parse(response.text || "{}");
      res.json({ suggestion });
    } catch (error) {
      console.error("Error suggesting chart:", error);
      res.status(500).json({ error: "Failed to suggest chart" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
