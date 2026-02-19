import { useEffect, useMemo, useState } from "react";

type Conversation = {
  id: string;
  name: string;
  avatar?: string | null;
  lastText: string;
  lastAt: string;
  unread: number;
};

type Msg = {
  id: string;
  fromMe: boolean;
  text: string;
  at: string;
};

const API = import.meta.env.VITE_API_URL || "";

export default function Chat() {
  const [q, setQ] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");

  // ===============================
  // Fetch Conversations (once)
  // ===============================
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await fetch(`${API}/conversations`);
        const data = await res.json();
        setConversations(data);

        if (data.length > 0) {
          setActiveId((prev) => prev ?? data[0].id);
        }
      } catch (err) {
        console.error("Error fetching conversations", err);
      }
    };

    fetchConversations();
  }, []);

  // ===============================
  // Fetch Messages (polling)
  // ===============================
  useEffect(() => {
    if (!activeId) return;

    let alive = true;

    const fetchMessages = async () => {
      try {
        const res = await fetch(`${API}/messages/${activeId}`);
        const data = await res.json();
        if (alive) setMessages(data);
      } catch (err) {
        console.error("Error fetching messages", err);
      }
    };

    // first load immediately
    fetchMessages();

    // polling each 2 seconds
    const t = setInterval(fetchMessages, 2000);

    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [activeId]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return conversations;
    return conversations.filter((c) => c.name.toLowerCase().includes(s));
  }, [q, conversations]);

  const active = conversations.find((c) => c.id === activeId);

  const onSend = async () => {
  const text = draft.trim();
  if (!text || !activeId) return;

  try {
    const resp = await fetch(`${API}/send/meta`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeId,
        text,
      }),
    });

    if (!resp.ok) {
      const errBody = await resp.text().catch(() => "");
      console.error("Send failed:", resp.status, errBody);
      return;
    }

    setDraft("");

    // optional: fetch immediately after sending (faster UX)
    try {
      const res = await fetch(`${API}/messages/${activeId}`);
      const data = await res.json();
      setMessages(data);
    } catch {}
  } catch (err) {
    console.error("Send error", err);
  }
};


  return (
    <div
      style={{
        height: "100vh",
        display: "flex",
        background: "#0b141a",
        color: "#e9edef",
      }}
    >
      {/* LEFT */}
      <div
        style={{
          width: 360,
          borderRight: "1px solid #1f2c33",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ padding: 12, borderBottom: "1px solid #1f2c33" }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Inbox</div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search..."
            style={{
              marginTop: 10,
              width: "100%",
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid #1f2c33",
              background: "#111b21",
              color: "#e9edef",
            }}
          />
        </div>

        <div style={{ overflow: "auto" }}>
          {filtered.map((c) => {
            const activeRow = c.id === activeId;

            const timeLabel = c.lastAt
              ? new Date(c.lastAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            const initial = (c.name?.trim()?.[0] ?? "?").toUpperCase();

            return (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  padding: 12,
                  border: "none",
                  borderBottom: "1px solid #1f2c33",
                  background: activeRow ? "#111b21" : "transparent",
                  color: "#e9edef",
                  cursor: "pointer",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {/* Avatar */}
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: "#2a3942",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {c.avatar ? (
                      <img
                        src={c.avatar}
                        alt={c.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                      />
                    ) : (
                      <span>{initial}</span>
                    )}
                  </div>

                  {/* Texts */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 700,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.name}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.7, flexShrink: 0 }}>
                        {timeLabel}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 10,
                        marginTop: 6,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 13,
                          opacity: 0.8,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {c.lastText || " "}
                      </div>

                      {c.unread > 0 && (
                        <div
                          style={{
                            minWidth: 22,
                            height: 22,
                            borderRadius: 11,
                            background: "#00a884",
                            display: "grid",
                            placeItems: "center",
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#0b141a",
                            flexShrink: 0,
                          }}
                        >
                          {c.unread}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div
          style={{
            padding: 12,
            borderBottom: "1px solid #1f2c33",
            background: "#111b21",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* Header avatar */}
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "#2a3942",
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                flexShrink: 0,
              }}
            >
              {active?.avatar ? (
                <img
                  src={active.avatar}
                  alt={active.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                <span>{(active?.name?.trim()?.[0] ?? "—").toUpperCase()}</span>
              )}
            </div>

            <div style={{ fontWeight: 800, fontSize: 16 }}>
              {active?.name ?? "—"}
            </div>
          </div>
        </div>

        <div style={{ flex: 1, padding: 16, overflow: "auto" }}>
          {messages.map((m) => (
            <div
              key={m.id}
              style={{
                display: "flex",
                justifyContent: m.fromMe ? "flex-end" : "flex-start",
                marginBottom: 10,
              }}
            >
              <div
                style={{
                  maxWidth: 520,
                  padding: "10px 12px",
                  borderRadius: 14,
                  background: m.fromMe ? "#005c4b" : "#202c33",
                  lineHeight: 1.4,
                }}
              >
                <div style={{ fontSize: 14 }}>{m.text}</div>

                <div
                  style={{
                    fontSize: 11,
                    opacity: 0.6,
                    marginTop: 6,
                    textAlign: "right",
                  }}
                >
                  {new Date(m.at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: 12,
            borderTop: "1px solid #1f2c33",
            background: "#111b21",
            display: "flex",
            gap: 10,
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message..."
            style={{
              flex: 1,
              padding: "12px 14px",
              borderRadius: 999,
              border: "1px solid #1f2c33",
              background: "#0b141a",
              color: "#e9edef",
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSend();
            }}
          />
          <button
            onClick={onSend}
            style={{
              padding: "0 16px",
              borderRadius: 999,
              border: "none",
              background: "#00a884",
              color: "#0b141a",
              fontWeight: 900,
              cursor: "pointer",
            }}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
