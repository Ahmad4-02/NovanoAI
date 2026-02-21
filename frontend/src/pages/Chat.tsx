import { useEffect, useMemo, useState } from "react";
import styles from "./module/Chat.module.css";

type Conversation = {
  id: string;
  name: string;
  avatar?: string | null;
  lastText: string;
  lastAt: string;
  unread: number;

  // optional linking fields (if your API provides them)
  leadId?: string | null;
  external_user_id?: string | null;
};

type Msg = {
  id: string;
  fromMe: boolean;
  text: string;
  at: string;
};

type Lead = {
  id: string;
  source: string;
  external_user_id: string | null;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  stage: string;
  created_source: string;
  created_by: string | null;
  notes: string | null;
  created_at: string | null;
  updated_at: string | null;

  name: string | null;
  avatar_url: string | null;
  label: string | null;
  tags: string[] | null;
  assigned_agent_id: string | null;

  date_of_birth: string | null;
  nationality: string | null;
  gender: string | null;
  phone_number: string | null;

  university: string | null;
  major: string | null;
  start_date: string | null;

  passport_number: string | null;
  father_name: string | null;
  mother_name: string | null;
  place_of_birth: string | null;

  applied_degree: string | null;

  high_school_name: string | null;
  high_school_country: string | null;
  grade: string | null;

  program_name: string | null;

  photo_url: string | null;
  passport_url: string | null;
  transcript_url: string | null;
  yos_certificate_url: string | null;
  language_certificate_url: string | null;
  diploma_url: string | null;

  registrar_name: string | null;
  application_status: string | null;
  referred_by: string | null;
};

const API = import.meta.env.VITE_API_URL || "";

export default function Chat() {
  const [q, setQ] = useState("");
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");

  const [lead, setLead] = useState<Lead | null>(null);
  const [leadLoading, setLeadLoading] = useState(false);

  // Fetch Conversations
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await fetch(`${API}/conversations`);
        const data = await res.json();
        setConversations(data);
        if (data.length > 0) setActiveId((prev) => prev ?? data[0].id);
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

  // Fetch Lead Info (based on conversation)
  useEffect(() => {
    if (!activeId) {
      setLead(null);
      return;
    }

    const activeConv = conversations.find((c) => c.id === activeId);
    const leadId = activeConv?.leadId ?? null;
    const externalUserId = activeConv?.external_user_id ?? null;

 
    const url = leadId ? `${API}/leads/${leadId}` : "";

    if (!url) {
      setLead(null);
      return;
    }

    let alive = true;
    setLeadLoading(true);

    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Lead fetch failed: ${res.status}`);
        const data = await res.json();
        if (alive) setLead(data);
      } catch (err) {
        console.error("Error fetching lead", err);
        if (alive) setLead(null);
      } finally {
        if (alive) setLeadLoading(false);
      }
    })();

    return () => {
      alive = false;
    };
  }, [activeId, conversations]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return conversations;
    return conversations.filter((c) => c.name.toLowerCase().includes(s));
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

  const leadDisplayName =
    lead?.full_name?.trim() ||
    lead?.name?.trim() ||
    active?.name?.trim() ||
    "—";

  return (
    <div className={styles.container}>
      {/* LEFT: Conversations */}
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
                    <div className={styles.lastText}>{c.lastText || " "}</div>

                    {c.unread > 0 && (
                      <div className={styles.unread}>{c.unread}</div>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MIDDLE: Messages */}
      <div className={styles.chatArea}>
        <div className={styles.chatHeader}>
          <div className={styles.headerAvatar}>
            {active?.avatar ? (
              <img src={active.avatar} alt={active.name} />
            ) : (
              <span>{(active?.name?.trim()?.[0] ?? "—").toUpperCase()}</span>
            )}
          </div>
          <div className={styles.headerName}>{active?.name ?? "—"}</div>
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

      {/* RIGHT: Lead Info */}
      <div className={styles.infoPanel}>
        <div className={styles.infoHeader}>
          <div className={styles.infoAvatar}>
            {lead?.avatar_url ? (
              <img src={lead.avatar_url} alt={leadDisplayName} />
            ) : (
              <span>{(leadDisplayName?.[0] ?? "—").toUpperCase()}</span>
            )}
          </div>
          <div className={styles.infoTitle}>
            <div className={styles.infoName}>{leadDisplayName}</div>
            <div className={styles.infoSub}>
              {leadLoading ? "Loading..." : lead?.stage ?? "—"}
            </div>
          </div>
        </div>

        <div className={styles.infoBody}>
          <InfoRow label="Full Name" value={lead?.full_name} />
          <InfoRow label="Name" value={lead?.name} />
          <InfoRow label="Avatar URL" value={lead?.avatar_url} />
          <InfoRow label="Label" value={lead?.label} />
          <InfoRow label="Tags" value={lead?.tags?.join(", ")} />
          <InfoRow label="Assigned Agent ID" value={lead?.assigned_agent_id} />

          <InfoRow label="Date of Birth" value={lead?.date_of_birth} />
          <InfoRow label="Nationality" value={lead?.nationality} />
          <InfoRow label="Gender" value={lead?.gender} />
          <InfoRow label="Phone Number" value={lead?.phone_number} />

          <InfoRow label="University" value={lead?.university} />
          <InfoRow label="Major" value={lead?.major} />
          <InfoRow label="Start Date" value={lead?.start_date} />

          <InfoRow label="Passport Number" value={lead?.passport_number} />
          <InfoRow label="Father Name" value={lead?.father_name} />
          <InfoRow label="Mother Name" value={lead?.mother_name} />
          <InfoRow label="Place of Birth" value={lead?.place_of_birth} />

          <InfoRow label="Applied Degree" value={lead?.applied_degree} />
          <InfoRow label="High School Name" value={lead?.high_school_name} />
          <InfoRow label="High School Country" value={lead?.high_school_country} />
          <InfoRow label="Grade" value={lead?.grade} />

          <InfoRow label="Program Name" value={lead?.program_name} />

          <InfoRow label="Photo URL" value={lead?.photo_url} />
          <InfoRow label="Passport URL" value={lead?.passport_url} />
          <InfoRow label="Transcript URL" value={lead?.transcript_url} />
          <InfoRow label="YOS Certificate URL" value={lead?.yos_certificate_url} />
          <InfoRow label="Language Certificate URL" value={lead?.language_certificate_url} />
          <InfoRow label="Diploma URL" value={lead?.diploma_url} />

          <InfoRow label="Registrar Name" value={lead?.registrar_name} />
          <InfoRow label="Application Status" value={lead?.application_status} />
          <InfoRow label="Referred By" value={lead?.referred_by} />
          <InfoRow label="Notes" value={lead?.notes} />

          <div className={styles.notesBox}>
            <div className={styles.notesLabel}>Notes</div>
            <div className={styles.notesText}>{lead?.notes?.trim() || "—"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className={styles.infoRow}>
      <div className={styles.infoLabel}>{label}</div>
      <div className={styles.infoValue}>{value?.toString()?.trim() || "—"}</div>
    </div>
  );
}
