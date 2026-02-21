// frontend/src/components/Leads/api.ts

import { supabase } from "../../supabase/supabaseClient";
import type { Lead, Stage } from "./types";
import { STORAGE_BUCKET } from "./constants";

export type Agent = {
  id: string;
  name: string;
};
export async function fetchLeads(): Promise<Lead[]> {
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data || []) as Lead[];
}

export async function fetchAgents(): Promise<{ id: string; name: string }[]> {
  const { data, error } = await supabase
    .from("UsersTable")
    .select("id, FullName, Email, Photo")
    .order("FullName", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((u: any) => ({
    id: String(u.id),
    name: String(u.FullName ?? "Unknown"),
  }));
}

export async function updateLead(id: string, patch: Partial<Lead>): Promise<void> {
  const { error } = await supabase.from("leads").update(patch).eq("id", id);
  if (error) throw error;
}


export async function updateLeadStage(id: string, stage: Stage): Promise<void> {
  const { error } = await supabase.from("leads").update({ stage }).eq("id", id);
  if (error) throw error;
}

export async function convertLeadToStudent(
  lead: Lead,
  passportNumber: string
): Promise<number | null> {
  if (!passportNumber || passportNumber.trim() === "") {
    throw new Error("Passport number is required");
  }

  const studentPayload = {
    FullName: lead.full_name ?? "",
    PhoneNumber: lead.phone ?? "",
    Email: lead.email ?? "",

    PassportNumber: passportNumber,

    DateofBirth: lead.date_of_birth ?? null,
    Nationality: lead.nationality ?? null,
    Gender: lead.gender ?? null,
    University: lead.university ?? null,
    Major: lead.major ?? null,
    StartDate: lead.start_date ?? null,

    ApplicationStatus: "NewLead",
    createdat: new Date().toISOString().split("T")[0],

    lead_id: lead.id,
  };

  // 1️⃣ Insert student
  const { data: inserted, error: insertError } = await supabase
    .from("StudentsTable")
    .insert([studentPayload])
    .select("id")
    .single();

  if (insertError) throw insertError;

  // 2️⃣ Update lead stage instead of deleting
  const { error: updateError } = await supabase
    .from("leads")
    .update({ stage: "student" }) // غير الاسم إذا عندك stage مختلفة
    .eq("id", lead.id);

  if (updateError) throw updateError;

  return inserted?.id ?? null;
}

export type LeadFileField =
  | "photo_url"
  | "passport_url"
  | "transcript_url"
  | "yos_certificate_url"
  | "language_certificate_url"
  | "diploma_url";

export async function uploadLeadFile(
  leadId: string,
  field: LeadFileField,
  file: File
): Promise<string> {
  const ext = file.name.split(".").pop() || "file";
  const safeId =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const path = `${leadId}/${field}/${safeId}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: false, cacheControl: "3600" });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  const publicUrl = data.publicUrl;

  await updateLead(leadId, { [field]: publicUrl } as any);

  return publicUrl;
}