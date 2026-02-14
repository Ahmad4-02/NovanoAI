// src/pages/AdmissionBoard.tsx
import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../supabase/supabaseClient";
import SortableCard from "../components/SortableCard";
import styles from "./AdmissionBoard.module.css";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import type { DroppableProvided, DroppableStateSnapshot } from "@hello-pangea/dnd";

// ⬅️ 1. إضافة حالة 'NewLead' ⬅️
export const COLUMN_TITLES = {
  NewLead: "New Lead",
  New: "New Students",
  MissingDocs: "Missing Docs",
  Submitted: "Submitted",
  AwaitingPreApproval: "Awaiting Approval",
  PreApproved: "Approved",
  AwaitingPayment: "Awaiting Payment",
  Paid: "Paid",
  AwaitingFinalApproval: "Awaiting Final Approval",
  Completed: "Completed",
  Cancelled: "Cancelled",
} as const;

export type ApplicationStatus = keyof typeof COLUMN_TITLES;

export type Student = {
  id: number;
  PassportNumber: string;
  FullName: string;
  Nationality: string;
  DateofBirth: string;
  FatherName: string;
  MotherName: string;
  PlaceofBirth: string;
  Gender: string;
  PhoneNumber: string;
  Email: string;
  AppliedDegree: string;
  HighSchoolName: string;
  HighSchoolCountry: string;
  Grade: string;
  Photo: string | null;
  Passport: string | null;
  Transcript: string | null;
  YOSCertificate: string | null;
  LanguageCertificate: string | null;
  Diploma: string | null;
  RegistrarName: string;
  ApplicationStatus: ApplicationStatus | null;
  createdat: string;
  ProgramName?: string;
  UniversityName?: string;
};

const COLUMN_ORDER: ApplicationStatus[] = [
  "NewLead",
  "New",
  "MissingDocs",
  "Submitted",
  "AwaitingPreApproval",
  "PreApproved",
  "AwaitingPayment",
  "Paid",
  "AwaitingFinalApproval",
  "Completed",
  "Cancelled",
];

type ColumnsState = Record<ApplicationStatus, Student[]>;
const STATUS_SET = new Set<ApplicationStatus>(COLUMN_ORDER);

function createEmptyColumns(): ColumnsState {
  const cols = {} as ColumnsState;
  COLUMN_ORDER.forEach((key) => {
    cols[key] = [];
  });
  return cols;
}

export default function AdmissionBoard() {
  const [columns, setColumns] = useState<ColumnsState>(() => createEmptyColumns());
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const boardRef = useRef<HTMLDivElement | null>(null);

  // 🔍 Search + Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "ALL">("ALL");

  // 🧾 Modal تفاصيل الطالب
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  // تحميل الطلاب من Supabase
  const loadStudents = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from("StudentsTable")
        .select("*")
        .order("id", { ascending: true });

      if (error) {
        console.error(error);
        setError("خطأ أثناء تحميل البيانات من القاعدة.");
        setColumns(createEmptyColumns());
        return;
      }

      const next = createEmptyColumns();

      (data || []).forEach((raw: any) => {
        const rawStatus: string = raw.ApplicationStatus || "New";

        const normalizedStatus: ApplicationStatus = STATUS_SET.has(rawStatus as ApplicationStatus)
          ? (rawStatus as ApplicationStatus)
          : "New";

        const initialStatus: ApplicationStatus =
          raw.ApplicationStatus === "New" && !raw.PassportNumber ? "NewLead" : normalizedStatus;

        const student: Student = {
          id: raw.id,
          PassportNumber: raw.PassportNumber ?? "",
          FullName: raw.FullName ?? "",
          Nationality: raw.Nationality ?? "",
          DateofBirth: raw.DateofBirth ?? "",
          FatherName: raw.FatherName ?? "",
          MotherName: raw.MotherName ?? "",
          PlaceofBirth: raw.PlaceofBirth ?? "",
          Gender: raw.Gender ?? "",
          PhoneNumber: raw.PhoneNumber ?? "",
          Email: raw.Email ?? "",
          AppliedDegree: raw.AppliedDegree ?? "",
          HighSchoolName: raw.HighSchoolName ?? "",
          HighSchoolCountry: raw.HighSchoolCountry ?? "",
          Grade: raw.Grade ?? "",
          Photo: raw.Photo ?? null,
          Passport: raw.Passport ?? null,
          Transcript: raw.Transcript ?? null,
          YOSCertificate: raw.YOSCertificate ?? null,
          LanguageCertificate: raw.LanguageCertificate ?? null,
          Diploma: raw.Diploma ?? null,
          RegistrarName: raw.RegistrarName ?? "",
          ApplicationStatus: initialStatus,
          createdat: raw.createdat ?? "",
          ProgramName: raw.ProgramName ?? "",
          UniversityName: raw.UniversityName ?? "",
        };

        next[initialStatus].push(student);
      });

      setColumns(next);
    } catch (e) {
      console.error(e);
      setError("حدث خطأ غير متوقع أثناء تحميل الطلاب.");
      setColumns(createEmptyColumns());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // تحديث الحالة في Supabase
  const updateStudentStatusInSupabase = async (studentId: number, newStatus: ApplicationStatus) => {
    setIsUpdating(true);

    const { error } = await supabase
      .from("StudentsTable")
      .update({ ApplicationStatus: newStatus })
      .eq("id", studentId);

    setIsUpdating(false);

    if (error) {
      console.error(error);
      setError("تعذر حفظ التغييرات، سيتم إعادة تحميل البيانات.");
      loadStudents();
    }
  };

  // ✅ hover auto-scroll (يمين/يسار) — نسخة واحدة صحيحة مع cleanup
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

  // فلترة الطلاب بالبحث
  const applySearchFilter = (list: Student[]) => {
    let result = list;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter((s) => {
        return (
          s.FullName.toLowerCase().includes(q) ||
          (s.PassportNumber && s.PassportNumber.toLowerCase().includes(q)) ||
          (s.UniversityName && s.UniversityName.toLowerCase().includes(q)) ||
          (s.ProgramName && s.ProgramName.toLowerCase().includes(q))
        );
      });
    }

    return result;
  };

  const totalVisibleStudents = COLUMN_ORDER.reduce((sum, columnId) => {
    if (statusFilter !== "ALL" && columnId !== statusFilter) return sum;
    const base = columns[columnId] || [];
    const filtered = applySearchFilter(base);
    return sum + filtered.length;
  }, 0);

  const isDragDisabled = Boolean(searchTerm.trim()) || statusFilter !== "ALL";

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId } = result;

    if (searchTerm.trim() || statusFilter !== "ALL") return;
    if (!destination) return;

    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCol = source.droppableId as ApplicationStatus;
    const destCol = destination.droppableId as ApplicationStatus;

    const newStatusForDB: ApplicationStatus =
      sourceCol === "NewLead" && destCol === "New" ? "New" : destCol;

    setColumns((prev) => {
      const sourceItems = [...(prev[sourceCol] || [])];
      const destItems = [...(prev[destCol] || [])];

      const [moved] = sourceItems.splice(source.index, 1);
      if (!moved) return prev;

      const updatedMoved: Student = { ...moved, ApplicationStatus: destCol };
      destItems.splice(destination.index, 0, updatedMoved);

      return {
        ...prev,
        [sourceCol]: sourceItems,
        [destCol]: destItems,
      };
    });

    await updateStudentStatusInSupabase(Number(draggableId), newStatusForDB);
  };

  const openDetails = (student: Student) => {
    setSelectedStudent(student);
    setShowDetails(true);
  };

  const closeDetails = () => {
    setSelectedStudent(null);
    setShowDetails(false);
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Admission Board</h1>
          {!isLoading && totalVisibleStudents === 0 && !error && (
            <p className="mt-1 text-sm text-gray-400">
              لا يوجد طلاب في النظام حالياً (تحقق من StudentsTable في Supabase).
            </p>
          )}
        </div>

        <div className={`${styles.headerMeta} gap-3 items-center`}>
          {isLoading ? (
            <span className={styles.badgeMuted}>Loading...</span>
          ) : (
            <span className={styles.badgePrimary}>Students: {totalVisibleStudents}</span>
          )}

          {isUpdating && <span className={styles.badgeMuted}>Saving...</span>}

          <input
            type="text"
            placeholder="Search by name, passport, university..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-[#020617] border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-goldDark min-w-[220px]"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | "ALL")}
            className="bg-[#020617] border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-100 focus:outline-none focus:ring-1 focus:ring-goldDark"
          >
            <option value="ALL">All statuses</option>
            {COLUMN_ORDER.map((status) => (
              <option
                key={status}
                value={status}
                style={{
                  color:
                    status === "NewLead"
                      ? "#6daef0"
                      : status === "New"
                      ? "#10b981"
                      : status === "MissingDocs"
                      ? "#E67E22"
                      : status === "Submitted"
                      ? "#F1C40F"
                      : status === "AwaitingPreApproval"
                      ? "#9B59B6"
                      : status === "PreApproved"
                      ? "#2ECC71"
                      : status === "AwaitingPayment"
                      ? "#C0392B"
                      : status === "Paid"
                      ? "#16A085"
                      : status === "AwaitingFinalApproval"
                      ? "#7F8C8D"
                      : status === "Completed"
                      ? "#27AE60"
                      : status === "Cancelled"
                      ? "#E74C3C"
                      : "white",
                }}
              >
                {COLUMN_TITLES[status]}
              </option>
            ))}
          </select>
        </div>
      </header>

      {error && <div className={styles.error}>{error}</div>}

      {/* Kanban Board */}
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className={styles.boardWrapper}>
          <div className={styles.scrollZoneLeft} />
          <div className={styles.scrollZoneRight} />

          <div className={styles.boardGrid} ref={boardRef}>
            {COLUMN_ORDER.map((columnId) => {
              const baseStudents = columns[columnId] || [];

              // فلتر الحالة
              if (statusFilter !== "ALL" && columnId !== statusFilter) {
                return (
                  <section key={columnId} className={styles.column}>
                    <header className={styles.columnHeader}>
                      <span className={styles.columnTitle}>{COLUMN_TITLES[columnId]}</span>
                      <span className={styles.columnCount}>0</span>
                    </header>
                    <div className={styles.columnBody}>
                      <div className={styles.emptyState}>لا يوجد طلاب هنا</div>
                    </div>
                  </section>
                );
              }

              const students = applySearchFilter(baseStudents);

              return (
                <section
                  key={columnId}
                  className={`${styles.column} ${styles[`column${columnId}`]}`}
                >
                  <header className={styles.columnHeader}>
                    <span className={styles.columnTitle}>{COLUMN_TITLES[columnId]}</span>
                    <span className={styles.columnCount}>{students.length}</span>
                  </header>

                  <Droppable droppableId={columnId} isDropDisabled={isDragDisabled}>
                    {(provided: DroppableProvided, snapshot: DroppableStateSnapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        className={`${styles.columnBody} ${
                          snapshot.isDraggingOver ? styles.columnBodyActive : ""
                        }`}
                      >
                        {students.length === 0 ? (
                          <div className={styles.emptyState}>لا يوجد طلاب هنا</div>
                        ) : (
                          students.map((student, index) => (
                            <Draggable
                              key={student.id}
                              draggableId={String(student.id)}
                              index={index}
                              isDragDisabled={isDragDisabled}
                            >
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.dragHandleProps}
                                  {...provided.draggableProps}
                                  className={`${styles.cardWrapper} ${
                                    snapshot.isDragging ? styles.cardWrapperDragging : ""
                                  }`}
                                  onClick={() => openDetails(student)}
                                >
                                  <SortableCard student={student} />
                                </div>
                              )}
                            </Draggable>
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

      {/* Modal تفاصيل الطالب */}
      {showDetails && selectedStudent && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-[#020617] w-full max-w-3xl mx-4 rounded-2xl shadow-2xl border border-gray-700 max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-lg font-semibold">
                Student Details – {selectedStudent.FullName}
              </h2>
              <button
                type="button"
                onClick={closeDetails}
                className="text-gray-400 hover:text-white text-xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="px-6 py-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <DetailItem label="Full Name" value={selectedStudent.FullName} />
              <DetailItem label="Passport Number" value={selectedStudent.PassportNumber} />
              <DetailItem label="Nationality" value={selectedStudent.Nationality} />
              <DetailItem label="Date of Birth" value={selectedStudent.DateofBirth} />
              <DetailItem label="Place of Birth" value={selectedStudent.PlaceofBirth} />
              <DetailItem label="Gender" value={selectedStudent.Gender} />
              <DetailItem label="Phone" value={selectedStudent.PhoneNumber} />
              <DetailItem label="Email" value={selectedStudent.Email} />
              <DetailItem label="Applied Degree" value={selectedStudent.AppliedDegree} />
              <DetailItem label="High School" value={selectedStudent.HighSchoolName} />
              <DetailItem label="High School Country" value={selectedStudent.HighSchoolCountry} />
              <DetailItem label="Grade" value={selectedStudent.Grade} />
              <DetailItem label="Father Name" value={selectedStudent.FatherName} />
              <DetailItem label="Mother Name" value={selectedStudent.MotherName} />
              <DetailItem label="Program Name" value={selectedStudent.ProgramName || ""} />
              <DetailItem label="University" value={selectedStudent.UniversityName || ""} />
              <DetailItem label="Registrar" value={selectedStudent.RegistrarName} />
              <DetailItem
                label="Status"
                value={COLUMN_TITLES[selectedStudent.ApplicationStatus as ApplicationStatus]}
              />
              <DetailItem label="Created At" value={selectedStudent.createdat} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailItem({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm text-gray-100 break-all">{value}</p>
    </div>
  );
}
