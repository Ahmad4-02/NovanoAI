// frontend/src/components/Leads/LeadsBoardUI.tsx

import React, { useEffect, useRef } from "react";
import { DragDropContext, Droppable } from "@hello-pangea/dnd";
import { Share2 } from "lucide-react";

import styles from "../../pages/module/Leads.module.css";
import type { ColumnsState, Lead, Stage } from "./types";
import { COLUMN_ORDER, COLUMN_TITLES } from "./constants";
import LeadCard from "./LeadCard";

type StatusFilter = Stage | "ALL";

type Props = {
  // data
  visibleColumns: ColumnsState;
  totalVisible: number;

  // ui state
  loading: boolean;
  saving: boolean;
  error: string | null;

  // filters
  searchTerm: string;
  setSearchTerm: (v: string) => void;
  statusFilter: StatusFilter;
  setStatusFilter: (v: StatusFilter) => void;

  // drag
  isDragDisabled: boolean;
  onDragEnd: (result: any) => void;

  // actions
  onOpenLead: (lead: Lead) => void;
  onConvert: (lead: Lead, passportNumber: string) => void;
};

export default function LeadsBoardUI({
  visibleColumns,
  totalVisible,
  loading,
  saving,
  error,
  searchTerm,
  setSearchTerm,
  statusFilter,
  setStatusFilter,
  isDragDisabled,
  onDragEnd,
  onOpenLead,
  onConvert,
}: Props) {
  const boardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;

    let interval: number | null = null;

    const stopScroll = () => {
      if (interval !== null) {
        window.clearInterval(interval);
        interval = null;
      }
    };

    const startScroll = (dir: "left" | "right") => {
      stopScroll();
      interval = window.setInterval(() => {
        board.scrollLeft += dir === "right" ? 10 : -10;
      }, 16);
    };

    const leftEl = document.querySelector(`.${styles.scrollZoneLeft}`);
    const rightEl = document.querySelector(`.${styles.scrollZoneRight}`);

    const onEnterLeft = () => startScroll("left");
    const onEnterRight = () => startScroll("right");

    leftEl?.addEventListener("mouseenter", onEnterLeft);
    rightEl?.addEventListener("mouseenter", onEnterRight);
    leftEl?.addEventListener("mouseleave", stopScroll);
    rightEl?.addEventListener("mouseleave", stopScroll);

    return () => {
      stopScroll();
      leftEl?.removeEventListener("mouseenter", onEnterLeft);
      rightEl?.removeEventListener("mouseenter", onEnterRight);
      leftEl?.removeEventListener("mouseleave", stopScroll);
      rightEl?.removeEventListener("mouseleave", stopScroll);
    };
  }, []);

  return (
    <div className={styles.page}>
      {/* HEADER */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            <span className={styles.titleIcon}>
              <Share2 size={18} />
            </span>
            Leads Board
          </h1>

          {!loading && totalVisible === 0 && !error && (
            <p className="mt-1 text-sm text-gray-400">No leads found.</p>
          )}
        </div>

        <div className={styles.headerMeta}>
          {loading ? (
            <span className={styles.badgeMuted}>Loading...</span>
          ) : (
            <span className={styles.badgePrimary}>Leads: {totalVisible}</span>
          )}

          {saving && <span className={styles.badgeMuted}>Saving...</span>}
          <input
            type="text"
            placeholder="Search name, email, phone, tag..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-[#020617] border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-goldDark min-w-[220px]"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="bg-[#020617] border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-goldDark"
          >
            <option value="ALL">All stages</option>
            {COLUMN_ORDER.map((st) => (
              <option key={st} value={st}>
                {COLUMN_TITLES[st]}
              </option>
            ))}
          </select>

          {isDragDisabled && <span className={styles.badgeMuted}>Drag disabled</span>}
        </div>
      </header>

      {error && <div className={styles.error}>{error}</div>}

      {/* BOARD */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div className={styles.boardWrapper}>
          <div className={styles.scrollZoneLeft} />
          <div className={styles.scrollZoneRight} />

          <div className={styles.boardGrid} ref={boardRef}>
            {COLUMN_ORDER.filter((columnId) => columnId !== "student").map((columnId) => {
              const leads = visibleColumns[columnId] || [];

              return (
                <section key={columnId} className={`${styles.column} ${styles[`column${columnId}`]}`}>
                  <header className={styles.columnHeader}>
                    <span className={styles.columnTitle}>{COLUMN_TITLES[columnId]}</span>
                    <span className={styles.columnCount}>{leads.length}</span>
                  </header>

                  <Droppable droppableId={columnId} isDropDisabled={isDragDisabled}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`${styles.columnBody} ${snapshot.isDraggingOver ? styles.columnBodyActive : ""}`}
                      >
                        {leads.length === 0 ? (
                          <div className={styles.emptyState}>No leads here</div>
                        ) : (
                          leads.map((lead, index) => (
                            <LeadCard
                              key={lead.id}
                              lead={lead}
                              index={index}
                              isDragDisabled={isDragDisabled}
                              onOpen={() => onOpenLead(lead)}
                              onConvert={(passport) => onConvert(lead, passport)}
                            />
                          ))
                        )}

                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </section>
              );
            })}
          </div>
        </div>
      </DragDropContext>
    </div>
  );
}