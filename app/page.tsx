const features = [
  { title: "Content Studio", description: "Plan original Reels, hooks, scripts, captions, and relevant hashtags." },
  { title: "Publishing", description: "Prepare posts for publishing through Meta's official Instagram API." },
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
      <section className="card" style={{ marginBottom: 16 }}>
        <h2>Connect Instagram</h2>
        <p>Authorize the Instagram professional account you manage through Meta. The connection is not active until Meta credentials and permissions are configured.</p>
        <a href="/api/instagram/login" style={{ display: "inline-block", background: "#166534", color: "white", padding: "12px 18px", borderRadius: 10, textDecoration: "none", fontWeight: 700 }}>Continue with Facebook</a>
      </section>
      <section className="grid">
        {features.map((feature) => (
          <article className="card" key={feature.title}>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>
      <footer>
        Dashboard is deployed. Meta OAuth credentials, account authorization, and publishing permissions are still required.
      </footer>
    </main>
  );
}
