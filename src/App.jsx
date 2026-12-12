
import React, { useState, useRef, useEffect } from "react";
import "./style.css";
import { auth } from "./firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  onAuthStateChanged,
  signOut,
  reload
} from "firebase/auth";

const API_URL = "https://felix-ai-content-backend.onrender.com";

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState("signup");
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");

  const [activeTab, setActiveTab] = useState("content");
  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState("English");
  const [contentType, setContentType] = useState("Social Media Post");
  const [tone, setTone] = useState("Professional");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [posterTitle, setPosterTitle] = useState("YOUR BIG IDEA");
  const [posterText, setPosterText] = useState("Add your message here and make it stand out.");
  const [businessName, setBusinessName] = useState("YOUR BUSINESS NAME");
  const [posterColor, setPosterColor] = useState("#123c78");
  const [posterSize, setPosterSize] = useState("square");
  const posterRef = useRef(null);

  const [platform, setPlatform] = useState("Instagram");
  const [captionTopic, setCaptionTopic] = useState("");
  const [captionTone, setCaptionTone] = useState("Engaging");
  const [captionLanguage, setCaptionLanguage] = useState("English");
  const [captionResult, setCaptionResult] = useState("");
  const [captionLoading, setCaptionLoading] = useState(false);
  const [captionError, setCaptionError] = useState("");

  const [businessType, setBusinessType] = useState("");
  const [businessStyle, setBusinessStyle] = useState("Modern");
  const [businessLanguage, setBusinessLanguage] = useState("English");
  const [businessResult, setBusinessResult] = useState("");
  const [businessLoading, setBusinessLoading] = useState(false);
  const [businessError, setBusinessError] = useState("");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser);
      setAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  async function handleSignup(e) {
    e.preventDefault();
    setAuthError("");
    setAuthMessage("");

    if (password.length < 6) {
      setAuthError("Password must contain at least 6 characters.");
      return;
    }

    try {
      const result = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await sendEmailVerification(result.user);

      setAuthMessage(
        "Account created! Check your email and click the verification link. Then return here and log in."
      );

      await signOut(auth);
      setAuthMode("login");
      setPassword("");
    } catch (err) {
      setAuthError(err.message || "Account creation failed.");
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setAuthError("");
    setAuthMessage("");

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await reload(result.user);

      if (!result.user.emailVerified) {
        setAuthMessage(
          "Your email is not verified yet. Open the verification email, click its link, then return and refresh your login."
        );
        await signOut(auth);
        return;
      }

      setUser(auth.currentUser);
      setPassword("");
    } catch (err) {
      setAuthError(err.message || "Login failed.");
    }
  }

  async function resendVerification() {
    setAuthError("");
    setAuthMessage("");

    try {
      const result = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      await sendEmailVerification(result.user);
      setAuthMessage("A new verification email has been sent.");
      await signOut(auth);
    } catch (err) {
      setAuthError(
        "Please log in with your email and password first, then try again."
      );
    }
  }

  async function handleLogout() {
    await signOut(auth);
    setUser(null);
    setAuthMessage("");
    setAuthError("");
  }

  async function callAI(request, selectedLanguage, selectedType, selectedTone) {
    const currentUser = auth.currentUser;

    if (!currentUser || !currentUser.emailVerified) {
      throw new Error("Please log in with a verified email.");
    }

    const token = await currentUser.getIdToken(true);

    const response = await fetch(`${API_URL}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        prompt: request,
        language: selectedLanguage,
        contentType: selectedType,
        tone: selectedTone
      })
    });

    const text = await response.text();
    let data;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error("Server returned an invalid response.");
    }

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Generation failed.");
    }

    return data.content || "";
  }

  async function generateContent(e) {
    e.preventDefault();

    if (!prompt.trim()) {
      setError("Please describe the content you want to create.");
      return;
    }

    setLoading(true);
    setError("");
    setContent("");

    try {
      setContent(await callAI(prompt, language, contentType, tone));
    } catch (err) {
      setError(err.message || "Unable to connect to Felix AI.");
    } finally {
      setLoading(false);
    }
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      alert("Copied successfully!");
    } catch {
      alert("Unable to copy. Please select and copy the text.");
    }
  }

  async function generateCaption(e) {
    e.preventDefault();

    if (!captionTopic.trim()) {
      setCaptionError("Please enter a topic or describe your post.");
      return;
    }

    setCaptionLoading(true);
    setCaptionError("");
    setCaptionResult("");

    const request = `
Create a social media caption and relevant hashtags.
Platform: ${platform}
Topic: ${captionTopic}
Tone: ${captionTone}
Write an engaging platform-appropriate caption, include a call to action,
and add relevant hashtags. Do not invent facts.
`;

    try {
      setCaptionResult(
        await callAI(
          request,
          captionLanguage,
          `${platform} Caption and Hashtags`,
          captionTone
        )
      );
    } catch (err) {
      setCaptionError(err.message || "Caption generation failed.");
    } finally {
      setCaptionLoading(false);
    }
  }

  async function generateBusinessNames(e) {
    e.preventDefault();

    if (!businessType.trim()) {
      setBusinessError("Please describe your business.");
      return;
    }

    setBusinessLoading(true);
    setBusinessError("");
    setBusinessResult("");

    const request = `
Act as a professional business naming and branding assistant.

Business description: ${businessType}
Preferred brand style: ${businessStyle}

Generate 10 creative and memorable business name ideas.
For each name:
1. Give the proposed business name.
2. Explain its meaning or inspiration.
3. Suggest a short slogan.
Make names easy to pronounce and suitable for an international audience.
Do not claim that a name or domain is legally available.
Present the results clearly.
`;

    try {
      setBusinessResult(
        await callAI(
          request,
          businessLanguage,
          "Business Name and Brand Ideas",
          "Creative"
        )
      );
    } catch (err) {
      setBusinessError(err.message || "Business name generation failed.");
    } finally {
      setBusinessLoading(false);
    }
  }

  function downloadPoster() {
    const canvas = document.createElement("canvas");
    const width = 1080;
    const height = posterSize === "story" ? 1920 : 1080;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = posterColor;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255,255,255,0.10)";
    ctx.beginPath();
    ctx.arc(width * 0.85, height * 0.15, width * 0.28, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 65px Arial";
    ctx.fillText("FELIX AI", width / 2, height * 0.14);

    ctx.font = "bold 88px Arial";

    const words = posterTitle.toUpperCase().split(" ");
    let lines = [];
    let line = "";

    words.forEach(word => {
      const test = line ? line + " " + word : word;

      if (ctx.measureText(test).width > width * 0.82 && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });

    if (line) lines.push(line);

    const titleStart = height * 0.39;

    lines.slice(0, 3).forEach((item, index) => {
      ctx.fillText(item, width / 2, titleStart + index * 105);
    });

    ctx.font = "42px Arial";

    const textWords = posterText.split(" ");
    let textLines = [];
    let textLine = "";

    textWords.forEach(word => {
      const test = textLine ? textLine + " " + word : word;

      if (ctx.measureText(test).width > width * 0.78 && textLine) {
        textLines.push(textLine);
        textLine = word;
      } else {
        textLine = test;
      }
    });

    if (textLine) textLines.push(textLine);

    const textStart = titleStart + lines.slice(0, 3).length * 105 + 65;

    textLines.slice(0, 7).forEach((item, index) => {
      ctx.fillText(item, width / 2, textStart + index * 65);
    });

    ctx.font = "bold 42px Arial";
    ctx.fillText(businessName.toUpperCase(), width / 2, height * 0.88);

    ctx.font = "28px Arial";
    ctx.fillText("Created with FELIX AI", width / 2, height * 0.94);

    const link = document.createElement("a");
    link.download = "felix-ai-poster.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  if (authLoading) {
    return (
      <main className="app">
        <h2>FELIX AI</h2>
        <p>Loading your account...</p>
      </main>
    );
  }

  if (!user || !user.emailVerified) {
    return (
      <main className="app">
        <header className="header">
          <div className="brand">FELIX AI</div>
          <div className="subtitle">CONTENT CREATOR</div>
          <p>Your ideas. Your creativity. Your world.</p>
        </header>

        <section className="workspace">
          <h2>
            {authMode === "signup" ? "Create Your Account" : "Welcome Back"}
          </h2>

          <p>
            {authMode === "signup"
              ? "Create an account to start using FELIX AI CONTENT CREATOR."
              : "Log in to your FELIX AI account."}
          </p>

          <form onSubmit={authMode === "signup" ? handleSignup : handleLogin}>
            <label>Email Address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength="6"
              required
            />

            <button type="submit">
              {authMode === "signup" ? "Create Account" : "Log In"}
            </button>
          </form>

          {authError && <div className="error">{authError}</div>}
          {authMessage && <div className="result">{authMessage}</div>}

          <button
            type="button"
            onClick={() => {
              setAuthMode(authMode === "signup" ? "login" : "signup");
              setAuthError("");
              setAuthMessage("");
            }}
          >
            {authMode === "signup"
              ? "Already have an account? Log In"
              : "New here? Create Account"}
          </button>

          {authMode === "login" && (
            <button type="button" onClick={resendVerification}>
              Resend Verification Email
            </button>
          )}
        </section>

        <footer>
          BUILT BY FELIX KWINGA MULELA
          <p>FELIX AI CONTENT CREATOR © 2026</p>
        </footer>
      </main>
    );
  }

  return (
    <main className="app">
      <header className="header">
        <div className="brand">FELIX AI</div>
        <div className="subtitle">CONTENT CREATOR</div>
        <p>Turn your ideas into powerful content.</p>
        <p>Signed in: {user.email}</p>
        <button type="button" onClick={handleLogout}>Log Out</button>
      </header>

      <section className="workspace">
        <h2>Create Something Amazing</h2>

        <div className="tabs">
          <button type="button" onClick={() => setActiveTab("content")}>AI Content</button>
          <button type="button" onClick={() => setActiveTab("poster")}>Poster Maker</button>
          <button type="button" onClick={() => setActiveTab("captions")}>Captions & Hashtags</button>
          <button type="button" onClick={() => setActiveTab("business")}>Business Names</button>
        </div>

        {activeTab === "content" && (
          <>
            <form onSubmit={generateContent}>
              <label>What do you want to create?</label>
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Describe your idea here..." rows="5" />

              <label>Content Type</label>
              <select value={contentType} onChange={e => setContentType(e.target.value)}>
                <option>Social Media Post</option>
                <option>Blog Article</option>
                <option>Marketing Copy</option>
                <option>Advertisement</option>
                <option>Business Description</option>
                <option>Video Script</option>
                <option>Story</option>
                <option>Captions</option>
                <option>Email</option>
              </select>

              <label>Language</label>
              <select value={language} onChange={e => setLanguage(e.target.value)}>
                <option>English</option><option>Swahili</option><option>French</option>
                <option>Spanish</option><option>Arabic</option><option>Portuguese</option>
                <option>German</option><option>Chinese</option><option>Hindi</option>
                <option>Japanese</option>
              </select>

              <label>Tone</label>
              <select value={tone} onChange={e => setTone(e.target.value)}>
                <option>Professional</option><option>Friendly</option><option>Creative</option>
                <option>Persuasive</option><option>Informative</option><option>Funny</option>
              </select>

              <button type="submit" disabled={loading}>
                {loading ? "Creating your content..." : "Generate with Felix AI"}
              </button>
            </form>

            {error && <div className="error">{error}</div>}

            {content && (
              <section className="result">
                <h2>Your Generated Content</h2>
                <div className="resultText">{content}</div>
                <button type="button" onClick={() => copyText(content)}>Copy Content</button>
              </section>
            )}
          </>
        )}

        {activeTab === "poster" && (
          <section className="posterMaker">
            <h2>Free Poster Maker</h2>
            <p>Create and download your own promotional poster.</p>

            <label>Poster Title</label>
            <input value={posterTitle} onChange={e => setPosterTitle(e.target.value)} maxLength="70" />

            <label>Poster Message</label>
            <textarea value={posterText} onChange={e => setPosterText(e.target.value)} rows="4" maxLength="300" />

            <label>Business or Creator Name</label>
            <input value={businessName} onChange={e => setBusinessName(e.target.value)} maxLength="60" />

            <label>Background Color</label>
            <input type="color" value={posterColor} onChange={e => setPosterColor(e.target.value)} />

            <label>Poster Size</label>
            <select value={posterSize} onChange={e => setPosterSize(e.target.value)}>
              <option value="square">Square - Social Media</option>
              <option value="story">Portrait - Story</option>
            </select>

            <div ref={posterRef} className="posterPreview" style={{
              background: posterColor,
              aspectRatio: posterSize === "story" ? "9 / 16" : "1 / 1"
            }}>
              <div className="posterBrand">FELIX AI</div>
              <h1>{posterTitle || "YOUR BIG IDEA"}</h1>
              <p>{posterText}</p>
              <strong>{businessName || "YOUR BUSINESS NAME"}</strong>
              <small>Created with FELIX AI</small>
            </div>

            <button type="button" onClick={downloadPoster}>Download Poster PNG</button>
          </section>
        )}

        {activeTab === "captions" && (
          <section className="captionMaker">
            <h2>Social Media Captions & Hashtags</h2>
            <p>Create captions ready for your social media posts.</p>

            <form onSubmit={generateCaption}>
              <label>Social Media Platform</label>
              <select value={platform} onChange={e => setPlatform(e.target.value)}>
                <option>Instagram</option><option>Facebook</option><option>TikTok</option>
                <option>YouTube</option><option>WhatsApp</option>
              </select>

              <label>What is your post about?</label>
              <textarea value={captionTopic} onChange={e => setCaptionTopic(e.target.value)} placeholder="Describe your post..." rows="4" />

              <label>Language</label>
              <select value={captionLanguage} onChange={e => setCaptionLanguage(e.target.value)}>
                <option>English</option><option>Swahili</option><option>French</option>
                <option>Spanish</option><option>Arabic</option><option>Portuguese</option>
                <option>German</option><option>Chinese</option><option>Hindi</option>
                <option>Japanese</option>
              </select>

              <label>Caption Tone</label>
              <select value={captionTone} onChange={e => setCaptionTone(e.target.value)}>
                <option>Engaging</option><option>Professional</option><option>Funny</option>
                <option>Inspirational</option><option>Friendly</option><option>Persuasive</option>
              </select>

              <button type="submit" disabled={captionLoading}>
                {captionLoading ? "Creating caption..." : "Generate Caption & Hashtags"}
              </button>
            </form>

            {captionError && <div className="error">{captionError}</div>}

            {captionResult && (
              <section className="result">
                <h2>Your Caption & Hashtags</h2>
                <div className="resultText">{captionResult}</div>
                <button type="button" onClick={() => copyText(captionResult)}>Copy Caption</button>
              </section>
            )}
          </section>
        )}

        {activeTab === "business" && (
          <section className="businessMaker">
            <h2>AI Business Name Generator</h2>
            <p>Discover creative names and brand ideas for your business.</p>

            <form onSubmit={generateBusinessNames}>
              <label>Describe your business</label>
              <textarea
                value={businessType}
                onChange={e => setBusinessType(e.target.value)}
                placeholder="Example: An online fashion shop selling clothes and shoes..."
                rows="4"
              />

              <label>Brand Name Style</label>
              <select value={businessStyle} onChange={e => setBusinessStyle(e.target.value)}>
                <option>Modern</option>
                <option>Luxury</option>
                <option>Creative</option>
                <option>Simple and memorable</option>
                <option>Professional</option>
                <option>Traditional</option>
                <option>Unique and international</option>
              </select>

              <label>Language</label>
              <select value={businessLanguage} onChange={e => setBusinessLanguage(e.target.value)}>
                <option>English</option><option>Swahili</option><option>French</option>
                <option>Spanish</option><option>Arabic</option><option>Portuguese</option>
                <option>German</option><option>Chinese</option><option>Hindi</option>
                <option>Japanese</option>
              </select>

              <button type="submit" disabled={businessLoading}>
                {businessLoading ? "Creating business names..." : "Generate Business Names"}
              </button>
            </form>

            {businessError && <div className="error">{businessError}</div>}

            {businessResult && (
              <section className="result">
                <h2>Your Business Name Ideas</h2>
                <div className="resultText">{businessResult}</div>
                <button type="button" onClick={() => copyText(businessResult)}>
                  Copy Business Ideas
                </button>
              </section>
            )}
          </section>
        )}
      </section>

      <footer>
        BUILT BY FELIX KWINGA MULELA
        <p>FELIX AI CONTENT CREATOR © 2026</p>
      </footer>
    </main>
  );
}
