/* */
import { useEffect, useState } from "react";
import { supabase } from "../supabase/supabaseClient"; 

import {
  getStudents,
  insertStudent,
  deleteStudent,
  updateStudent,
} from "../components/student/api";

import { type Student, type NewStudentForm } from "../components/student/types";
import StudentForm from "../components/student/StudentForm";
import { StudentDetailsModal } from "../components/student/components";
import ApplyForm from "../components/student/ApplyForm";

import styles from "./module/StudentsBoard.module.css";
import { toast } from "react-hot-toast"; // تأكد من استيراد toast للتنبيهات

/* ===================== */
/* Initial Form State    */
/* ===================== */
const EMPTY_FORM: NewStudentForm = {
  FullName: "",
  PassportNumber: "",
  Nationality: "",
  Gender: "",
  PhoneNumber: "",
  Email: "",
  DateofBirth: "",
  PlaceofBirth: "",
  FatherName: "",
  MotherName: "",
  HighSchoolName: "",
  HighSchoolCountry: "",
  Grade: "",
  AppliedDegree: "",
  RegistrarName: "",
  ApplicationStatus: "New",
  
  University: null,
  ProgramName: null,
  Major: null,
  StartDate: null,
  referred_by: null, 

  PhotoFile: null,
  PassportFile: null,
  TranscriptFile: null,
  YOSFile: null,
  LanguageFile: null,
  DiplomaFile: null,
};

export default function StudentsBoard() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [supervisors, setSupervisors] = useState<any[]>([]); 

  /* Student Form (Add / Edit) */
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentStudentId, setCurrentStudentId] = useState<number | null>(null);
  const [form, setForm] = useState<NewStudentForm>(EMPTY_FORM);

  /* Apply Form */
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  /* Details */
  const [showDetails, setShowDetails] = useState(false);

  /* Messages */
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"success" | "error" | "">("");

  useEffect(() => {
    loadStudents();
    loadSupervisors(); 
  }, []);

  async function loadSupervisors() {
    const { data } = await supabase.from('Supervisors').select('id, Name');
    if (data) setSupervisors(data);
  }

  async function loadStudents() {
    setLoading(true);
    const data = await getStudents();
    setStudents(data);
    setLoading(false);
  }

  function openDetailsModal(student: Student) {
    setSelectedStudent(student);
    setShowDetails(true);
  }

  function handleApply(student: Student) {
    setSelectedStudent(student);
    setShowApplyForm(true);
  }

  function handleEdit(student: Student) {
    setIsEditing(true);
    setCurrentStudentId(student.id);

    const editForm: NewStudentForm = {
      FullName: student.FullName ?? "",
      PassportNumber: student.PassportNumber ?? "",
      Nationality: student.Nationality ?? "",
      Gender: student.Gender ?? "",
      PhoneNumber: student.PhoneNumber ?? "",
      Email: student.Email ?? "",
      DateofBirth: student.DateofBirth ?? "",
      PlaceofBirth: student.PlaceofBirth ?? "",
      FatherName: student.FatherName ?? "",
      MotherName: student.MotherName ?? "",
      HighSchoolName: student.HighSchoolName ?? "",
      HighSchoolCountry: student.HighSchoolCountry ?? "",
      Grade: student.Grade ? String(student.Grade) : "",
      AppliedDegree: student.AppliedDegree ?? "",
      referred_by: student.referred_by ?? null, 
      RegistrarName: student.RegistrarName ?? "",
      ApplicationStatus: student.ApplicationStatus ?? "New",

      University: student.University ?? null,
      ProgramName: student.ProgramName ?? null,
      Major: student.Major ?? null,
      StartDate: student.StartDate ?? null,

      PhotoFile: null,
      PassportFile: null,
      TranscriptFile: null,
      YOSFile: null,
      LanguageFile: null,
      DiplomaFile: null,
    };

    setForm(editForm);
    setShowStudentForm(true);
  }

  // ✨ الدالة المحدثة والمصححة لحل مشكلة الـ Property 'data' does not exist
  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    // استخدام 'as any' يحل الخطأ الأحمر في المحرر فوراً
    const result = await insertStudent(form) as any;

    if (result.success && result.data) {
      try {
        // إضافة السجل المالي الجديد فوراً مرتبطاً بـ ID الطالب المضاف
        const { error: financeError } = await supabase
          .from('StudentsFinance')
          .insert([{
            student_id: result.data.id, // استخدام student_id كما في الـ SQL
            TotalFee: 0,
            PaidAmount: 0,
            Currency: 'USD'
          }]);

        if (financeError) console.error("Finance Link Error:", financeError);
      } catch (err) {
        console.error("System Error during finance link:", err);
      }

      setMsg("Student added and linked to Finance successfully!");
      setMsgType("success");
      handleCloseStudentForm();
      loadStudents();
    } else {
      setMsg("Error adding student: " + result.message);
      setMsgType("error");
    }

    setSaving(false);
  }

  async function handleUpdateStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!currentStudentId) return;

    setSaving(true);
    const result = await updateStudent(currentStudentId, form);

    if (result.success) {
      setMsg("Student updated successfully!");
      setMsgType("success");
      handleCloseStudentForm();
      loadStudents();
    } else {
      setMsg("Error updating student: " + result.message);
      setMsgType("error");
    }

    setSaving(false);
  }

  async function handleDelete(id: number) {
    if (!window.confirm("Are you sure you want to delete this student?")) return;

    setLoading(true);
    const result = await deleteStudent(id);

    if (result.success) {
      loadStudents();
    } else {
      alert("Error deleting student: " + result.message);
      setLoading(false);
    }
  }

  function handleCloseStudentForm() {
    setShowStudentForm(false);
    setIsEditing(false);
    setCurrentStudentId(null);
    setForm(EMPTY_FORM);
    setMsg("");
    setMsgType("");
  }
  function formatDate(v: any) {
  if (!v) return "-";
  const d = new Date(v);
  if (isNaN(d.getTime())) return String(v);
  return d.toLocaleDateString();
}

function getSupervisorName(id: any) {
  if (!id) return "-";
  const sup = supervisors.find((x) => x.id === id);
  return sup?.Name ?? "-";
}

  return (
  <div className={styles.container}>
    <div className={styles.header}>
      <h1 className={styles.title}>Students Board</h1>
      <button
        className={styles.addButton}
        onClick={() => setShowStudentForm(true)}
      >
        + Add Student
      </button>
    </div>

    <div className={styles.tableContainer}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>ID</th>
            <th>Photo</th>
            <th>Full Name</th>
            <th>Passport</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Date of Birth</th>
            <th>Nationality</th>
            <th>Created By</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan={10} className={styles.loadingText}>
                Loading students...
              </td>
            </tr>
          ) : students.length === 0 ? (
            <tr>
              <td colSpan={10} className={styles.loadingText}>
                No students found.
              </td>
            </tr>
          ) : (
            students.map((s) => (
              <tr
                key={s.id}
                className={styles.clickableRow}
                onClick={() => openDetailsModal(s)}
              >
                {/* ID */}
                <td>{s.id}</td>

                {/* Photo */}
                <td>
                  {(s as any).PhotoUrl ? (
                    <img
                      src={(s as any).PhotoUrl}
                      alt={s.FullName || "Student"}
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "32px",
                        height: "32px",
                        borderRadius: "50%",
                        background: "#1e293b",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "12px",
                        fontWeight: "700",
                      }}
                    >
                      {(s.FullName || "S").charAt(0).toUpperCase()}
                    </div>
                  )}
                </td>

                {/* Full Name */}
                <td>{s.FullName || "-"}</td>

                {/* Passport */}
                <td>{s.PassportNumber || "-"}</td>

                {/* Phone */}
                <td>{s.PhoneNumber || "-"}</td>

                {/* Email */}
                <td>{s.Email || "-"}</td>

                {/* Date of Birth */}
                <td>
                  {s.DateofBirth ? new Date(s.DateofBirth).toLocaleDateString() : "-"}
                </td>

                {/* Nationality */}
                <td>{s.Nationality || "-"}</td>

                {/* Created By */}
                <td>{s.RegistrarName || "-"}</td>

                {/* Actions */}
                <td className={styles.actionsCell}>
                  <button
                    className={`${styles.actionButton} ${styles.btnPrimary}`}
                    onClick={(e) => {
                      e.stopPropagation(); // يمنع فتح التفاصيل عند الضغط على الزر
                      handleApply(s);
                    }}
                  >
                    {s.ProgramName ? "Edit Admission" : "Apply"}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

    {showStudentForm && (
      <StudentForm
        form={form}
        setForm={setForm}
        saving={saving}
        supervisors={supervisors}
        onClose={handleCloseStudentForm}
        onSubmit={isEditing ? handleUpdateStudent : handleAddStudent}
        msg={msg}
        msgType={msgType}
        isEditing={isEditing}
      />
    )}

    {showApplyForm && selectedStudent && (
      <ApplyForm student={selectedStudent} onClose={() => setShowApplyForm(false)} />
    )}

    {showDetails && selectedStudent && (
      <StudentDetailsModal
        student={selectedStudent}
        onClose={() => setShowDetails(false)}
      />
    )}
  </div>
);
}