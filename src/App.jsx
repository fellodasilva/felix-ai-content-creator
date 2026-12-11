
import React, { useState } from "react";
import {
  Sparkles, Image, Video, PenTool, Mic2,
  CalendarDays, Globe, Menu, X, WandSparkles,
  ArrowRight, Crown, Play, Download
} from "lucide-react";

const tools = [
  { name: "AI Writer", desc: "Create articles, captions and marketing copy.", icon: PenTool },
  { name: "Image Creator", desc: "Generate beautiful AI images and posters.", icon: Image },
  { name: "Video Creator", desc: "Create scripts and short-form video content.", icon: Video },
  { name: "AI Voice-over", desc: "Turn your text into natural-sounding speech.", icon: Mic2 },
  { name: "Social Media", desc: "Prepare content for your favourite platforms.", icon: Globe },
  { name: "Content Planner", desc: "Organise your ideas and publishing schedule.", icon: CalendarDays }
];

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [activeTool, setActiveTool] = useState("AI Writer");

  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon"><Sparkles /></span>
          <span>FELIX <b>AI</b></span>
        </a>

        <nav className={menuOpen ? "nav open" : "nav"}>
          <a href="#tools" onClick={() => setMenuOpen(false)}>AI Tools</a>
          <a href="#create" onClick={() => setMenuOpen(false)}>Create</a>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
        </nav>

        <button className="menu-btn" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </button>

        <button className="upgrade">
          <Crown size={16} /> Upgrade
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="eyebrow"><Sparkles size={15} /> YOUR CREATIVE AI STUDIO</div>
          <h1>Create More.<br /><span>Imagine Anything.</span></h1>
          <p>One powerful AI workspace for your words, images, videos and voice. Create without limits.</p>
          <a className="primary-btn" href="#create">Start Creating <ArrowRight size={18} /></a>
          <div className="hero-note">ANDROID · APPLE · WINDOWS · MAC · WEB</div>
        </section>

        <section className="workspace" id="create">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CREATIVE WORKSPACE</span>
              <h2>What will you create today?</h2>
            </div>
            <span className="online"><i /> AI STUDIO</span>
          </div>

          <div className="creator-box">
            <label>Choose your creation tool</label>
            <div className="tool-tabs">
              {tools.slice(0, 4).map((tool) => (
                <button
                  key={tool.name}
                  className={activeTool === tool.name ? "tool-tab selected" : "tool-tab"}
                  onClick={() => setActiveTool(tool.name)}
                >
                  <tool.icon size={17} /> {tool.name}
                </button>
              ))}
            </div>
            <label htmlFor="prompt">Describe what you want to create</label>
            <textarea
              id="prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={`Tell Felix AI what you want to create with ${activeTool}...`}
            />
            <div className="creator-bottom">
              <span>✨ Your ideas, powered by AI</span>
              <button className="generate-btn" onClick={() => alert("AI generation will be connected in the next development stage.")}>
                <WandSparkles size={17} /> Generate
              </button>
            </div>
          </div>
        </section>

        <section className="tools-section" id="tools">
          <div className="section-heading">
            <div>
              <span className="eyebrow">EXPLORE YOUR POSSIBILITIES</span>
              <h2>Everything you need to create</h2>
            </div>
          </div>
          <div className="tools-grid">
            {tools.map((tool) => (
              <button className="tool-card" key={tool.name} onClick={() => {
                setActiveTool(tool.name);
                document.getElementById("create").scrollIntoView({ behavior: "smooth" });
              }}>
                <span className="card-icon"><tool.icon /></span>
                <h3>{tool.name}</h3>
                <p>{tool.desc}</p>
                <span className="card-link">Explore tool <ArrowRight size={15} /></span>
              </button>
            ))}
          </div>
        </section>

        <section className="about" id="about">
          <div className="about-icon"><WandSparkles size={30} /></div>
          <span className="eyebrow">ONE PLATFORM. MANY POSSIBILITIES.</span>
          <h2>Your creativity has no borders.</h2>
          <p>Built for creators, entrepreneurs, students and businesses around the world.</p>
          <div className="platforms">ANDROID <span>•</span> iOS <span>•</span> WINDOWS <span>•</span> macOS <span>•</span> WEB</div>
        </section>
      </main>

      <footer>
        <a className="brand" href="#"><span className="brand-icon"><Sparkles /></span> FELIX <b>AI</b></a>
        <p>BUILT BY FELIX KWINGA MULELA</p>
        <span>© 2026 Felix AI Content Creator</span>
      </footer>
    </div>
  );
}
