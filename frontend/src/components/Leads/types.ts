export const STAGES = ["new", "contacted", "qualified", "proposal", "won", "lost","student",] as const;

export type Stage = (typeof STAGES)[number];

export interface Lead {
  id: string;

  // ===== Core =====
  source: string;
  stage: Stage;

  full_name?: string | null;
  phone?: string | null;
  email?: string | null;

  notes?: string | null;

  created_at?: string | null;
  updated_at?: string | null;

  created_source?: string | null;
  created_by?: string | null;

  // ===== Personal =====
  date_of_birth?: string | null;
  nationality?: string | null;
  gender?: string | null;

  father_name?: string | null;
  mother_name?: string | null;
  place_of_birth?: string | null;

  passport_number?: string | null;

  // ===== Education =====
  university?: string | null;
  major?: string | null;
  start_date?: string | null;

  applied_degree?: string | null;
  high_school_name?: string | null;
  high_school_country?: string | null;
  grade?: number | null;
  program_name?: string | null;

  // ===== CRM =====
  label?: string | null;
  tags?: string[] | null;
  assigned_agent_id?: string | null;
  registrar_name?: string | null;
  application_status?: string | null;
  referred_by?: number | null;

  // ===== Files (URLs) =====
  avatar_url?: string | null; // صورة عامة
  photo_url?: string | null;
  passport_url?: string | null;
  transcript_url?: string | null;
  yos_certificate_url?: string | null;
  language_certificate_url?: string | null;
  diploma_url?: string | null;
}

export type ColumnsState = Record<Stage, Lead[]>;

export function createEmptyColumns(): ColumnsState {
  return {
    new: [],
    contacted: [],
    qualified: [],
    proposal: [],
    won: [],
    lost: [],
    student:[],
  };
}