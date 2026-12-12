
import React, { useState } from "react";
import "./style.css";

const API_URL = "https://felix-ai-content-backend.onrender.com";

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState("English");
  const [contentType, setContentType] = useState("Social Media Post");
  const [tone, setTone] = useState("Professional");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
      const response = await fetch(`${API_URL}/api/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt,
          language,
          contentType,
          tone
        })
      });

      const text = await response.text();
      let data;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(
          "Server returned an invalid response. Please try again."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Generation failed.");
      }

      setContent(data.content || "");
    } catch (err) {
      setError(err.message || "Unable to connect to Felix AI.");
    } finally {
      setLoading(false);
    }
  }

  async function copyContent() {
    try {
      await navigator.clipboard.writeText(content);
      alert("Content copied!");
    } catch {
      setError("Unable to copy. Please select and copy the text.");
    }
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

        <form onSubmit={generateContent}>
          <label>What do you want to create?</label>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe your idea here..."
            rows="5"
          />

          <label>Content Type</label>
          <select
            value={contentType}
            onChange={(e) => setContentType(e.target.value)}
          >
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
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
          >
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
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
          >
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
            <button type="button" onClick={copyContent}>
              Copy Content
            </button>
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
