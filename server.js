
const express = require("express");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("FELIX AI CONTENT CREATOR is running!");
});

app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    app: "FELIX AI CONTENT CREATOR",
    status: "online"
  });
});

app.post("/api/generate", async (req, res) => {
  try {
    const { prompt, language, contentType, tone } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: "AI service is not configured."
      });
    }

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter a content description."
      });
    }

    if (prompt.length > 5000) {
      return res.status(400).json({
        success: false,
        error: "Your prompt is too long."
      });
    }

    const genAI = new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    );

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash"
    });

    const instruction = `
You are FELIX AI CONTENT CREATOR,
a professional multilingual creative assistant.

Create original, useful and high-quality content.

Content type: ${contentType || "General content"}
Language: ${language || "English"}
Tone: ${tone || "Professional"}

User request:
${prompt.trim()}

Return the finished content clearly formatted.
`;

    const result = await model.generateContent(instruction);
    const text = result.response.text();

    return res.json({
      success: true,
      content: text
    });

  } catch (error) {
    console.error("Generation error:", error.message);

    return res.status(500).json({
      success: false,
      error: "Content generation failed. Please try again."
    });
  }
});

app.listen(PORT, () => {
  console.log(`FELIX AI running on port ${PORT}`);
});
