import React from "react";
import { X, Edit2, FileText } from "lucide-react";
import styles from "./StudentDetailsModal.module.css";
import {type Student, COLUMN_TITLES, type ApplicationStatus } from "./types";

function ReadonlyField({ label, value }: { label: string; value?: any }) {
  return (
    <div className={styles.field}>
      <label className={styles.label}>{label}</label>
      <input className={styles.input} disabled readOnly value={value ?? ""} />
    </div>
  );
}

function ReadonlyFieldFull({ label, value }: { label: string; value?: any }) {
  return (
    <div className={styles.fieldFull}>
      <label className={styles.label}>{label}</label>
      <input className={styles.input} disabled readOnly value={value ?? ""} />
    </div>
  );
}

function DocRow({ label, url }: { label: string; url?: string | null }) {
  return (
    <div className={styles.fieldFull}>
      <label className={styles.label}>{label}</label>
      <div className={styles.docRow}>
        {url ? (
          <a className={styles.docLink} href={url} target="_blank" rel="noreferrer">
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

export default function StudentDetailsModal({
  student,
  onClose,
}: {
  student: Student;
  onClose: () => void;
}) {
  const statusKey = (student.admission_status ?? "New") as ApplicationStatus;
  const statusLabel = COLUMN_TITLES[statusKey] ?? statusKey;

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.header}>
          <h2 className={styles.title}>
            <Edit2 size={20} className={styles.titleIcon} />
            Student Details
          </h2>

          <button onClick={onClose} className={styles.closeBtn} aria-label="Close">
            <X size={22} />
          </button>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* بيانات من StudentsTable */}
          <ReadonlyField label="Full Name" value={student.FullName || student.student_name} />
          <ReadonlyField label="Passport Number" value={student.PassportNumber} />
          <ReadonlyField label="Email Address" value={student.Email} />
          <ReadonlyField label="Phone" value={student.PhoneNumber} />

          <ReadonlyField label="Date of Birth" value={String(student.DateofBirth ?? "").slice(0, 10)} />
          <ReadonlyField label="Place of Birth" value={student.PlaceofBirth} />
          <ReadonlyField label="Father Name" value={student.FatherName} />
          <ReadonlyField label="Mother Name" value={student.MotherName} />
          <ReadonlyField label="Nationality" value={student.Nationality} />
          <ReadonlyField label="Gender" value={student.Gender} />

          <ReadonlyField label="University" value={student.UniversityName || student.university} />
          <ReadonlyField label="Program Name" value={student.ProgramName || student.department} />
          <ReadonlyField label="Applied Degree" value={student.AppliedDegree || student.degree} />
          <ReadonlyField label="High School Name" value={student.HighSchoolName} />
          <ReadonlyField label="High School Country" value={student.HighSchoolCountry} />
          <ReadonlyField label="Grade" value={student.Grade} />
          <ReadonlyField label="Registrar Name" value={student.RegistrarName} />

          {/* بيانات من applicationsTable */}
          <ReadonlyField label="Admission Status" value={statusLabel} />
          <ReadonlyField label="Application Intake" value={student.intake} />
          <ReadonlyField label="Language" value={student.language} />
          <ReadonlyField label="Created By" value={student.created_by} />
          <ReadonlyField label="User Name" value={student.user_name} />
          <ReadonlyField label="Role" value={student.role} />

          <ReadonlyFieldFull
            label="Application Created At"
            value={student.created_at ? new Date(student.created_at).toLocaleString() : ""}
          />

          {/* Documents (عرض فقط) */}
          <DocRow label="Photo" url={student.Photo} />
          <DocRow label="Passport" url={student.Passport} />
          <DocRow label="Transcript" url={student.Transcript} />
          <DocRow label="YÖS Certificate" url={student.YOSCertificate} />
          <DocRow label="Language Certificate" url={student.LanguageCertificate} />
          <DocRow label="Diploma" url={student.Diploma} />

          {/* Metadata */}
          <div className={styles.meta}>
            <p>
              Application ID: <span className={styles.metaAccent}>{student.application_id}</span>
            </p>
            <p>
              Student ID:{" "}
              <span className={styles.metaAccent}>{student.id ?? "Not found in StudentsTable"}</span>
            </p>
          </div>
        </div>

        {/* Footer (لا يوجد تعديل) */}
        <div className={styles.footer}>
          <button onClick={onClose} className={styles.secondaryBtn}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}