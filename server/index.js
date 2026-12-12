
import http from "node:http";
import { GoogleGenerativeAI } from "@google/generative-ai";

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      success: true,
      status: "online",
      app: "FELIX AI CONTENT CREATOR"
    }));
  }

  if (req.method === "POST" && req.url === "/api/generate") {
    let body = "";

    try {
      for await (const chunk of req) {
        body += chunk.toString();

        if (Buffer.byteLength(body) > 100000) {
          res.writeHead(413);
          return res.end(JSON.stringify({
            success: false,
            error: "Request too large."
          }));
        }
      }

      const data = JSON.parse(body);
      const { prompt, language, contentType, tone } = data;

      if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        prompt.length > 5000
      ) {
        res.writeHead(400);
        return res.end(JSON.stringify({
          success: false,
          error: "Please provide a valid prompt (maximum 5000 characters)."
        }));
      }

      if (!process.env.GEMINI_API_KEY) {
        res.writeHead(503);
        return res.end(JSON.stringify({
          success: false,
          error: "AI service is not configured."
        }));
      }

      const genAI = new GoogleGenerativeAI(
        process.env.GEMINI_API_KEY
      );

      const model = genAI.getGenerativeModel({
        model: "gemini-3.5-flash-lite"
      });

      const instruction = `
You are FELIX AI CONTENT CREATOR,
a professional multilingual content creation assistant.

IMPORTANT LANGUAGE RULE:
Write the entire response in this selected language:
${language || "English"}

Do not switch to English unless English is selected.
Use natural, fluent, grammatically correct language.
Use culturally appropriate expressions.
Keep names and hashtags appropriate to the selected language.

CONTENT TYPE:
${contentType || "General"}

TONE:
${tone || "Professional"}

INSTRUCTIONS:
1. Create original, high-quality content.
2. Follow the user's request carefully.
3. Make the content engaging and useful.
4. Use clear formatting and paragraphs.
5. Avoid unnecessary explanations.
6. Respect the selected content type and tone.

USER REQUEST:
${prompt.trim()}
`;

      const result = await model.generateContent(instruction);
      const content = result.response.text();

      res.writeHead(200);
      return res.end(JSON.stringify({
        success: true,
        content
      }));

    } catch (error) {
      console.error("AI generation error:", error);

      res.writeHead(500);
      return res.end(JSON.stringify({
        success: false,
        error: "Content generation failed. Please try again."
      }));
    }
  }

  res.writeHead(404);
  return res.end(JSON.stringify({
    success: false,
    error: "Not found."
  }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`FELIX AI backend running on port ${PORT}`);
});
