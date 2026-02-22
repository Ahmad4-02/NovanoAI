import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../supabase/supabaseClient";
import SortableCard from "../components/Admission/SortableCard";
import StudentDetailsModal from "../components/Admission/StudentDetailsModal";
import styles from "./module/AdmissionBoard.module.css";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import type { DropResult } from "@hello-pangea/dnd";

import {
  type Student,
  type ApplicationStatus,
  COLUMN_ORDER,
  COLUMN_TITLES,
} from "../components/Admission/types";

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

  // 🧾 Modal (Read-only)
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  // تحميل البيانات:
  // 1) من applicationsTable
  // 2) ثم من StudentsTable حسب الاسم
  const loadStudents = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      // 1) applicationsTable
      const { data: apps, error: appsErr } = await supabase
        .from("applicationsTable")
        .select("*")
        .order("id", { ascending: true });

      if (appsErr) {
        console.error(appsErr);
        setError("خطأ أثناء تحميل بيانات التقديم (applicationsTable).");
        setColumns(createEmptyColumns());
        return;
      }

      const appRows = apps || [];

      // أسماء الطلاب من التطبيقات
      const names = Array.from(
        new Set(
          appRows
            .map((x: any) => String(x.student_name || "").trim())
            .filter((n: string) => n.length > 0)
        )
      );

      // 2) StudentsTable by FullName IN (names)
      // ملاحظة: لو الأسماء كثيرة جداً، نقدر نعمل chunking لاحقاً.
      let studentsMap = new Map<string, any>();
      if (names.length > 0) {
        const { data: studentsData, error: studentsErr } = await supabase
          .from("StudentsTable")
          .select("*")
          .in("FullName", names);

        if (studentsErr) {
          console.error(studentsErr);
          // نكمل حتى لو فشلنا في الطلاب، بس نخليهم فاضيين
          studentsMap = new Map();
        } else {
          (studentsData || []).forEach((s: any) => {
            const key = String(s.FullName || "").trim();
            if (key) studentsMap.set(key, s);
          });
        }
      }

      const next = createEmptyColumns();

      appRows.forEach((app: any) => {
        const appName = String(app.student_name || "").trim();

        // status من applicationsTable
        const rawStatus: string = app.admission_status || "New";
        const normalizedStatus: ApplicationStatus = STATUS_SET.has(rawStatus as ApplicationStatus)
          ? (rawStatus as ApplicationStatus)
          : "New";

        // student row من StudentsTable
        const st = studentsMap.get(appName);

        // منطق NewLead: إذا status New + ما عنده PassportNumber
        const passportNum = st?.PassportNumber ?? "";
        const initialStatus: ApplicationStatus =
          normalizedStatus === "New" && !passportNum ? "NewLead" : normalizedStatus;

        const merged: Student = {
          // applicationsTable
          application_id: Number(app.id),
          student_name: appName,
          university: app.university ?? "",
          department: app.department ?? "",
          degree: app.degree ?? "",
          language: app.language ?? "",
          intake: app.intake ?? "",
          admission_status: initialStatus,
          user_name: app.user_name ?? "",
          role: app.role ?? "",
          created_by: app.created_by ?? "",
          created_at: app.created_at ?? "",

          // StudentsTable (نفس الداتا القديمة)
          id: st?.id ?? null,
          PassportNumber: st?.PassportNumber ?? "",
          FullName: st?.FullName ?? appName, // لو ما لقينا طالب، نخلي الاسم من application
          Nationality: st?.Nationality ?? "",
          DateofBirth: st?.DateofBirth ?? "",
          FatherName: st?.FatherName ?? "",
          MotherName: st?.MotherName ?? "",
          PlaceofBirth: st?.PlaceofBirth ?? "",
          Gender: st?.Gender ?? "",
          PhoneNumber: st?.PhoneNumber ?? "",
          Email: st?.Email ?? "",
          AppliedDegree: st?.AppliedDegree ?? "",
          HighSchoolName: st?.HighSchoolName ?? "",
          HighSchoolCountry: st?.HighSchoolCountry ?? "",
          Grade: st?.Grade ?? "",

          Photo: st?.Photo ?? null,
          Passport: st?.Passport ?? null,
          Transcript: st?.Transcript ?? null,
          YOSCertificate: st?.YOSCertificate ?? null,
          LanguageCertificate: st?.LanguageCertificate ?? null,
          Diploma: st?.Diploma ?? null,

          RegistrarName: st?.RegistrarName ?? "",
          ProgramName: st?.Major ?? "",
          UniversityName: st?.UniversityName ?? "",
          createdat: st?.createdat ?? "",
        };

        next[initialStatus].push(merged);
      });

      setColumns(next);
    } catch (e) {
      console.error(e);
      setError("حدث خطأ غير متوقع أثناء تحميل البيانات.");
      setColumns(createEmptyColumns());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  // تحديث الحالة في applicationsTable فقط
  const updateStudentStatusInSupabase = async (applicationId: number, newStatus: ApplicationStatus) => {
    setIsUpdating(true);

    const { error } = await supabase
      .from("applicationsTable")
      .update({ admission_status: newStatus })
      .eq("id", applicationId);

    setIsUpdating(false);

    if (error) {
      console.error(error);
      setError("تعذر حفظ التغييرات، سيتم إعادة تحميل البيانات.");
      loadStudents();
    }
  };

  // ✅ hover auto-scroll (يمين/يسار)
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

  // فلترة البحث
  const applySearchFilter = (list: Student[]) => {
    let result = list;

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter((s) => {
        return (
          (s.FullName || "").toLowerCase().includes(q) ||
          (s.PassportNumber || "").toLowerCase().includes(q) ||
          (s.UniversityName || s.university || "").toLowerCase().includes(q) ||
          (s.ProgramName || s.department || "").toLowerCase().includes(q)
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

    // DB status: لو نقل من NewLead إلى New نخزن New
    const newStatusForDB: ApplicationStatus =
      sourceCol === "NewLead" && destCol === "New" ? "New" : destCol;

    setColumns((prev) => {
      const sourceItems = [...(prev[sourceCol] || [])];
      const destItems = [...(prev[destCol] || [])];

      const [moved] = sourceItems.splice(source.index, 1);
      if (!moved) return prev;

      const updatedMoved: Student = { ...moved, admission_status: destCol };
      destItems.splice(destination.index, 0, updatedMoved);

      return {
        ...prev,
        [sourceCol]: sourceItems,
        [destCol]: destItems,
      };
    });

    // مهم: draggableId رح نخليه application_id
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
              لا يوجد طلاب في النظام حالياً.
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
              <option key={status} value={status}>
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
                <section key={columnId} className={`${styles.column} ${styles[`column${columnId}`]}`}>
                  <header className={styles.columnHeader}>
                    <span className={styles.columnTitle}>{COLUMN_TITLES[columnId]}</span>
                    <span className={styles.columnCount}>{students.length}</span>
                  </header>

                  <Droppable droppableId={columnId} isDropDisabled={isDragDisabled}>
                    {(provided, snapshot) => (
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
                              key={student.application_id}
                              draggableId={String(student.application_id)} // ✅ مهم: نستخدم application_id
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
                                  <SortableCard student={student as any} />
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

      {/* Modal (Read-only) */}
      {showDetails && selectedStudent && (
        <StudentDetailsModal student={selectedStudent} onClose={closeDetails} />
      )}
    </div>
  );
}