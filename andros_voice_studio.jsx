import { useState, useRef } from "react";

const MARPE_SCRIPT = `Hi there — and welcome to the Andros Orthodontics family. If your child has just been fitted with a MARPE expander, this video is for you. We know turning a device in your child's mouth can feel a little nerve-wracking at first, but we promise — after the first couple of times, it becomes completely routine. Let's walk through it together.

Before you begin, make sure you have your turning key — the small metal tool we gave you at your appointment. Keep it somewhere safe and easy to find, like your bathroom counter. You'll also want good lighting, so a bright bathroom or kitchen works perfectly.

Have your child tilt their head back and open their mouth wide. A bright flashlight or phone light can help you see clearly. The MARPE has a small hole in the center — that's where the key goes. Take your time getting a good look before you insert the key. There's no rush.

Gently insert the key into the hole at the front of the expander. Push it all the way in so it sits securely. Now, in one smooth motion, push the key toward the back of the mouth — toward the throat. You'll feel it click into the next position, and a new hole will appear at the front. That means the turn was successful. Gently slide the key out toward the cheek to remove it.

After the turn, your child may feel some pressure or tingling across the roof of their mouth — that's completely normal and a sign the expander is working. It usually fades within a few minutes. A small sip of water can help. Give your child a high five — they did great, and so did you.

Dr. Andros has given you a turning schedule that's specific to your child's treatment plan. Stick to it as closely as possible — consistency is what gets results. If you ever miss a turn, don't double up. Just resume your normal schedule and let us know at your next appointment.

You've got this. If you ever have questions or aren't sure a turn went correctly, don't hesitate to call us — we're always happy to help. From all of us at Andros Orthodontics, thank you for trusting us with your child's smile.`;

export default function VoiceStudio() {
  const [apiKey, setApiKey] = useState("");
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [model, setModel] = useState("eleven_multilingual_v2");
  const [stability, setStability] = useState(50);
  const [similarity, setSimilarity] = useState(75);
  const [style, setStyle] = useState(20);
  const [script, setScript] = useState(MARPE_SCRIPT);
  const [projectTitle, setProjectTitle] = useState("MARPE Turning Instructions");
  const [status, setStatus] = useState(null); // {type, text}
  const [loading, setLoading] = useState(false);
  const [voicesLoading, setVoicesLoading] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [history, setHistory] = useState([]);
  const [showKey, setShowKey] = useState(false);
  const audioRef = useRef(null);
  const dlRef = useRef(null);

  const charCount = script.length;
  const charColor = charCount > 5000 ? "#A32D2D" : charCount > 4500 ? "#854F0B" : "#7a8c82";

  async function loadVoices() {
    if (!apiKey.trim()) { setStatus({ type: "error", text: "Please enter your ElevenLabs API key first." }); return; }
    setVoicesLoading(true);
    setStatus(null);
    try {
      const res = await fetch("https://api.elevenlabs.io/v1/voices", {
        headers: { "xi-api-key": apiKey.trim() }
      });
      if (!res.ok) throw new Error("Invalid API key or permission denied.");
      const data = await res.json();
      const sorted = [...data.voices].sort((a, b) => a.name.localeCompare(b.name));
      setVoices(sorted);
      if (sorted.length > 0) setSelectedVoice(sorted[0].voice_id);
      setStatus({ type: "success", text: `${sorted.length} voices loaded successfully.` });
    } catch (e) {
      setStatus({ type: "error", text: "Failed to load voices: " + e.message });
    } finally {
      setVoicesLoading(false);
    }
  }

  async function generate() {
    if (!apiKey.trim()) { setStatus({ type: "error", text: "Please enter your ElevenLabs API key." }); return; }
    if (!selectedVoice) { setStatus({ type: "error", text: "Please load and select a voice first." }); return; }
    if (!script.trim()) { setStatus({ type: "error", text: "Please enter a script." }); return; }
    if (charCount > 5000) { setStatus({ type: "error", text: "Script is over 5,000 characters. Please shorten or split into scenes." }); return; }

    setLoading(true);
    setStatus({ type: "loading", text: "Sending to ElevenLabs — usually takes 10–30 seconds..." });
    setAudioUrl(null);

    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${selectedVoice}`, {
        method: "POST",
        headers: {
          "xi-api-key": apiKey.trim(),
          "Content-Type": "application/json",
          "Accept": "audio/mpeg"
        },
        body: JSON.stringify({
          text: script,
          model_id: model,
          voice_settings: {
            stability: stability / 100,
            similarity_boost: similarity / 100,
            style: style / 100,
            use_speaker_boost: true
          }
        })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail?.message || `ElevenLabs error ${res.status}`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setAudioUrl(url);

      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      setHistory(h => [{ title: projectTitle || "Untitled", url, time: timeStr }, ...h].slice(0, 8));
      setStatus({ type: "success", text: "Audio generated! Press play to preview." });

    } catch (e) {
      setStatus({ type: "error", text: "Error: " + e.message });
    } finally {
      setLoading(false);
    }
  }

  function insertPause(sec) {
    const tag = ` <break time="${sec}s"/> `;
    setScript(s => s + tag);
  }

  const statusColors = {
    loading: { bg: "#E1F5EE", border: "#9FE1CB", color: "#0F6E56" },
    error: { bg: "#FDEAEA", border: "#F7C1C1", color: "#A32D2D" },
    success: { bg: "#E1F5EE", border: "#9FE1CB", color: "#0F6E56" },
  };

  return (
    <div style={{ fontFamily: "'DM Sans', system-ui, sans-serif", background: "#F7FAF8", minHeight: "100vh", color: "#111714" }}>

      {/* Header */}
      <div style={{ background: "#fff", borderBottom: "1px solid #D4E6DC", padding: "14px 24px", display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ width: 32, height: 32, background: "#0F6E56", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <span style={{ color: "white", fontSize: 16 }}>🎙</span>
        </div>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15, color: "#111714" }}>Andros Voice Studio</div>
          <div style={{ fontSize: 11, color: "#7a8c82" }}>Powered by ElevenLabs</div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", minHeight: "calc(100vh - 61px)" }}>

        {/* Sidebar */}
        <div style={{ background: "#fff", borderRight: "1px solid #D4E6DC", padding: "20px 16px", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* API Key */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#7a8c82", textTransform: "uppercase", marginBottom: 10 }}>API Connection</div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "#3a4a42", display: "block", marginBottom: 5 }}>ElevenLabs API Key</label>
            <div style={{ position: "relative" }}>
              <input
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk_..."
                style={{ width: "100%", padding: "8px 36px 8px 10px", border: "1px solid #D4E6DC", borderRadius: 7, fontSize: 12, fontFamily: "monospace", outline: "none", background: "#F7FAF8", color: "#111714" }}
              />
              <span onClick={() => setShowKey(s => !s)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", cursor: "pointer", fontSize: 14, color: "#7a8c82" }}>
                {showKey ? "🙈" : "👁"}
              </span>
            </div>
            <div style={{ fontSize: 11, color: "#7a8c82", marginTop: 5, lineHeight: 1.5 }}>
              Find at elevenlabs.io → Profile → API Key
            </div>
            <button
              onClick={loadVoices}
              disabled={voicesLoading}
              style={{ marginTop: 8, width: "100%", padding: "8px", background: voicesLoading ? "#9FE1CB" : "#0F6E56", color: "white", border: "none", borderRadius: 7, fontSize: 13, fontWeight: 500, cursor: voicesLoading ? "not-allowed" : "pointer", fontFamily: "inherit" }}
            >
              {voicesLoading ? "Loading voices..." : "Load My Voices"}
            </button>
          </div>

          <div style={{ height: 1, background: "#D4E6DC" }} />

          {/* Voice */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#7a8c82", textTransform: "uppercase", marginBottom: 10 }}>Voice Settings</div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "#3a4a42", display: "block", marginBottom: 5 }}>Voice</label>
            <select value={selectedVoice} onChange={e => setSelectedVoice(e.target.value)}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid #D4E6DC", borderRadius: 7, fontSize: 12, background: "#F7FAF8", color: "#111714", outline: "none", fontFamily: "inherit" }}>
              {voices.length === 0 ? <option>— load voices first —</option> :
                voices.map(v => <option key={v.voice_id} value={v.voice_id}>{v.name}{v.category ? ` (${v.category})` : ""}</option>)
              }
            </select>

            <label style={{ fontSize: 12, fontWeight: 500, color: "#3a4a42", display: "block", marginTop: 12, marginBottom: 5 }}>Model</label>
            <select value={model} onChange={e => setModel(e.target.value)}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid #D4E6DC", borderRadius: 7, fontSize: 12, background: "#F7FAF8", color: "#111714", outline: "none", fontFamily: "inherit" }}>
              <option value="eleven_turbo_v2_5">Turbo v2.5 (fastest)</option>
              <option value="eleven_multilingual_v2">Multilingual v2 (best quality)</option>
              <option value="eleven_monolingual_v1">English v1 (classic)</option>
            </select>
          </div>

          <div style={{ height: 1, background: "#D4E6DC" }} />

          {/* Sliders */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#7a8c82", textTransform: "uppercase", marginBottom: 12 }}>Voice Tuning</div>
            {[
              { label: "Stability", val: stability, set: setStability, hint: "Higher = consistent. Lower = expressive." },
              { label: "Clarity / Similarity", val: similarity, set: setSimilarity, hint: "How closely it matches the original voice." },
              { label: "Style Exaggeration", val: style, set: setStyle, hint: "Higher = more dramatic delivery." },
            ].map(({ label, val, set, hint }) => (
              <div key={label} style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 500, color: "#3a4a42" }}>{label}</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "#0F6E56" }}>{val}%</span>
                </div>
                <input type="range" min={0} max={100} value={val} onChange={e => set(Number(e.target.value))}
                  style={{ width: "100%", accentColor: "#0F6E56" }} />
                <div style={{ fontSize: 10, color: "#7a8c82", marginTop: 2 }}>{hint}</div>
              </div>
            ))}
          </div>

          <div style={{ height: 1, background: "#D4E6DC" }} />

          {/* Project title */}
          <div>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#7a8c82", textTransform: "uppercase", marginBottom: 10 }}>Project</div>
            <label style={{ fontSize: 12, fontWeight: 500, color: "#3a4a42", display: "block", marginBottom: 5 }}>Video title (for filename)</label>
            <input type="text" value={projectTitle} onChange={e => setProjectTitle(e.target.value)}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid #D4E6DC", borderRadius: 7, fontSize: 12, background: "#F7FAF8", color: "#111714", outline: "none", fontFamily: "inherit" }} />
          </div>

        </div>

        {/* Main */}
        <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>

          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#111714" }}>Script to Voice</div>
            <div style={{ fontSize: 13, color: "#7a8c82", marginTop: 3 }}>Paste any patient education script and generate professional voiceover audio.</div>
          </div>

          {/* Script area */}
          <div style={{ background: "#fff", border: "1px solid #D4E6DC", borderRadius: 10, overflow: "hidden" }}>
            <div style={{ background: "#EDF5F0", borderBottom: "1px solid #D4E6DC", padding: "9px 14px", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: "#3a4a42", flex: 1 }}>Voiceover Script</span>
              {[0.5, 1, 2].map(s => (
                <button key={s} onClick={() => insertPause(s)}
                  style={{ fontSize: 11, padding: "3px 9px", border: "1px solid #D4E6DC", borderRadius: 5, background: "#fff", color: "#3a4a42", cursor: "pointer", fontFamily: "inherit" }}>
                  Pause {s}s
                </button>
              ))}
              <button onClick={() => { setScript(MARPE_SCRIPT); setProjectTitle("MARPE Turning Instructions"); }}
                style={{ fontSize: 11, padding: "3px 9px", border: "1px solid #9FE1CB", borderRadius: 5, background: "#E1F5EE", color: "#0F6E56", cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}>
                Load MARPE Script
              </button>
              <span style={{ fontSize: 11, color: charColor, fontWeight: 500 }}>{charCount.toLocaleString()} / 5,000</span>
            </div>
            <textarea
              value={script}
              onChange={e => setScript(e.target.value)}
              placeholder="Paste your voiceover script here..."
              style={{ width: "100%", minHeight: 220, padding: "14px 16px", border: "none", outline: "none", fontFamily: "inherit", fontSize: 13, lineHeight: 1.75, color: "#111714", background: "#fff", resize: "vertical" }}
            />
          </div>

          {/* Generate button */}
          <button onClick={generate} disabled={loading}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", padding: 13, background: loading ? "#9FE1CB" : "#0F6E56", color: "white", border: "none", borderRadius: 9, fontSize: 15, fontWeight: 600, cursor: loading ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "background 0.15s" }}>
            {loading ? "⟳ Generating..." : "🎙 Generate Voiceover"}
          </button>

          {/* Status */}
          {status && (
            <div style={{ padding: "10px 14px", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8, background: statusColors[status.type].bg, border: `1px solid ${statusColors[status.type].border}`, color: statusColors[status.type].color }}>
              <span>{status.type === "loading" ? "⟳" : status.type === "error" ? "✕" : "✓"}</span>
              <span>{status.text}</span>
            </div>
          )}

          {/* Audio player */}
          {audioUrl && (
            <div style={{ background: "#fff", border: "1px solid #D4E6DC", borderRadius: 10, padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em", color: "#7a8c82", textTransform: "uppercase" }}>Generated Audio</div>
              <div style={{ fontSize: 17, fontWeight: 600, color: "#111714" }}>{projectTitle}</div>
              <audio ref={audioRef} controls src={audioUrl} style={{ width: "100%" }} />
              <div style={{ display: "flex", gap: 8 }}>
                <a href={audioUrl} download={`${(projectTitle || "voiceover").replace(/[^a-z0-9]/gi, "_")}.mp3`}
                  style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: "#0F6E56", color: "white", borderRadius: 7, fontSize: 13, fontWeight: 500, textDecoration: "none" }}>
                  ⬇ Download MP3
                </a>
                <button onClick={() => setAudioUrl(null)}
                  style={{ padding: "8px 14px", background: "#EDF5F0", border: "1px solid #D4E6DC", borderRadius: 7, fontSize: 13, color: "#3a4a42", cursor: "pointer", fontFamily: "inherit" }}>
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* History */}
          {history.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#3a4a42" }}>Session History</div>
              {history.map((item, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", background: "#fff", border: "1px solid #D4E6DC", borderRadius: 8 }}>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: "#111714", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
                  <span style={{ fontSize: 11, color: "#7a8c82", flexShrink: 0 }}>{item.time}</span>
                  <button onClick={() => { setAudioUrl(item.url); setProjectTitle(item.title); }}
                    style={{ padding: "4px 10px", background: "#E1F5EE", border: "1px solid #9FE1CB", borderRadius: 5, fontSize: 11, fontWeight: 600, color: "#0F6E56", cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
                    ▶ Play
                  </button>
                  <a href={item.url} download={`${item.title.replace(/[^a-z0-9]/gi, "_")}.mp3`}
                    style={{ padding: "4px 10px", background: "#EDF5F0", border: "1px solid #D4E6DC", borderRadius: 5, fontSize: 11, color: "#3a4a42", textDecoration: "none", flexShrink: 0 }}>
                    ⬇
                  </a>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
