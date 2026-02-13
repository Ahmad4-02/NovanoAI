export default function DataDeletion() {
  return (
    <main style={styles.main}>
      <h1 style={styles.h1}>User Data Deletion Instructions</h1>

      <p>
        If you want your MYPlatforms data deleted, follow the steps below. We will process requests as soon as possible.
      </p>

      <h2 style={styles.h2}>Option 1: Email Request</h2>
      <ol>
        <li>
          Send an email to: <a href="mailto:abdulazizwork19@gmail.com">abdulazizwork19@gmail.com</a>
        </li>
        <li>Subject: <b>Data Deletion Request</b></li>
        <li>
          Include:
          <ul>
            <li>Your email used with MYPlatforms</li>
            <li>Any connected Page/Account name (optional but helpful)</li>
          </ul>
        </li>
      </ol>

      <h2 style={styles.h2}>What We Delete</h2>
      <ul>
        <li>Stored tokens (if any)</li>
        <li>Connected channel records (Page/IG/WA identifiers)</li>
        <li>Stored conversation/message data (if saved by your workspace)</li>
      </ul>

      <p style={styles.note}>
        Note: Some minimal logs may be retained for security, fraud prevention, or legal compliance where required.
      </p>
    </main>
  );
}

const styles: Record<string, React.CSSProperties> = {
  main: { maxWidth: 900, margin: "40px auto", padding: "0 16px", fontFamily: "system-ui, Arial" },
  h1: { fontSize: 34, marginBottom: 8 },
  h2: { fontSize: 22, marginTop: 24 },
  note: { color: "#666" },
};
