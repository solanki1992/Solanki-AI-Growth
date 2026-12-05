import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | Solanki AI Growth",
  description: "Terms for using Solanki AI Growth.",
};

export default function TermsOfService() {
  return (
    <main>
      <header>
        <span className="tag">SOLANKI AI GROWTH</span>
        <h1>Terms of Service</h1>
        <p>Last updated: December 5, 2026</p>
      </header>

      <section className="card">
        <h2>1. Purpose</h2>
        <p>Solanki AI Growth is a private tool operated by Rahul Solanki for planning, reviewing, and managing his own Instagram professional account. It is not currently offered to the public as a multi-user service.</p>

        <h2>2. Account access</h2>
        <p>Instagram access is provided through Meta's official authorization process. You must control the account you connect and authorize only permissions you understand. You are responsible for keeping passwords, access tokens, and app secrets confidential.</p>

        <h2>3. Acceptable use</h2>
        <p>The app must be used lawfully and in accordance with Instagram's and Meta's applicable terms and policies. Do not use it for spam, fake engagement, artificial followers, unauthorized access, or activity that violates platform rules.</p>

        <h2>4. Content and publishing</h2>
        <p>You remain responsible for content created, reviewed, or published through the app, including its accuracy, rights, and compliance with applicable laws and platform policies. AI-generated suggestions should be checked by a person before use. Publishing features may be unavailable unless Meta permissions and access requirements are satisfied.</p>

        <h2>5. Third-party services</h2>
        <p>The app relies on services provided by Meta and its hosting provider. Their services are governed by their own terms, policies, availability, and technical limitations.</p>

        <h2>6. Availability and changes</h2>
        <p>The app is provided on an as-available basis. Features may change, be interrupted, or be removed. No particular growth, reach, engagement, or business result is promised.</p>

        <h2>7. Limitation</h2>
        <p>To the extent permitted by applicable law, the operator is not responsible for indirect losses arising from use of the app or interruptions in third-party services. Nothing in these terms excludes rights that cannot legally be excluded.</p>

        <h2>8. Contact</h2>
        <p>Questions about these terms can be sent to <a href="mailto:stuntbums@gmail.com">stuntbums@gmail.com</a>.</p>
      </section>
      <footer><a href="/">Back to Solanki AI Growth</a></footer>
    </main>
  );
}
