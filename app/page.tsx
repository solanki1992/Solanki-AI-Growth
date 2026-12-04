const features = [
  { title: "Content Studio", description: "Plan original Reels, hooks, scripts, captions, and relevant hashtags." },
  { title: "Publishing", description: "Prepare a safe workflow for publishing through Meta's official Instagram API." },
  { title: "Community", description: "Organize comment and message workflows with human review." },
  { title: "Insights", description: "Review reach, watch time, saves, shares, profile visits, and follows." },
];

export default function Home() {
  return (
    <main>
      <header>
        <span className="tag">PROJECT WORKSPACE</span>
        <h1>Solanki AI Growth</h1>
        <p>Your workspace for consistent, authentic Instagram content and performance learning.</p>
      </header>
      <section className="grid">
        {features.map((feature) => (
          <article className="card" key={feature.title}>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>
      <footer>
        Setup status: dashboard scaffold created. Instagram authorization and publishing are not connected yet.
      </footer>
    </main>
  );
}
