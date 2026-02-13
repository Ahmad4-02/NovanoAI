export default function PrivacyPolicy() {
  const updated = new Date().toISOString().slice(0, 10);

  return (
    <main style={styles.main}>
      <h1 style={styles.h1}>Privacy Policy</h1>
      <p style={styles.muted}>Last updated: {updated}</p>

      <p>
        MYPlatforms (“we”, “our”, or “us”) operates a unified messaging platform that can connect Facebook Pages,
        Instagram accounts, and WhatsApp Business accounts to manage conversations in one inbox.
      </p>

      <h2 style={styles.h2}>Information We Collect</h2>
      <ul>
        <li>Facebook Page data (Page name, Page ID)</li>
        <li>Instagram account data (Username, IG ID)</li>
        <li>WhatsApp Business phone number ID</li>
        <li>Messages sent to connected pages/accounts (when enabled by the user)</li>
        <li>Basic account and technical data required to operate the service</li>
      </ul>

      <h2 style={styles.h2}>How We Use Information</h2>
      <ul>
        <li>To display conversations inside the unified inbox</li>
        <li>To allow business owners/agents to respond to messages</li>
        <li>To operate, secure, and improve the platform</li>
      </ul>

      <h2 style={styles.h2}>Sharing & Selling</h2>
      <p>
        We do not sell personal data. We do not share personal data with third parties except as necessary to provide
        the service (e.g., Meta APIs) or to comply with legal obligations.
      </p>

      <h2 style={styles.h2}>Data Storage</h2>
      <p>Data is stored securely and accessible only to authorized users of the platform.</p>

      <h2 style={styles.h2}>User Data Deletion</h2>
      <p>
        You may request deletion of your data via the instructions here:{" "}
        <a href="/data-deletion">Data Deletion Instructions</a>
      </p>

      <h2 style={styles.h2}>Contact</h2>
      <p>
        For privacy-related questions, contact: <a href="mailto:abdulazizwork19@gmail.com">abdulazizwork19@gmail.com</a>
      </p>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  main: { maxWidth: 900, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui, Arial" },
  h1: { fontSize: 34, marginBottom: 8 },
  h2: { fontSize: 22, marginTop: 24 },
  muted: { color: "#666", marginTop: 0 },
};
