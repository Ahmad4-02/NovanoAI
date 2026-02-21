import type { Stage } from "./types";

export const COLUMN_ORDER: Stage[] = ["new", "contacted", "qualified", "proposal", "won", "lost","student"];

export const COLUMN_TITLES: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal: "Proposal",
  won: "Won",
  lost: "Lost",
  student: "Student",
};

export const LABELS = ["Hot", "Warm", "Cold", "VIP"] as const;

export const TAGS = ["FollowUp", "Scholarship", "Urgent", "International"] as const;

/**
 * اسم Storage Bucket في Supabase
 */
export const STORAGE_BUCKET = "lead-documents";

export const STAGE_SET = new Set<Stage>(COLUMN_ORDER);