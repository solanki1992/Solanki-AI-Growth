import InstagramConnection from "@/components/instagram-connection";
import GrowthStudio from "@/components/growth-studio";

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
        <h2>Instagram connection</h2>
        <p>Connect or disconnect the Instagram professional account you manage through Meta.</p>
        <InstagramConnection />
      </section>
      <GrowthStudio />
      <section className="grid">
        {features.map((feature) => (
          <article className="card" key={feature.title}>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </section>
      <footer>
        Instagram access requires Meta credentials, the database migration, and the permissions configured in the Meta app.
      </footer>
    </main>
  );
}
