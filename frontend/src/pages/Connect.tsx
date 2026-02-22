import { useEffect, useState } from "react";
import styles from "./module/Connect.module.css";


const BACKEND = "https://novanoai1.onrender.com";

type ConnectedChannel = {
  id: string;
  platform: "facebook" | "instagram" | "whatsapp";
  name: string;
  tenant_id: string;
  created_at: string; // تاريخ الربط من DB
};

export default function Connect() {
  const tenantId = "cd57c955-8aa2-4f42-9871-f928b311f526";

  const [channels, setChannels] = useState<ConnectedChannel[]>([]);
  const [loading, setLoading] = useState(false);
useEffect(() => {
  const handler = (event: MessageEvent) => {
    if (!event.data) return;

    if (event.data.type === "META_CONNECT_RESULT") {
      if (event.data.status === "success") {
        loadChannels(); // 🔥 يحدث الجدول مباشرة
      }

      if (event.data.status === "error") {
        alert("Connection failed");
      }
    }
  };

  window.addEventListener("message", handler);

  return () => window.removeEventListener("message", handler);
}, []);

  // جلب القنوات من السيرفر
  const loadChannels = async () => {
  setLoading(true);
  try {
    const url = `${BACKEND}/connect/channels?tenant_id=${encodeURIComponent(tenantId)}&_=${Date.now()}`;

    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: {
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    });

    const json = await res.json();
    setChannels((json.channels || []) as ConnectedChannel[]);
  } finally {
    setLoading(false);
  }
};

  // فصل قناة
  const disconnect = async (id: string, tenant_id: string) => {
  if (!confirm("Disconnect this channel?")) return;

  await fetch(`${BACKEND}/connect/channels/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tenant_id }),
  });

  await loadChannels();
};


  useEffect(() => {
    loadChannels();
  }, []);

  const fmtDate = (iso: string) => {
    try {
      return new Date(iso).toISOString().slice(0, 10);
    } catch {
      return iso;
    }
  };

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>🔗 Connect Channels</h2>

      {/* Buttons (زي ما عندك) */}
      <div className={styles.buttons}>
        <button
          className={`${styles.btn} ${styles.facebook}`}
          onClick={() => window.open(`${BACKEND}/connect/meta/start?tenant_id=${tenantId}&mode=facebook`, "meta_oauth", "width=520,height=720")}
        >
          Connect Facebook
        </button>

        <button
          className={`${styles.btn} ${styles.instagram}`}
          onClick={() => window.open(`${BACKEND}/connect/meta/start?tenant_id=${tenantId}&mode=instagram`, "meta_oauth", "width=520,height=720")}
        >
          Connect Instagram
        </button>

        <button
          className={`${styles.btn} ${styles.whatsapp}`}
          onClick={() => window.open(`${BACKEND}/connect/meta/start?tenant_id=${tenantId}&mode=whatsapp`, "_blank")}
        >
          Connect WhatsApp
        </button>
      </div>

      {/* Table */}
      <h3 className={styles.subTitle}>📡 Active Channels</h3>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Platform</th>
            <th>Name</th>
            <th>Connected At</th>
            <th>Tenant_id</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {(loading || channels.length === 0) && (
            <tr>
              <td colSpan={5} className={styles.empty}>
                {loading ? "Loading..." : "No active channels"}
              </td>
            </tr>
          )}

          {channels.map((ch) => (
            <tr key={ch.id}>
              <td>
                <span className={`${styles.badge} ${styles[ch.platform]}`}>
                  {ch.platform}
                </span>
              </td>
              <td>{ch.name}</td>
              <td>{fmtDate(ch.created_at)}</td>
              <td>{ch.tenant_id}</td>
              <td>
              <button
                className={`${styles.disconnect} ${styles.btn}`}
                onClick={() => disconnect(ch.id, ch.tenant_id)}
              >
                Disconnect
              </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
