// src/student/components.tsx

import React, { useEffect, useState } from "react";
import type { NewStudentForm, Student } from "./types";
import { getProgramsTable } from "./api";


// =======================
// Form Input Component
// =======================
export function FormInput({
  label,
  name,
  value,
  onChange,
  required,
}: {
  label: string;
  name: keyof NewStudentForm;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-gray-300 text-xs">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </label>

      <input
        type="text"
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="bg-[#050816] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white
        focus:outline-none focus:ring-1 focus:ring-gold"
      />
    </div>
  );
}


// =======================
// File Upload Component
// =======================
export function FileUploadInput({
  label,
  onFileSelected,
}: {
  label: string;
  onFileSelected: (file: File | null) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-gray-300 text-xs">{label}</label>

      <input
        type="file"
        accept="image/*,.pdf"
        onChange={(e) => onFileSelected(e.target.files?.[0] || null)}
        className="text-gray-300 text-sm"
      />
    </div>
  );
}



// =======================
// Add Student Form (Modal)
// =======================
export function StudentForm({
  form,
  setForm,
  onSubmit,
  onClose,
  saving,
}: {
  form: NewStudentForm;
  setForm: React.Dispatch<React.SetStateAction<NewStudentForm>>;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  saving: boolean;
}) {
  const [programsTable, setProgramsTable] = useState<any[]>([]);
  const [universities, setUniversities] = useState<string[]>([]);
  const [programList, setProgramList] = useState<string[]>([]);

  useEffect(() => {
  async function load() {
    const { data, error } = await getProgramsTable();

    if (error) {
      console.error(error);
      return;
    }

    const table = data ?? [];

    setProgramsTable(table);

    const uniList = [...new Set(table.map((row) => row.UniversityName))];
    setUniversities(uniList);
  }

  load();
}, []);


  function handleInputChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleUniversitySelect(e: React.ChangeEvent<HTMLSelectElement>) {
    const uniName = e.target.value;

    setForm((prev) => ({
      ...prev,
      University: uniName,
      ProgramName: "",
    }));

    const programs = programsTable
      .filter((row) => row.UniversityName === uniName)
      .map((row) => row.ProgramName);

    setProgramList(programs);
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[#0D1321] w-full max-w-3xl mx-4 rounded-2xl shadow-2xl border border-gray-800 max-h-[85vh] overflow-y-auto">

        {/* header */}
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between">
          <h2 className="text-lg font-semibold">Add New Student</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl"
          >
            ×
          </button>
        </div>

        {/* form */}
        <form onSubmit={onSubmit}>
          <div className="px-6 py-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">

            <FormInput label="Full Name" name="FullName" value={form.FullName} onChange={handleInputChange} required />
            <FormInput label="Passport Number" name="PassportNumber" value={form.PassportNumber} onChange={handleInputChange} required />

            <FormInput label="Nationality" name="Nationality" value={form.Nationality} onChange={handleInputChange} />
            <FormInput label="Gender" name="Gender" value={form.Gender} onChange={handleInputChange} />

            <FormInput label="Phone Number" name="PhoneNumber" value={form.PhoneNumber} onChange={handleInputChange} />
            <FormInput label="Email" name="Email" value={form.Email} onChange={handleInputChange} />


            {/* University */}
            <div className="flex flex-col gap-1">
              <label className="text-gray-300 text-xs">University</label>

              <select
                name="University"
               value={form.University || ""}

                onChange={handleUniversitySelect}
                className="bg-[#050816] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="">-- Select University --</option>

                {universities.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </div>


            {/* Program */}
            <div className="flex flex-col gap-1">
              <label className="text-gray-300 text-xs">Program / Major</label>

              <select
                name="ProgramName"
                value={form.ProgramName || ""}
                onChange={handleInputChange}
                disabled={!form.University}
                className="bg-[#050816] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="">-- Select Program --</option>

                {programList.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>


            <FormInput label="Date of Birth" name="DateofBirth" value={form.DateofBirth} onChange={handleInputChange} />
            <FormInput label="Place of Birth" name="PlaceofBirth" value={form.PlaceofBirth} onChange={handleInputChange} />
            <FormInput label="Father Name" name="FatherName" value={form.FatherName} onChange={handleInputChange} />
            <FormInput label="Mother Name" name="MotherName" value={form.MotherName} onChange={handleInputChange} />
            <FormInput label="High School Name" name="HighSchoolName" value={form.HighSchoolName} onChange={handleInputChange} />
            <FormInput label="High School Country" name="HighSchoolCountry" value={form.HighSchoolCountry} onChange={handleInputChange} />
            <FormInput label="Grade" name="Grade" value={form.Grade} onChange={handleInputChange} />


            {/* status */}
            <div className="flex flex-col gap-1">
              <label className="text-gray-300 text-xs">Application Status</label>
              <select
                name="ApplicationStatus"
                value={form.ApplicationStatus}
                onChange={handleInputChange}
                className="bg-[#050816] border border-gray-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="New">New</option>
                <option value="MissingDocs">Missing Docs</option>
                <option value="Submitted">Submitted</option>
                <option value="AwaitingPreApproval">Awaiting Pre-Approval</option>
                <option value="PreApproved">Pre-Approved</option>
                <option value="AwaitingPayment">Awaiting Payment</option>
                <option value="Paid">Paid</option>
                <option value="AwaitingFinalApproval">Awaiting Final Approval</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>


            {/* Files */}
            <FileUploadInput label="Photo" onFileSelected={(file) => setForm((prev) => ({ ...prev, PhotoFile: file }))} />
            <FileUploadInput label="Passport" onFileSelected={(file) => setForm((prev) => ({ ...prev, PassportFile: file }))} />
            <FileUploadInput label="Transcript" onFileSelected={(file) => setForm((prev) => ({ ...prev, TranscriptFile: file }))} />
            <FileUploadInput label="YOS Certificate" onFileSelected={(file) => setForm((prev) => ({ ...prev, YOSFile: file }))} />
            <FileUploadInput label="Language Certificate" onFileSelected={(file) => setForm((prev) => ({ ...prev, LanguageFile: file }))} />
            <FileUploadInput label="Diploma" onFileSelected={(file) => setForm((prev) => ({ ...prev, DiplomaFile: file }))} />
          </div>


          {/* Buttons */}
          <div className="px-6 py-4 border-t border-gray-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-600 text-sm text-gray-200 hover:bg-gray-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-goldDark hover:bg-gold text-sm font-semibold text-black disabled:opacity-60"
            >
              {saving ? "Saving..." : "Add Student"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}



// =======================
// Student Details Modal
// =======================
export function StudentDetailsModal({
  student,
  onClose,
}: {
  student: Student;
  onClose: () => void;
}) {
  function DetailItem({ label, value }: { label: string; value: any }) {
    if (value === null || value === undefined) return null;

    const safeValue = String(value ?? "");

    const isFile = safeValue.startsWith("http");

    return (
      <div>
        <p className="text-xs text-gray-400">{label}</p>

        {isFile ? (
          <a
            href={safeValue}
            target="_blank"
            className="text-blue-300 underline break-all"
          >
            Open File
          </a>
        ) : (
          <p className="text-sm text-gray-100 break-all">{safeValue}</p>
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-[#0D1321] w-full max-w-3xl mx-4 rounded-2xl shadow-2xl border border-gray-800 max-h-[90vh] overflow-y-auto">

        <div className="px-6 py-4 border-b border-gray-800 flex justify-between">
          <h2 className="text-lg font-semibold">
            Student Details – {student.FullName}
          </h2>

          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-xl"
          >
            ×
          </button>
        </div>

        <div className="px-6 py-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <DetailItem label="Full Name" value={student.FullName} />
          <DetailItem label="Passport Number" value={student.PassportNumber} />
          <DetailItem label="Nationality" value={student.Nationality} />
          <DetailItem label="University" value={student.University} />
          <DetailItem label="Program" value={student.ProgramName} />
          <DetailItem label="Major" value={student.Major} />
          <DetailItem label="Gender" value={student.Gender} />
          <DetailItem label="Phone" value={student.PhoneNumber} />
          <DetailItem label="Email" value={student.Email} />
          <DetailItem label="Date of Birth" value={student.DateofBirth} />
          <DetailItem label="Place of Birth" value={student.PlaceofBirth} />
          <DetailItem label="Father Name" value={student.FatherName} />
          <DetailItem label="Mother Name" value={student.MotherName} />
          <DetailItem label="High School" value={student.HighSchoolName} />
          <DetailItem label="High School Country" value={student.HighSchoolCountry} />
          <DetailItem label="Grade" value={student.Grade} />
          <DetailItem label="Photo" value={student.Photo} />
          <DetailItem label="Passport" value={student.Passport} />
          <DetailItem label="Transcript" value={student.Transcript} />
          <DetailItem label="YOS Certificate" value={student.YOSCertificate} />
          <DetailItem label="Language Certificate" value={student.LanguageCertificate} />
          <DetailItem label="Diploma" value={student.Diploma} />
          <DetailItem label="Status" value={student.ApplicationStatus} />
          <DetailItem label="Created At" value={student.createdat} />
        </div>

      </div>
    </div>
  );
}
