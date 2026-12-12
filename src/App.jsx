
import React, { useState, useRef } from "react";
import "./style.css";

const API_URL = "https://felix-ai-content-backend.onrender.com";

export default function App() {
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

  async function callAI(request, selectedLanguage, selectedType, selectedTone) {
    const response = await fetch(`${API_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      const result = await callAI(prompt, language, contentType, tone);
      setContent(result);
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

Requirements:
- Write an engaging caption suitable for the selected platform.
- Include a suitable call to action.
- Add relevant hashtags at the end.
- Do not invent facts about the user or their business.
- Make the caption ready to copy and publish.
`;

    try {
      const result = await callAI(
        request,
        captionLanguage,
        `${platform} Caption and Hashtags`,
        captionTone
      );
      setCaptionResult(result);
    } catch (err) {
      setCaptionError(err.message || "Caption generation failed.");
    } finally {
      setCaptionLoading(false);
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

  return (
    <main className="app">
      <header className="header">
        <div className="brand">FELIX AI</div>
        <div className="subtitle">CONTENT CREATOR</div>
        <p>Turn your ideas into powerful content.</p>
      </header>

      <section className="workspace">
        <h2>Create Something Amazing</h2>

        <div className="tabs">
          <button type="button" onClick={() => setActiveTab("content")}>
            AI Content
          </button>

          <button type="button" onClick={() => setActiveTab("poster")}>
            Poster Maker
          </button>

          <button type="button" onClick={() => setActiveTab("captions")}>
            Captions & Hashtags
          </button>
        </div>

        {activeTab === "content" && (
          <>
            <form onSubmit={generateContent}>
              <label>What do you want to create?</label>
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                placeholder="Describe your idea here..."
                rows="5"
              />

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
                <option>English</option>
                <option>Swahili</option>
                <option>French</option>
                <option>Spanish</option>
                <option>Arabic</option>
                <option>Portuguese</option>
                <option>German</option>
                <option>Chinese</option>
                <option>Hindi</option>
                <option>Japanese</option>
              </select>

              <label>Tone</label>
              <select value={tone} onChange={e => setTone(e.target.value)}>
                <option>Professional</option>
                <option>Friendly</option>
                <option>Creative</option>
                <option>Persuasive</option>
                <option>Informative</option>
                <option>Funny</option>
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
                <button type="button" onClick={() => copyText(content)}>
                  Copy Content
                </button>
              </section>
            )}
          </>
        )}

        {activeTab === "poster" && (
          <section className="posterMaker">
            <h2>Free Poster Maker</h2>
            <p>Create and download your own promotional poster.</p>

            <label>Poster Title</label>
            <input
              value={posterTitle}
              onChange={e => setPosterTitle(e.target.value)}
              maxLength="70"
            />

            <label>Poster Message</label>
            <textarea
              value={posterText}
              onChange={e => setPosterText(e.target.value)}
              rows="4"
              maxLength="300"
            />

            <label>Business or Creator Name</label>
            <input
              value={businessName}
              onChange={e => setBusinessName(e.target.value)}
              maxLength="60"
            />

            <label>Background Color</label>
            <input
              type="color"
              value={posterColor}
              onChange={e => setPosterColor(e.target.value)}
            />

            <label>Poster Size</label>
            <select value={posterSize} onChange={e => setPosterSize(e.target.value)}>
              <option value="square">Square - Social Media</option>
              <option value="story">Portrait - Story</option>
            </select>

            <div
              ref={posterRef}
              className="posterPreview"
              style={{
                background: posterColor,
                aspectRatio: posterSize === "story" ? "9 / 16" : "1 / 1"
              }}
            >
              <div className="posterBrand">FELIX AI</div>
              <h1>{posterTitle || "YOUR BIG IDEA"}</h1>
              <p>{posterText}</p>
              <strong>{businessName || "YOUR BUSINESS NAME"}</strong>
              <small>Created with FELIX AI</small>
            </div>

            <button type="button" onClick={downloadPoster}>
              Download Poster PNG
            </button>
          </section>
        )}

        {activeTab === "captions" && (
          <section className="captionMaker">
            <h2>Social Media Captions & Hashtags</h2>
            <p>Create captions ready for your social media posts.</p>

            <form onSubmit={generateCaption}>
              <label>Social Media Platform</label>
              <select value={platform} onChange={e => setPlatform(e.target.value)}>
                <option>Instagram</option>
                <option>Facebook</option>
                <option>TikTok</option>
                <option>YouTube</option>
                <option>WhatsApp</option>
              </select>

              <label>What is your post about?</label>
              <textarea
                value={captionTopic}
                onChange={e => setCaptionTopic(e.target.value)}
                placeholder="Example: Promoting my new clothing business..."
                rows="4"
              />

              <label>Language</label>
              <select value={captionLanguage} onChange={e => setCaptionLanguage(e.target.value)}>
                <option>English</option>
                <option>Swahili</option>
                <option>French</option>
                <option>Spanish</option>
                <option>Arabic</option>
                <option>Portuguese</option>
                <option>German</option>
                <option>Chinese</option>
                <option>Hindi</option>
                <option>Japanese</option>
              </select>

              <label>Caption Tone</label>
              <select value={captionTone} onChange={e => setCaptionTone(e.target.value)}>
                <option>Engaging</option>
                <option>Professional</option>
                <option>Funny</option>
                <option>Inspirational</option>
                <option>Friendly</option>
                <option>Persuasive</option>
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
                <button type="button" onClick={() => copyText(captionResult)}>
                  Copy Caption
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
