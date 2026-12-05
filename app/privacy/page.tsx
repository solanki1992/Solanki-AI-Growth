import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Solanki AI Growth",
  description: "Privacy information for Solanki AI Growth.",
};

export default function PrivacyPolicy() {
  return (
    <main>
      <header>
        <span className="tag">SOLANKI AI GROWTH</span>
        <h1>Privacy Policy</h1>
        <p>Last updated: December 5, 2026</p>
      </header>

      <section className="card">
        <h2>1. About this app</h2>
        <p>Solanki AI Growth is a private workspace operated by Rahul Solanki for managing and reviewing his own Instagram professional account. It is not currently offered as a multi-user service.</p>

        <h2>2. Information processed</h2>
        <p>If the Instagram account is connected, the app may process account/profile information, media and publishing information, and insights or engagement data made available through the permissions you authorize with Meta. The app may also process technical information needed to operate and secure the service.</p>

        <h2>3. How information is used</h2>
        <p>Information is used only to provide the app's features, such as planning content, viewing available Instagram insights, and preparing or managing content through Meta's official APIs where enabled. The app is not designed to sell personal information or use it for third-party advertising.</p>

        <h2>4. Storage and security</h2>
        <p>Meta App credentials and the session-encryption secret are stored as protected server-side environment variables. The Unified Login access token, client business ID, configuration ID, and Instagram account metadata are encrypted with AES-256-GCM and stored in the app's server-side Postgres database. The browser receives only a random opaque session cookie; it does not contain an access token. The cookie is HttpOnly, Secure, and SameSite=Lax. The database stores a hash of the session identifier, not the raw identifier. No internet service can guarantee absolute security, but reasonable safeguards are used to protect information.</p>

        <h2>5. Sharing</h2>
        <p>The app does not sell personal information. Information may be processed by service providers needed to host and operate the app, including Vercel and the configured Postgres provider, or disclosed where required by law. Meta processes information under its own terms and privacy policies.</p>

        <h2>6. Retention and deletion</h2>
        <p>Connection sessions expire after 30 days or earlier when the token expiry reported by Meta is reached. Disconnecting removes the app's stored session and clears the browser cookie. You can also revoke the business integration from your Meta Business settings. To request deletion of other information held by the app, email <a href="mailto:stuntbums@gmail.com">stuntbums@gmail.com</a> with the subject “Solanki AI Growth – Data Deletion”.</p>

        <h2>7. Your choices</h2>
        <p>You can choose whether to connect your Instagram account and which permissions to authorize. You can disconnect the account from the app or remove the business integration from Meta Business settings.</p>

        <h2>8. Contact</h2>
        <p>For privacy questions or data deletion requests, contact Rahul Solanki at <a href="mailto:stuntbums@gmail.com">stuntbums@gmail.com</a>.</p>

        <h2>9. Changes</h2>
        <p>This policy may be updated if the app's features or data practices change. The latest version will be published on this page.</p>
      </section>
      <footer><a href="/">Back to Solanki AI Growth</a></footer>
    </main>
  );
}
