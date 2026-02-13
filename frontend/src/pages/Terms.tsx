export default function Terms() {
  const updated = new Date().toISOString().slice(0, 10);

  return (
    <main style={styles.main}>
      <h1 style={styles.h1}>Terms of Service</h1>
      <p style={styles.muted}>Last updated: {updated}</p>

      <p>
        These Terms govern your use of MYPlatforms (the “Service”). By using the Service, you agree to these Terms.
      </p>

      <h2 style={styles.h2}>Use of the Service</h2>
      <ul>
        <li>You must have authorization to connect any Facebook/Instagram/WhatsApp assets you link.</li>
        <li>You are responsible for activity under your account.</li>
        <li>You agree not to misuse the Service (spam, illegal activity, unauthorized access).</li>
      </ul>

      <h2 style={styles.h2}>Third-Party Platforms</h2>
      <p>
        The Service integrates with Meta products and APIs. Your use of those products is also subject to Meta’s terms
        and policies.
      </p>

      <h2 style={styles.h2}>Availability</h2>
      <p>
        We strive to keep the Service available, but we do not guarantee uninterrupted operation and may update or change
        features over time.
      </p>

      <h2 style={styles.h2}>Termination</h2>
      <p>We may suspend or terminate access if these Terms are violated or for security reasons.</p>

      <h2 style={styles.h2}>Contact</h2>
      <p>
        Questions: <a href="mailto:abdulazizwork19@gmail.com">abdulazizwork19@gmail.com</a>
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
