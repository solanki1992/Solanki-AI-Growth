"use client";

import { useEffect, useMemo, useState } from "react";

type MediaItem = {
  id: string;
  caption: string;
  mediaType: string | null;
  permalink: string | null;
  timestamp: string | null;
  likeCount: number | null;
  commentsCount: number | null;
};
type Overview = {
  profile: { username: string | null; mediaCount: number | null } | null;
  media: MediaItem[];
  checks: { profile: boolean; media: boolean };
};
type Draft = { id: string; title: string; format: string; date: string; caption: string; status: "Planned" | "Ready" };

const tones = ["Friendly", "Bold", "Educational", "Behind the scenes"];
const formats = ["Reel", "Carousel", "Story", "Post"];
const goals = ["Reach new people", "Build trust", "Drive shop visits", "Increase engagement"];
const starterTopics = ["A day running an Indian grocery business in Poland", "3 Indian spices every kitchen should know", "What Indians miss most about home", "Behind the scenes: stocking the shop", "Easy Indian meal idea for busy weekdays"];

function makeDraft(topic: string, format: string, tone: string, goal: string, language: string) {
  const clean = topic.trim() || "Indian food and life in Poland";
  const hookByTone: Record<string, string> = {
    Friendly: "You might not know this about",
    Bold: "Stop scrolling if you love",
    Educational: "Here is what you should know about",
    "Behind the scenes": "A real behind-the-scenes look at",
  };
  const hook = `${hookByTone[tone] || "Discover"} ${clean.toLowerCase()} 👀`;
  const cta = goal === "Drive shop visits"
    ? "Visit us and discover your next favourite taste. Save this for your next shopping trip!"
    : goal === "Build trust"
      ? "We love sharing the real story behind the products and people. Follow for more honest, useful updates."
      : goal === "Increase engagement"
        ? "Tell us in the comments: have you tried this before? Share this with a friend who would love it."
        : "Follow for more food, business and everyday life from Poland. Share this with someone who needs to see it!";
  const caption = language === "Polish"
    ? `${hook}\n\nPoznaj smaki, historie i codzienność indyjskiej społeczności w Polsce. ${cta}`
    : language === "Hindi + English"
      ? `${hook}\n\nIndia ke flavours aur Poland ki real life — dono ka ek hi place! 🇮🇳🇵🇱\n\n${cta}`
      : `${hook}\n\nReal Indian flavours, useful tips and everyday stories from Poland. 🇮🇳🇵🇱\n\n${cta}`;
  const script = [
    `0–2 sec · HOOK: ${hook}`,
    `2–7 sec · SHOW: Start with a close-up or a quick real-life scene connected to “${clean}”. Keep the first shot moving.`,
    `7–15 sec · VALUE: Share 2–3 specific details, demonstrate the product/process, and add readable on-screen text.`,
    `15–20 sec · PAYOFF: Show the result or the most satisfying detail. Keep it authentic and avoid exaggerated claims.`,
    `Final 2 sec · CTA: ${cta}`,
  ].join("\n");
  const hashtags = ["#IndianInPoland", "#PolandLife", "#IndianFood", "#Krakow", "#DesiInEurope", "#FoodLovers", "#Polska", "#ReelsPoland"];
  return { hook, caption, script, hashtags: hashtags.join(" "), format };
}

export default function GrowthStudio() {
  const [topic, setTopic] = useState(starterTopics[0]);
  const [format, setFormat] = useState("Reel");
  const [tone, setTone] = useState("Friendly");
  const [goal, setGoal] = useState(goals[0]);
  const [language, setLanguage] = useState("Hindi + English");
  const [output, setOutput] = useState(() => makeDraft(starterTopics[0], "Reel", "Friendly", goals[0], "Hindi + English"));
  const [tab, setTab] = useState<"create" | "planner" | "insights">("create");
  const [date, setDate] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("solanki-growth-drafts");
      if (saved) setDrafts(JSON.parse(saved));
    } catch { /* ignore invalid local draft data */ }
    fetch("/api/instagram/overview", { cache: "no-store" })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => { if (data?.checks) setOverview(data as Overview); })
      .catch(() => undefined);
  }, []);

  const saveDrafts = (next: Draft[]) => {
    setDrafts(next);
    window.localStorage.setItem("solanki-growth-drafts", JSON.stringify(next));
  };
  const metrics = useMemo(() => {
    const posts = overview?.media ?? [];
    const likes = posts.reduce((sum, p) => sum + (p.likeCount ?? 0), 0);
    const comments = posts.reduce((sum, p) => sum + (p.commentsCount ?? 0), 0);
    return { count: posts.length, likes, comments, interactions: likes + comments, average: posts.length ? Math.round((likes + comments) / posts.length) : 0 };
  }, [overview]);

  const generate = () => setOutput(makeDraft(topic, format, tone, goal, language));
  const copy = async (label: string, value: string) => {
    await navigator.clipboard.writeText(value);
    setCopied(label);
    window.setTimeout(() => setCopied(""), 1600);
  };
  const addToPlanner = () => {
    if (!date) return;
    const next = [{ id: `${Date.now()}`, title: topic, format, date, caption: output.caption, status: "Ready" as const }, ...drafts];
    saveDrafts(next);
    setTab("planner");
  };

  return (
    <section className="studio card">
      <div className="studio-heading">
        <div><span className="tag">GROWTH WORKSPACE</span><h2>Content Studio</h2><p>Ideas, Reels scripts, captions, hashtags and a simple publishing planner.</p></div>
        <div className="studio-account">🇮🇳 India × 🇵🇱 Poland</div>
      </div>
      <nav className="studio-tabs" aria-label="Growth workspace sections">
        <button className={tab === "create" ? "active" : ""} onClick={() => setTab("create")}>✍️ Create</button>
        <button className={tab === "planner" ? "active" : ""} onClick={() => setTab("planner")}>🗓️ Planner ({drafts.length})</button>
        <button className={tab === "insights" ? "active" : ""} onClick={() => setTab("insights")}>📊 Insights</button>
      </nav>

      {tab === "create" && <div className="studio-layout">
        <div className="studio-form">
          <label>What is the content about?
            <textarea value={topic} onChange={(e) => setTopic(e.target.value)} rows={3} placeholder="e.g. 3 Indian spices for a Polish kitchen" />
          </label>
          <div className="studio-two">
            <label>Format<select value={format} onChange={(e) => setFormat(e.target.value)}>{formats.map(x => <option key={x}>{x}</option>)}</select></label>
            <label>Language<select value={language} onChange={(e) => setLanguage(e.target.value)}><option>Hindi + English</option><option>English</option><option>Polish</option></select></label>
          </div>
          <div className="studio-two">
            <label>Tone<select value={tone} onChange={(e) => setTone(e.target.value)}>{tones.map(x => <option key={x}>{x}</option>)}</select></label>
            <label>Goal<select value={goal} onChange={(e) => setGoal(e.target.value)}>{goals.map(x => <option key={x}>{x}</option>)}</select></label>
          </div>
          <button className="primary-button" onClick={generate}>Generate content pack ✨</button>
          <p className="muted small">Starter content assistant: outputs are editable templates, not live AI-generated recommendations. Review facts, prices and claims before posting.</p>
        </div>
        <div className="studio-output">
          <div className="output-top"><div><span className="tag">YOUR CONTENT PACK</span><h3>{output.format} concept</h3></div><button className="subtle-button" onClick={() => copy("pack", `${output.hook}\n\n${output.script}\n\n${output.caption}\n\n${output.hashtags}`)}>{copied === "pack" ? "Copied ✓" : "Copy all"}</button></div>
          <div className="output-block"><div className="output-label">HOOK</div><p className="hook-text">{output.hook}</p><button className="text-button" onClick={() => copy("hook", output.hook)}>{copied === "hook" ? "Copied ✓" : "Copy hook"}</button></div>
          <div className="output-block"><div className="output-label">REEL / POST STRUCTURE</div><pre>{output.script}</pre><button className="text-button" onClick={() => copy("script", output.script)}>{copied === "script" ? "Copied ✓" : "Copy structure"}</button></div>
          <div className="output-block"><div className="output-label">CAPTION</div><p className="preserve">{output.caption}</p><button className="text-button" onClick={() => copy("caption", output.caption)}>{copied === "caption" ? "Copied ✓" : "Copy caption"}</button></div>
          <div className="output-block"><div className="output-label">HASHTAGS</div><p className="hashtags">{output.hashtags}</p><button className="text-button" onClick={() => copy("hashtags", output.hashtags)}>{copied === "hashtags" ? "Copied ✓" : "Copy hashtags"}</button></div>
          <div className="planner-inline"><label>Plan date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label><button className="primary-button" disabled={!date} onClick={addToPlanner}>Add to planner</button></div>
        </div>
      </div>}

      {tab === "planner" && <div className="planner-view">
        <div className="planner-summary"><div><strong>{drafts.length}</strong><span>Saved drafts</span></div><div><strong>{drafts.filter(d => d.status === "Ready").length}</strong><span>Ready to review</span></div><p>These are planning reminders saved in this browser. They do not automatically publish to Instagram.</p></div>
        {drafts.length === 0 ? <div className="empty-state"><h3>Your planner is ready</h3><p>Create a content pack and choose a date to add your first post.</p><button className="primary-button" onClick={() => setTab("create")}>Create first post</button></div> :
          <div className="draft-list">{drafts.slice().sort((a,b) => a.date.localeCompare(b.date)).map(d => <article className="draft-card" key={d.id}><div><span className="tag">{d.format} · {d.status}</span><h3>{d.title}</h3><p>{new Date(`${d.date}T12:00:00`).toLocaleDateString()}</p><p className="preserve">{d.caption}</p></div><button className="subtle-button" onClick={() => saveDrafts(drafts.filter(x => x.id !== d.id))}>Remove</button></article>)}</div>}
      </div>}

      {tab === "insights" && <div className="insights-view">
        <p className="muted">Based on the recent media returned by your connected Instagram account. This is not a full Insights API report.</p>
        <div className="metric-grid"><div className="metric"><strong>{metrics.count}</strong><span>Posts sampled</span></div><div className="metric"><strong>{metrics.likes.toLocaleString()}</strong><span>Likes on sample</span></div><div className="metric"><strong>{metrics.comments.toLocaleString()}</strong><span>Comments on sample</span></div><div className="metric"><strong>{metrics.average.toLocaleString()}</strong><span>Avg. interactions / post</span></div></div>
        {!overview && <p>Connect Instagram or refresh the page to load recent post metrics.</p>}
        {overview?.media?.length ? <div className="draft-list">{overview.media.map((p) => <article className="draft-card" key={p.id}><div><span className="tag">{p.mediaType || "Post"}</span><h3>{p.caption?.slice(0,100) || "Instagram post"}</h3><p>{(p.likeCount ?? 0).toLocaleString()} likes · {(p.commentsCount ?? 0).toLocaleString()} comments</p>{p.permalink && <a href={p.permalink} target="_blank" rel="noreferrer">Open post ↗</a>}</div></article>)}</div> : null}
      </div>}
    </section>
  );
}
