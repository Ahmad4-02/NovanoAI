import React, { useEffect, useMemo, useState } from "react";
import { X, Save, Edit2, Upload, FileText } from "lucide-react";
import toast from "react-hot-toast";
import styles from "./LeadDetailsModal.module.css";

import type { Lead, Stage } from "../Leads/types";
import { COLUMN_ORDER, COLUMN_TITLES, LABELS, TAGS } from "../Leads/constants";
import { updateLead, uploadLeadFile, fetchAgents } from "../Leads/api";
import type { LeadFileField } from "../Leads/api";

type LeadFormState = Partial<Lead>;
type Agent = { id: string; name: string };

interface LeadDetailsModalProps {
  lead: Lead;
  onClose: () => void;
  onUpdate: () => void;
}

function pickLeadPatch(formData: LeadFormState) {
  return {
    // ===== editable fields only =====
    full_name: formData.full_name ?? null,
    email: formData.email ?? null,
    phone: formData.phone ?? null,

    passport_number: formData.passport_number ?? null,
    father_name: formData.father_name ?? null,
    mother_name: formData.mother_name ?? null,
    place_of_birth: formData.place_of_birth ?? null,

    stage: (formData.stage ?? "new") as Stage,
    label: formData.label ?? null,
    tags: formData.tags ?? [],

    assigned_agent_id: formData.assigned_agent_id ?? null,

    date_of_birth: formData.date_of_birth ?? null,
    nationality: formData.nationality ?? null,
    gender: formData.gender ?? null,

    university: formData.university ?? null,
    major: formData.major ?? null,
    start_date: formData.start_date ?? null,

    applied_degree: formData.applied_degree ?? null,
    high_school_name: formData.high_school_name ?? null,
    high_school_country: formData.high_school_country ?? null,
    grade: formData.grade ?? null,
    program_name: formData.program_name ?? null,

    registrar_name: formData.registrar_name ?? null,
    application_status: formData.application_status ?? null,
    referred_by: formData.referred_by ?? null,

    notes: formData.notes ?? null,

    // files urls (upload sets them)
    photo_url: formData.photo_url ?? null,
    passport_url: formData.passport_url ?? null,
    transcript_url: formData.transcript_url ?? null,
    yos_certificate_url: formData.yos_certificate_url ?? null,
    language_certificate_url: formData.language_certificate_url ?? null,
    diploma_url: formData.diploma_url ?? null,

    updated_at: new Date().toISOString(),
  } as any;
}

function UploadRow({
  label,
  value,
  disabled,
  uploading,
  onUpload,
}: {
  label: string;
  value?: string | null;
  disabled: boolean;
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  return (
    <div className={styles.fieldFull}>
      <label className={styles.label}>{label}</label>

      <div className={styles.docRow}>
        <label className={`${styles.docBtn} ${disabled ? styles.disabled : ""}`}>
          <Upload size={16} />
          {uploading ? "Uploading..." : "Upload"}
          <input
            type="file"
            className={styles.hiddenFile}
            disabled={disabled || uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUpload(file);
              e.currentTarget.value = "";
            }}
          />
        </label>

        {value ? (
          <a className={styles.docLink} href={value} target="_blank" rel="noreferrer">
            <FileText size={16} />
            View document
          </a>
        ) : (
          <span className={styles.docHint}>No document uploaded</span>
        )}
      </div>
    </div>
  );
}

type TextFieldCfg = {
  key: keyof LeadFormState;
  label: string;
  full?: boolean;
};

type DateFieldCfg = {
  key: keyof LeadFormState;
  label: string;
  type: "date";
};

type NumberFieldCfg = {
  key: keyof LeadFormState;
  label: string;
  type: "number";
  step?: string;
};

type FieldCfg = TextFieldCfg | DateFieldCfg | NumberFieldCfg;

function FieldRenderer({
  cfg,
  formData,
  setFormData,
  disabled,
}: {
  cfg: FieldCfg;
  formData: LeadFormState;
  setFormData: React.Dispatch<React.SetStateAction<LeadFormState>>;
  disabled: boolean;
}) {
  const isFull = "full" in cfg && cfg.full;

  const common = {
    disabled,
    className: styles.input,
    value: (formData as any)[cfg.key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = e.target.value;

      // number
      if ("type" in cfg && cfg.type === "number") {
        setFormData((p) => ({
          ...p,
          [cfg.key]: v === "" ? null : Number(v),
        }));
        return;
      }

      // date
      if ("type" in cfg && cfg.type === "date") {
        setFormData((p) => ({
          ...p,
          [cfg.key]: v,
        }));
        return;
      }

      // text
      setFormData((p) => ({
        ...p,
        [cfg.key]: v,
      }));
    },
  };

  return (
    <div className={isFull ? styles.fieldFull : styles.field}>
      <label className={styles.label}>{cfg.label}</label>

      {"type" in cfg && cfg.type === "date" ? (
        <input
          type="date"
          {...common}
          value={String((formData as any)[cfg.key] ?? "").slice(0, 10)}
        />
      ) : "type" in cfg && cfg.type === "number" ? (
        <input type="number" step={cfg.step ?? "1"} {...common} />
      ) : (
        <input {...common} />
      )}
    </div>
  );
}

export default function LeadDetailsModal({ lead, onClose, onUpdate }: LeadDetailsModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<LeadFormState>({ ...lead });
  const [loading, setLoading] = useState(false);

  const [agents, setAgents] = useState<Agent[]>([]);
  const [uploadingField, setUploadingField] = useState<LeadFileField | null>(null);

  useEffect(() => {
    setFormData({ ...lead });
    setIsEditing(false);
  }, [lead]);

  useEffect(() => {
    let alive = true;
    fetchAgents()
      .then((list) => {
        if (alive) setAgents(list);
      })
      .catch(() => {
        if (alive) setAgents([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  const assignedName = useMemo(() => {
    if (!formData.assigned_agent_id) return "";
    return agents.find((a) => String(a.id) === String(formData.assigned_agent_id))?.name || "";
  }, [agents, formData.assigned_agent_id]);

  const handleUpload = async (field: LeadFileField, file: File) => {
    setUploadingField(field);
    try {
      const url = await uploadLeadFile(lead.id, field, file);
      setFormData((prev) => ({ ...prev, [field]: url } as any));
      toast.success("Document uploaded");
      onUpdate();
    } catch (e: any) {
      toast.error("Upload failed: " + (e?.message || "Unknown error"));
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      await updateLead(lead.id, pickLeadPatch(formData));
      toast.success("Lead updated successfully");
      setIsEditing(false);
      onUpdate();
    } catch (e: any) {
      toast.error("Update failed: " + (e?.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  };

  // ====== Configs ======
  const personalFields: FieldCfg[] = [
    { key: "full_name", label: "Full Name" },
    { key: "passport_number", label: "Passport Number" },
    { key: "email", label: "Email Address" },
    { key: "phone", label: "Phone" },
    { key: "date_of_birth", label: "Date of Birth", type: "date" },
    { key: "place_of_birth", label: "Place of Birth" },
    { key: "father_name", label: "Father Name" },
    { key: "mother_name", label: "Mother Name" },
    { key: "nationality", label: "Nationality" },
    { key: "gender", label: "Gender" },
  ];

  const academicFields: FieldCfg[] = [
    { key: "university", label: "University" },
    { key: "major", label: "Major" },
    { key: "start_date", label: "Start Date", type: "date" },
    { key: "applied_degree", label: "Applied Degree" },
    { key: "high_school_name", label: "High School Name" },
    { key: "high_school_country", label: "High School Country" },
    { key: "grade", label: "Grade", type: "number", step: "0.01" },
    { key: "program_name", label: "Program Name" },
  ];

  const statusFields: FieldCfg[] = [
    { key: "registrar_name", label: "Registrar Name" },
    { key: "application_status", label: "Application Status" },
    { key: "referred_by", label: "Referred By (Supervisor ID)", type: "number", step: "1" },
  ];

  const fileFields: { key: LeadFileField; label: string }[] = [
    { key: "photo_url", label: "Photo" },
    { key: "passport_url", label: "Passport" },
    { key: "transcript_url", label: "Transcript" },
    { key: "yos_certificate_url", label: "YÖS Certificate" },
    { key: "language_certificate_url", label: "Language Certificate" },
    { key: "diploma_url", label: "Diploma" },
  ];

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>
            <Edit2 size={20} className={styles.titleIcon} />
            Lead Details
          </h2>

          <button onClick={onClose} className={styles.closeBtn} aria-label="Close">
            <X size={22} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* ===== Personal ===== */}
          {personalFields.map((cfg) => (
            <FieldRenderer
              key={String(cfg.key)}
              cfg={cfg}
              formData={formData}
              setFormData={setFormData}
              disabled={!isEditing}
            />
          ))}

          {/* ===== Stage / Assignment ===== */}
          <div className={styles.field}>
            <label className={styles.label}>Stage</label>
            <select
              disabled={!isEditing}
              className={styles.input}
              value={(formData.stage ?? "new") as Stage}
              onChange={(e) => setFormData((p) => ({ ...p, stage: e.target.value as Stage }))}
            >
              {COLUMN_ORDER.map((s) => (
                <option key={s} value={s}>
                  {COLUMN_TITLES[s] ?? s}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Assigned Agent</label>
            <select
              disabled={!isEditing}
              className={styles.input}
              value={formData.assigned_agent_id ?? ""}
              onChange={(e) => setFormData((p) => ({ ...p, assigned_agent_id: e.target.value || null }))}
            >
              <option value="">Unassigned</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {!isEditing && assignedName ? <div className={styles.hint}>Assigned: {assignedName}</div> : null}
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Label</label>
            <select
              disabled={!isEditing}
              className={styles.input}
              value={formData.label ?? ""}
              onChange={(e) => setFormData((p) => ({ ...p, label: e.target.value || null }))}
            >
              <option value="">None</option>
              {LABELS.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>

          {/* ===== Tag ===== */}
          <div className={styles.field}>
            <label className={styles.label}>Tag</label>
            <select
              disabled={!isEditing}
              className={styles.input}
              value={formData.tags?.[0] ?? ""}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  tags: e.target.value ? [e.target.value] : [],
                }))
              }
            >
              <option value="">None</option>
              {TAGS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {/* ===== Read-only fields ===== */}
          <div className={styles.field}>
            <label className={styles.label}>Source</label>
            <input disabled readOnly className={styles.input} value={formData.source ?? ""} />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Created Source</label>
            <input disabled readOnly className={styles.input} value={formData.created_source ?? ""} />
          </div>

          {/* ===== Academic ===== */}
          {academicFields.map((cfg) => (
            <FieldRenderer
              key={String(cfg.key)}
              cfg={cfg}
              formData={formData}
              setFormData={setFormData}
              disabled={!isEditing}
            />
          ))}

          {/* ===== Status/Admin ===== */}
          {statusFields.map((cfg) => (
            <FieldRenderer
              key={String(cfg.key)}
              cfg={cfg}
              formData={formData}
              setFormData={setFormData}
              disabled={!isEditing}
            />
          ))}

          {/* ===== Avatar (read-only) ===== */}
          <div className={styles.fieldFull}>
            <label className={styles.label}>Avatar</label>
            <div className={styles.avatarWrapper}>
              {formData.avatar_url ? (
                <img src={formData.avatar_url} alt="Student avatar" className={styles.avatarImage} />
              ) : (
                <div className={styles.avatarPlaceholder}>No Avatar</div>
              )}
            </div>
          </div>

          {/* ===== Documents ===== */}
          {fileFields.map((f) => (
            <UploadRow
              key={f.key}
              label={f.label}
              value={(formData as any)[f.key]}
              disabled={!isEditing}
              uploading={uploadingField === f.key}
              onUpload={(file) => handleUpload(f.key, file)}
            />
          ))}

          {/* ===== Notes ===== */}
          <div className={styles.fieldFull}>
            <label className={styles.label}>Notes</label>
            <textarea
              disabled={!isEditing}
              rows={4}
              className={`${styles.input} ${styles.textarea}`}
              value={formData.notes ?? ""}
              onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
            />
          </div>

          {/* ===== Metadata (read-only) ===== */}
          <div className={styles.meta}>
            <p>
              ID: <span className={styles.metaAccent}>{lead.id}</span>
            </p>
            <p>Created: {formData.created_at ? new Date(formData.created_at).toLocaleString() : "—"}</p>
            <p>Updated: {formData.updated_at ? new Date(formData.updated_at).toLocaleString() : "—"}</p>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.footer}>
          {!isEditing ? (
            <button onClick={() => setIsEditing(true)} className={styles.primaryBtn}>
              <Edit2 size={18} /> Edit Data
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  setIsEditing(false);
                  setFormData({ ...lead });
                }}
                className={styles.secondaryBtn}
              >
                Cancel
              </button>

              <button onClick={handleSave} disabled={loading} className={styles.saveBtn}>
                <Save size={18} /> {loading ? "Saving..." : "Save Changes"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}