
import http from "node:http";
import { GoogleGenerativeAI } from "@google/generative-ai";
import admin from "firebase-admin";

const PORT = process.env.PORT || 3000;

let firebaseReady = false;

try {
  const serviceAccount = JSON.parse(
    process.env.FIREBASE_SERVICE_ACCOUNT
  );

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  firebaseReady = true;
  console.log("Firebase Admin connected.");
} catch (error) {
  console.error("Firebase Admin setup error:", error.message);
}

const db = () => admin.firestore();

function send(res, status, data) {
  res.writeHead(status);
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  let body = "";

  for await (const chunk of req) {
    body += chunk.toString();

    if (Buffer.byteLength(body) > 100000) {
      throw new Error("REQUEST_TOO_LARGE");
    }
  }

  return JSON.parse(body);
}

async function verifyUser(req) {
  const authorization = req.headers.authorization || "";

  if (!authorization.startsWith("Bearer ")) {
    throw new Error("UNAUTHORIZED");
  }

  const token = authorization.substring(7);
  const decoded = await admin.auth().verifyIdToken(token);
  const user = await admin.auth().getUser(decoded.uid);

  if (!user.emailVerified) {
    throw new Error("EMAIL_NOT_VERIFIED");
  }

  return user;
}

async function checkTrial(user) {
  const userRef = db().collection("users").doc(user.uid);
  const snapshot = await userRef.get();

  if (!snapshot.exists) {
    const now = Date.now();
    const trialEnd = now + 24 * 60 * 60 * 1000;

    await userRef.create({
      email: user.email || "",
      trialStartedAt: admin.firestore.Timestamp.fromMillis(now),
      trialEndsAt: admin.firestore.Timestamp.fromMillis(trialEnd),
      subscriptionStatus: "trial"
    });

    return {
      allowed: true,
      trialEndsAt: trialEnd
    };
  }

  const account = snapshot.data();

  if (account.subscriptionStatus === "active") {
    return { allowed: true, subscription: true };
  }

  const trialEnd = account.trialEndsAt?.toMillis();

  if (!trialEnd || Date.now() >= trialEnd) {
    return { allowed: false };
  }

  return {
    allowed: true,
    trialEndsAt: trialEnd
  };
}

const server = http.createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/health") {
    return send(res, 200, {
      success: true,
      status: "online",
      app: "FELIX AI CONTENT CREATOR",
      firebase: firebaseReady
    });
  }

  if (req.method === "POST" && req.url === "/api/generate") {
    try {
      if (!firebaseReady) {
        return send(res, 503, {
          success: false,
          error: "Authentication service is not configured."
        });
      }

      const user = await verifyUser(req);
      const trial = await checkTrial(user);

      if (!trial.allowed) {
        return send(res, 403, {
          success: false,
          error: "Your 24-hour free trial has ended. Please subscribe to continue."
        });
      }

      const data = await readBody(req);
      const { prompt, language, contentType, tone } = data;

      if (
        typeof prompt !== "string" ||
        !prompt.trim() ||
        prompt.length > 5000
      ) {
        return send(res, 400, {
          success: false,
          error: "Please provide a valid prompt (maximum 5000 characters)."
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        return send(res, 503, {
          success: false,
          error: "AI service is not configured."
        });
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

      return send(res, 200, {
        success: true,
        content,
        trial
      });

    } catch (error) {
      console.error("AI generation error:", error);

      if (error.message === "UNAUTHORIZED") {
        return send(res, 401, {
          success: false,
          error: "Please log in to continue."
        });
      }

      if (error.message === "EMAIL_NOT_VERIFIED") {
        return send(res, 403, {
          success: false,
          error: "Please verify your email before using AI tools."
        });
      }

      if (error.message === "REQUEST_TOO_LARGE") {
        return send(res, 413, {
          success: false,
          error: "Request too large."
        });
      }

      return send(res, 500, {
        success: false,
        error: "Content generation failed. Please try again."
      });
    }
  }

  return send(res, 404, {
    success: false,
    error: "Not found."
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`FELIX AI backend running on port ${PORT}`);
});
