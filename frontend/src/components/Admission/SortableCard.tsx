import type { Student } from "./types";

export default function SortableCard({ student }: { student: Student }) {
  return (
    <div className="p-4 bg-dark2 rounded-lg border border-dark1 shadow-lg">

      <p className="font-bold text-white text-sm">
        {student.FullName}
      </p>

      <p className="text-xs text-gray-400">
        Passport: {student.PassportNumber}
      </p>

      <p className="text-xs text-gray-400">
        Registrar: {student.RegistrarName}
      </p>

      <p className="text-xs text-gray-400">
        University: {student.university}
      </p>

      <p className="text-xs text-gray-400">
        Program Name: {student.ProgramName}
      </p>
    </div>
  );
}