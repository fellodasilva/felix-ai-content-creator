
import http from "node:http";
import { GoogleGenerativeAI } from "@google/generative-ai";
import admin from "firebase-admin";

const PORT = process.env.PORT || 3000;
const FRONTEND_URL = "https://felix-ai-content-creator.onrender.com";
const TRIAL_DURATION = 24 * 60 * 60 * 1000;

let firebaseReady = false;
let db = null;

function getGeminiKey() {
  return typeof process.env.GEMINI_API_KEY === "string"
    ? process.env.GEMINI_API_KEY.trim()
    : "";
}

function getFirebaseAccount() {
  return typeof process.env.FIREBASE_SERVICE_ACCOUNT === "string"
    ? process.env.FIREBASE_SERVICE_ACCOUNT.trim()
    : "";
}

// FIREBASE ADMIN INITIALIZATION
try {
  const rawAccount = getFirebaseAccount();

  if (!rawAccount) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is missing or empty.");
  }

  const serviceAccount = JSON.parse(rawAccount);

  if (!serviceAccount.project_id || !serviceAccount.private_key ||
      !serviceAccount.client_email) {
    throw new Error("Firebase service account JSON is incomplete.");
  }

  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  }

  db = admin.firestore();
  firebaseReady = true;

  console.log("Firebase Admin connected successfully.");
} catch (error) {
  console.error("Firebase Admin setup error:", error.message);
}

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8"
  });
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

  try {
    return JSON.parse(body);
  } catch {
    throw new Error("INVALID_JSON");
  }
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
  const userRef = db.collection("users").doc(user.uid);

  return await db.runTransaction(async transaction => {
    const snapshot = await transaction.get(userRef);

    if (!snapshot.exists) {
      const now = Date.now();
      const trialEnd = now + TRIAL_DURATION;

      transaction.set(userRef, {
        email: user.email || "",
        trialStartedAt: admin.firestore.Timestamp.fromMillis(now),
        trialEndsAt: admin.firestore.Timestamp.fromMillis(trialEnd),
        subscriptionStatus: "trial",
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });

      return {
        allowed: true,
        trialEndsAt: trialEnd,
        trialStarted: true
      };
    }

    const account = snapshot.data();

    if (account.subscriptionStatus === "active") {
      return {
        allowed: true,
        subscription: true
      };
    }

    const trialEnd = account.trialEndsAt?.toMillis();

    if (!trialEnd || Date.now() >= trialEnd) {
      return {
        allowed: false,
        reason: "TRIAL_EXPIRED"
      };
    }

    return {
      allowed: true,
      trialEndsAt: trialEnd,
      trialStarted: false
    };
  });
}

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;

  if (origin === FRONTEND_URL) {
    res.setHeader("Access-Control-Allow-Origin", FRONTEND_URL);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, OPTIONS"
  );
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  // HEALTH CHECK
  if (req.method === "GET" && req.url === "/health") {
    return send(res, 200, {
      success: true,
      status: "online",
      app: "FELIX AI CONTENT CREATOR",
      firebase: firebaseReady,
      firebaseEnvPresent: Boolean(getFirebaseAccount()),
      firebaseEnvLength: getFirebaseAccount().length,
      firebaseEnvNames: Object.keys(process.env).filter(
        key => /FIREBASE/i.test(key)
      ),
      geminiConfigured: Boolean(getGeminiKey())
    });
  }

  // AI CONTENT GENERATION
  if (req.method === "POST" && req.url === "/api/generate") {
    try {
      if (!firebaseReady || !db) {
        return send(res, 503, {
          success: false,
          error: "Authentication service is not configured."
        });
      }

      const geminiKey = getGeminiKey();

      if (!geminiKey) {
        return send(res, 503, {
          success: false,
          error: "AI service is not configured."
        });
      }

      const user = await verifyUser(req);
      const trial = await checkTrial(user);

      if (!trial.allowed) {
        return send(res, 403, {
          success: false,
          code: "TRIAL_EXPIRED",
          error: "Your 24-hour free trial has ended. Subscription payments are not yet available."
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

      const genAI = new GoogleGenerativeAI(geminiKey);

      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash"
      });

      const instruction = `
You are FELIX AI CONTENT CREATOR,
a professional multilingual content creation assistant.

Write the entire response in this selected language:
${language || "English"}

Use natural, fluent and grammatically correct language.
Do not switch to English unless English is selected.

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
      console.error("AI generation error:", {
        message: error.message,
        code: error.code || null
      });

      if (
        error.message === "UNAUTHORIZED" ||
        error.code === "auth/argument-error" ||
        error.code === "auth/id-token-expired"
      ) {
        return send(res, 401, {
          success: false,
          error: "Please log in again."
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

      if (error.message === "INVALID_JSON") {
        return send(res, 400, {
          success: false,
          error: "Invalid request format."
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
  console.log(
    "FELIX AI CONTENT CREATOR backend running on port " + PORT
  );

  console.log("ENV DIAGNOSTIC:", {
    firebaseNames: Object.keys(process.env).filter(
      key => /FIREBASE/i.test(key)
    ),
    firebasePresent: Boolean(getFirebaseAccount()),
    firebaseLength: getFirebaseAccount().length,
    geminiPresent: Boolean(getGeminiKey())
  });
});
