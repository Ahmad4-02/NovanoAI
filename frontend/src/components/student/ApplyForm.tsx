import { useEffect, useMemo, useState } from "react";
import Select from "react-select";
import styles from "./ApplyForm.module.css";
import type { Student } from "./types";
import { supabase } from "../../supabase/supabaseClient";

/* ===================== */
/* Types                 */
/* ===================== */
type Program = {
  id: number;
  UniversityName: string;
  ProgramName: string;
  degree: string;
  language: string;
  tuition_before_discount: number;
  tuition_after_discount: number;
  cash_discount: number;
  tuition_unit: string;
  status: string;
};

type Option = {
  value: string;
  label: string;
};

type UserInfo = {
  FullName: string;
  Role: string;
};

type ApplyFormProps = {
  student: Student;
  onClose: () => void;
};

/* ===================== */
/* Intake Options        */
/* ===================== */
const intakeOptions: Option[] = [
  { value: "2026-2027 FALL", label: "2026 - 2027 FALL" },
  { value: "2026-2027 SPRING", label: "2026 - 2027 SPRING" },
  { value: "2027-2028 FALL", label: "2027 - 2028 FALL" },
  { value: "2027-2028 SPRING", label: "2027 - 2028 SPRING" },
];

export default function ApplyForm({ student, onClose }: ApplyFormProps) {
  /* ===================== */
  /* State                 */
  /* ===================== */
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);

  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);

  const [university, setUniversity] = useState<string | null>(null);
  const [degree, setDegree] = useState<string | null>(null);
  const [programName, setProgramName] = useState<string | null>(null);
  const [language, setLanguage] = useState<string | null>(null);
  const [intake, setIntake] = useState<string | null>(null);

  /* ===================== */
  /* Load Data             */
  /* ===================== */
  useEffect(() => {
    async function loadData() {
      setLoading(true);

      const { data: programsData, error: programsError } = await supabase
        .from("ProgramsTable")
        .select("*");

      if (!programsError) {
        setPrograms(programsData || []);
      } else {
        console.error(programsError);
      }

      const { data: userData, error: userError } = await supabase
        .from("UsersTable")
        .select("FullName, Role")
        .single();

      if (!userError) {
        setUserInfo(userData);
      } else {
        console.error(userError);
      }

      setLoading(false);
    }

    loadData();
  }, []);

  /* ===================== */
  /* Options               */
  /* ===================== */
  const universityOptions: Option[] = useMemo(
    () =>
      Array.from(new Set(programs.map((p) => p.UniversityName))).map((u) => ({
        value: u,
        label: u,
      })),
    [programs]
  );

  const degreeOptions: Option[] = useMemo(
    () =>
      programs
        .filter((p) => p.UniversityName === university)
        .map((p) => p.degree)
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((d) => ({ value: d, label: d })),
    [programs, university]
  );

  const programOptions: Option[] = useMemo(
    () =>
      programs
        .filter(
          (p) =>
            p.UniversityName === university &&
            p.degree === degree
        )
        .map((p) => p.ProgramName)
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((p) => ({ value: p, label: p })),
    [programs, university, degree]
  );

  const languageOptions: Option[] = useMemo(
    () =>
      programs
        .filter(
          (p) =>
            p.UniversityName === university &&
            p.degree === degree &&
            p.ProgramName === programName
        )
        .map((p) => p.language)
        .filter((v, i, a) => a.indexOf(v) === i)
        .map((l) => ({ value: l, label: l })),
    [programs, university, degree, programName]
  );

  /* ===================== */
  /* Selected Program      */
  /* ===================== */
  const selectedProgram = useMemo(
    () =>
      programs.find(
        (p) =>
          p.UniversityName === university &&
          p.degree === degree &&
          p.ProgramName === programName &&
          p.language === language
      ),
    [programs, university, degree, programName, language]
  );

  /* ===================== */
  /* Submit                */
  /* ===================== */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedProgram || !userInfo || !intake) {
      alert("Please complete all required fields");
      return;
    }

    const payload = {
      student_name: student.FullName,
      university,
      department: programName,
      degree,
      language,
      intake,
      admission_status: "new",
      user_name: userInfo.FullName,
      role: userInfo.Role,
      created_by: student.RegistrarName,
    };

    const { error } = await supabase
      .from("applicationsTable")
      .insert([payload]);

    if (error) {
      alert(error.message);
      return;
    }

    onClose();
  }

  /* ===================== */
  /* Render                */
  /* ===================== */
  if (loading) {
    return (
      <div className={styles.overlay}>
        <div className={styles.modal}>Loading...</div>
      </div>
    );
  }

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <div className={styles.header}>
          <h2>Apply Admission</h2>
          <button className={styles.closeBtn} onClick={onClose}>×</button>
        </div>

        <form className={styles.body} onSubmit={handleSubmit}>
          <p className={styles.studentName}>
            Student: <span>{student.FullName}</span>
          </p>

          <SelectField label="University" options={universityOptions}
            value={university} onChange={setUniversity}
            reset={[setDegree, setProgramName, setLanguage]} />

          <SelectField label="Degree" options={degreeOptions}
            value={degree} onChange={setDegree}
            disabled={!university}
            reset={[setProgramName, setLanguage]} />

          <SelectField label="Program" options={programOptions}
            value={programName} onChange={setProgramName}
            disabled={!degree}
            reset={[setLanguage]} />

          <SelectField label="Language" options={languageOptions}
            value={language} onChange={setLanguage}
            disabled={!programName} />

          <SelectField label="Intake" options={intakeOptions}
            value={intake} onChange={setIntake} />

          <InfoField label="Tuition Before Discount" value={selectedProgram?.tuition_before_discount} />
          <InfoField label="Tuition After Discount" value={selectedProgram?.tuition_after_discount} />
          <InfoField label="Cash Discount" value={selectedProgram?.cash_discount} />
          <InfoField label="Tuition Unit" value={selectedProgram?.tuition_unit} />
          <InfoField label="Status" value={selectedProgram?.status} />

          <div className={styles.footer}>
            <button
              type="submit"
              className={styles.saveBtn}
              disabled={!selectedProgram || !intake}
            >
              Save
            </button>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ===================== */
/* Small Components      */
/* ===================== */
function SelectField({
  label,
  options,
  value,
  onChange,
  disabled,
  reset = [],
}: any) {
  return (
    <div className={styles.field}>
      <label>{label}</label>
      <Select
        options={options}
        value={value ? { value, label: value } : null}
        onChange={(opt) => {
          onChange(opt?.value || null);
          reset.forEach((r: any) => r(null));
        }}
        isDisabled={disabled}
      />
    </div>
  );
}

function InfoField({ label, value }: any) {
  return (
    <div className={styles.field}>
      <label>{label}</label>
      <input value={value ?? ""} disabled />
    </div>
  );
}
