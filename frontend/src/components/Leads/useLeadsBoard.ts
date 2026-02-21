// frontend/src/components/Leads/useLeadsBoard.ts

import { useCallback, useEffect, useMemo, useState } from "react";
import type { DropResult } from "@hello-pangea/dnd";
import type { ColumnsState, Lead, Stage } from "./types";
import { createEmptyColumns } from "./types";
import { COLUMN_ORDER, STAGE_SET } from "./constants";
import { fetchLeads, updateLeadStage, convertLeadToStudent, updateLead, uploadLeadFile } from "./api";
import type { LeadFileField } from "./api";
import toast from "react-hot-toast";

type StatusFilter = Stage | "ALL";

function toStage(raw: any): Stage {
  const s = String(raw || "new") as Stage;
  return STAGE_SET.has(s) ? s : "new";
}

function leadToText(lead: Lead): string {
  const tags = (lead.tags || []).join(" ");
  return `${lead.full_name || ""} ${lead.email || ""} ${lead.phone || ""} ${lead.source || ""} ${lead.label || ""} ${tags}`.toLowerCase();
}

function removeLeadFromColumns(prev: ColumnsState, leadId: string): ColumnsState {
  const next = { ...prev } as ColumnsState;
  for (const st of COLUMN_ORDER) {
    next[st] = (prev[st] || []).filter((l) => l.id !== leadId);
  }
  return next;
}

export function useLeadsBoard() {
  const [columns, setColumns] = useState<ColumnsState>(() => createEmptyColumns());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);

  // بدل uploadingDocFor (ملف واحد) صار عندنا ملفات متعددة
  // نخزن "leadId:field" لتحديد مين عم يرفع
  const [uploadingFor, setUploadingFor] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const list = await fetchLeads();

      const next = createEmptyColumns();
      for (const raw of list) {
        const stage = toStage((raw as any).stage);
        next[stage].push({ ...(raw as Lead), stage });
      }

      setColumns(next);
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Failed to load leads");
      setColumns(createEmptyColumns());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isDragDisabled = useMemo(() => {
    return Boolean(searchTerm.trim()) || statusFilter !== "ALL";
  }, [searchTerm, statusFilter]);

  const applySearch = useCallback(
    (items: Lead[]) => {
      const q = searchTerm.trim().toLowerCase();
      if (!q) return items;
      return items.filter((l) => leadToText(l).includes(q));
    },
    [searchTerm]
  );

const visibleColumns = useMemo(() => {
  const next = createEmptyColumns();

  for (const col of COLUMN_ORDER) {
    if (statusFilter !== "ALL" && col !== statusFilter) {
      next[col] = [];
      continue;
    }

    next[col] = applySearch(columns[col] || []);
  }

  return next;
}, [columns, statusFilter, applySearch]);

  const totalVisible = useMemo(() => {
    return COLUMN_ORDER.reduce((sum, c) => sum + (visibleColumns[c]?.length || 0), 0);
  }, [visibleColumns]);

  // تحديث lead محلياً + على DB
  const patchLead = useCallback(
    async (id: string, patch: Partial<Lead>) => {
      setColumns((prev) => {
        const next = { ...prev } as ColumnsState;
        for (const st of COLUMN_ORDER) {
          next[st] = (prev[st] || []).map((l) => (l.id === id ? { ...l, ...patch } : l));
        }
        return next;
      });

      try {
        setSaving(true);
        await updateLead(id, patch);
      } catch (e: any) {
        console.error(e);
        setError(e?.message || "Update failed");
        await load();
      } finally {
        setSaving(false);
      }
    },
    [load]
  );

  const onDragEnd = useCallback(
    async (result: DropResult) => {
      const { source, destination, draggableId } = result;

      if (isDragDisabled) return;
      if (!destination) return;
      if (source.droppableId === destination.droppableId && source.index === destination.index) return;

      const from = source.droppableId as Stage;
      const to = destination.droppableId as Stage;

      setColumns((prev) => {
        const sourceItems = [...(prev[from] || [])];
        const destItems = [...(prev[to] || [])];

        const [moved] = sourceItems.splice(source.index, 1);
        if (!moved) return prev;

        const updated = { ...moved, stage: to };
        destItems.splice(destination.index, 0, updated);

        return {
          ...prev,
          [from]: sourceItems,
          [to]: destItems,
        };
      });

      try {
        setSaving(true);
        await updateLeadStage(draggableId, to);
      } catch (e: any) {
        console.error(e);
        setError(e?.message || "Failed to move lead");
        await load();
      } finally {
        setSaving(false);
      }
    },
    [isDragDisabled, load]
  );

  const openLead = useCallback((lead: Lead) => setSelectedLead(lead), []);
  const closeLead = useCallback(() => setSelectedLead(null), []);

  // ✅ Convert: Insert student + update lead stage to "student"
  const convert = useCallback(
  async (lead: Lead, passportNumber: string) => {
    try {
      setSaving(true);

      await convertLeadToStudent(lead, passportNumber);

      // 🔁 انقله لعمود student داخل الـ state
      setColumns((prev) => {
        const next = removeLeadFromColumns(prev, lead.id);

        const updatedLead = { ...lead, stage: "student" as Stage };

        next.student = [...(next.student || []), updatedLead];

        return next;
      });

      setSelectedLead((curr) => (curr?.id === lead.id ? null : curr));

      toast.success("Student created successfully ✅");
    } catch (e: any) {
      console.error(e);
      setError(e?.message || "Conversion failed");
      toast.error("Conversion failed");
    } finally {
      setSaving(false);
    }
  },
  []
);

  /**
   * رفع ملف محدد وربطه بحقل محدد داخل leads
   * مثال: uploadFile(leadId, "passport_url", file)
   */
  const uploadFile = useCallback(
    async (leadId: string, field: LeadFileField, file: File) => {
      const key = `${leadId}:${field}`;
      try {
        setUploadingFor(key);
        setSaving(true);
        await uploadLeadFile(leadId, field, file);
        await load();
      } catch (e: any) {
        console.error(e);
        setError(e?.message || "Upload failed");
      } finally {
        setUploadingFor(null);
        setSaving(false);
      }
    },
    [load]
  );

  return {
    // data
    columns,
    visibleColumns,
    totalVisible,

    // ui state
    loading,
    saving,
    error,
    uploadingFor,

    // filters
    searchTerm,
    setSearchTerm,
    statusFilter,
    setStatusFilter,
    isDragDisabled,

    // modal
    selectedLead,
    openLead,
    closeLead,

    // actions
    load,
    onDragEnd,
    patchLead,
    convert,
    uploadFile,
  };
}