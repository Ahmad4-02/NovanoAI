import { useEffect, useMemo, useState } from "react";
import styles from "./Chat.module.css";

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

  // Fetch Conversations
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

  // Fetch Messages (polling)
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

    fetchMessages();
    const t = setInterval(fetchMessages, 2000);

    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [activeId]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return conversations;
    return conversations.filter((c) =>
      c.name.toLowerCase().includes(s)
    );
  }, [q, conversations]);

  const active = conversations.find((c) => c.id === activeId);

  const onSend = async () => {
  const text = draft.trim();
  if (!text || !activeId) return;

  setDraft("");

  try {
    await fetch(`${API}/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: activeId,
        text, 
      }),
    });
  } catch (err) {
    console.error("Send error", err);

    setDraft(text);
  }
};


  return (
    <div className={styles.container}>
      {/* LEFT */}
      <div className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <div className={styles.title}>Inbox</div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search..."
            className={styles.search}
          />
        </div>

        <div className={styles.conversationList}>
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
                className={`${styles.conversationItem} ${
                  activeRow ? styles.activeConversation : ""
                }`}
              >
                <div className={styles.avatar}>
                  {c.avatar ? (
                    <img src={c.avatar} alt={c.name} />
                  ) : (
                    <span>{initial}</span>
                  )}
                </div>

                <div className={styles.conversationContent}>
                  <div className={styles.conversationTop}>
                    <div className={styles.name}>{c.name}</div>
                    <div className={styles.time}>{timeLabel}</div>
                  </div>

                  <div className={styles.conversationBottom}>
                    <div className={styles.lastText}>
                      {c.lastText || " "}
                    </div>

                    {c.unread > 0 && (
                      <div className={styles.unread}>
                        {c.unread}
                      </div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* RIGHT */}
      <div className={styles.chatArea}>
        <div className={styles.chatHeader}>
          <div className={styles.headerAvatar}>
            {active?.avatar ? (
              <img src={active.avatar} alt={active.name} />
            ) : (
              <span>
                {(active?.name?.trim()?.[0] ?? "—").toUpperCase()}
              </span>
            )}
          </div>
          <div className={styles.headerName}>
            {active?.name ?? "—"}
          </div>
        </div>

        <div className={styles.messages}>
          {messages.map((m) => (
            <div
              key={m.id}
              className={`${styles.messageRow} ${
                m.fromMe ? styles.fromMe : styles.fromOther
              }`}
            >
              <div className={styles.messageBubble}>
                <div>{m.text}</div>
                <div className={styles.messageTime}>
                  {new Date(m.at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.inputArea}>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message..."
            className={styles.input}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSend();
            }}
          />
          <button onClick={onSend} className={styles.sendButton}>
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
