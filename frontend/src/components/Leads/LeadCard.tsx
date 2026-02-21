// frontend/src/components/Leads/LeadCard.tsx

import React, { useMemo, useState } from "react";
import { Draggable } from "@hello-pangea/dnd";
import { Mail, Phone, UserPlus } from "lucide-react";

import type { Lead } from "./types";
import styles from "../../pages/module/Leads.module.css";
import ConvertLeadModal from "./ConvertLeadModal";

type Props = {
  lead: Lead;
  index: number;
  isDragDisabled: boolean;

  onOpen: () => void;
  onConvert: (passportNumber: string) => void;
};

export default function LeadCard({ lead, index, isDragDisabled, onOpen, onConvert }: Props) {
  const tags = lead.tags || [];

  const displayName = lead.full_name?.trim() ? lead.full_name : "Unnamed Lead";
  const source = (lead.source || "source").toUpperCase();

  const [showConvertModal, setShowConvertModal] = useState(false);

  // بدون قائمة Agents حالياً، نعرض Unassigned أو جزء من ID
  const agentLabel = useMemo(() => {
    if (!lead.assigned_agent_id) return "Unassigned";
    const s = String(lead.assigned_agent_id);
    return s.length > 10 ? `${s.slice(0, 6)}…` : s;
  }, [lead.assigned_agent_id]);

  const hasEmail = Boolean(lead.email?.trim());
  const hasPhone = Boolean(lead.phone?.trim());

  return (
    <>
      <Draggable draggableId={lead.id} index={index} isDragDisabled={isDragDisabled}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.dragHandleProps}
            {...provided.draggableProps}
            className={`${styles.cardWrapper} ${snapshot.isDragging ? styles.cardWrapperDragging : ""}`}
            onClick={onOpen}
            role="button"
            tabIndex={0}
          >
            {/* Top row */}
            <div className={styles.leadTopRow}>
              <div className={styles.leadName}>{displayName}</div>
              <div className={styles.sourceBadge}>{source}</div>
            </div>

            {/* Info */}
            <div className={styles.leadInfo}>
              <div className={styles.leadLine} style={{ opacity: hasEmail ? 1 : 0.6 }}>
                <Mail size={12} />
                <span>{hasEmail ? lead.email : "—"}</span>
              </div>
              <div className={styles.leadLine} style={{ opacity: hasPhone ? 1 : 0.6 }}>
                <Phone size={12} />
                <span>{hasPhone ? lead.phone : "—"}</span>
              </div>
            </div>

            {/* Meta badges */}
            <div className={styles.metaBadges}>
              {lead.label ? <span className={styles.metaBadge}>{lead.label}</span> : null}
              <span className={styles.metaBadgeMuted}>{agentLabel}</span>
            </div>

            {/* Tags preview */}
            {tags.length > 0 ? (
              <div className={styles.tagsRow} onClick={(e) => e.stopPropagation()}>
                {tags.slice(0, 2).map((t) => (
                  <span key={t} className={styles.tagPill}>
                    {t}
                  </span>
                ))}
                {tags.length > 2 ? <span className={styles.tagMore}>+{tags.length - 2}</span> : null}
              </div>
            ) : null}

            {/* Actions row */}
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <div className="flex-1" />

              {/* Convert */}
              <button
                type="button"
                className={styles.convertBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowConvertModal(true);
                }}
                title="Convert to Student (Lead will be removed)"
              >
                <UserPlus size={14} />
                Convert
              </button>
            </div>
          </div>
        )}
      </Draggable>

      {showConvertModal && (
        <ConvertLeadModal
          onClose={() => setShowConvertModal(false)}
          onConfirm={(passport) => {
            setShowConvertModal(false);
            onConvert(passport);
          }}
        />
      )}
    </>
  );
}