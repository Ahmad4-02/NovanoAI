// src/student/StudentForm.tsx (Final Verified TypeScript Code with isEditing support)

import React, { type Dispatch, type SetStateAction, type FormEvent } from "react";
import type { NewStudentForm } from "./types";
import { X, Save } from "lucide-react";

// --- 1. تحديث الواجهة (Props) لإضافة isEditing ---
interface Props {
  form: NewStudentForm;
  setForm: Dispatch<SetStateAction<NewStudentForm>>;
  saving: boolean;
  onClose: () => void;
  onSubmit: (e: FormEvent) => Promise<void>;
  msg: string;
  msgType: "success" | "error" | "";
  // ⬅️ إضافة الخاصية isEditing: boolean
  isEditing?: boolean; 
  supervisors: any[];

}

// ----------------------------------------------------

export default function StudentForm({
  form,
  setForm,
  saving,
  onClose,
  onSubmit,
  msg,
  msgType,
  isEditing = false, // ⬅️ تحديد قيمة افتراضية لـ isEditing
  supervisors
}: Props) {
  
  // دالة لتغيير قيم النموذج
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // دالة التعامل مع رفع الملفات
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: keyof NewStudentForm) => {
    if (e.target.files && e.target.files.length > 0) {
      setForm((prev) => ({ ...prev, [fieldName]: e.target.files![0] }));
    } else {
      setForm((prev) => ({ ...prev, [fieldName]: null }));
    }
  };


  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex justify-center items-center z-50 p-4">
      <div className="bg-dark2 rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-700 sticky top-0 bg-dark2 z-10 flex justify-between items-center">
            {/* ⬅️ استخدام isEditing لتغيير العنوان */}
            <h2 className="text-2xl font-bold text-goldDark">
                {isEditing ? "Edit Student Details" : "Add New Student"}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white">
                <X size={24} />
            </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-6">
            
            {/* الرسائل: النجاح/الخطأ */}
            {msg && (
                <div className={`p-3 rounded-lg text-sm font-medium ${msgType === "error" ? "bg-red-800 text-red-100" : "bg-green-800 text-green-100"}`}>
                    {msg}
                </div>
            )}

            {/* --- 1. Personal Info --- */}
            <div className="grid grid-cols-2 gap-4 border p-4 rounded-lg border-gray-700">
                <h3 className="col-span-2 text-lg font-semibold text-gray-300 mb-2 border-b border-gray-800 pb-2">Personal Information</h3>
                
                {/* FullName */}
                <InputWrapper label="Full Name" required>
                    <input 
                        type="text" 
                        name="FullName" 
                        value={form.FullName} 
                        onChange={handleChange} 
                        required 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* PassportNumber */}
                <InputWrapper label="Passport Number" required>
                    <input 
                        type="text" 
                        name="PassportNumber" 
                        value={form.PassportNumber} 
                        onChange={handleChange} 
                        required 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* DateofBirth */}
                <InputWrapper label="Date of Birth">
                    <input 
                        type="date" 
                        name="DateofBirth" 
                        value={form.DateofBirth || ''} 
                        onChange={handleChange} 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>

                {/* PlaceofBirth */}
                <InputWrapper label="Place of Birth">
                    <input 
                        type="text" 
                        name="PlaceofBirth" 
                        value={form.PlaceofBirth || ''} 
                        onChange={handleChange} 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>

                {/* Nationality */}
                <InputWrapper label="Nationality" required>
                    <input 
                        type="text" 
                        name="Nationality" 
                        value={form.Nationality} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>

                {/* Gender */}
                <InputWrapper label="Gender" required>
                    <select 
                        name="Gender" 
                        value={form.Gender} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    >
                        <option value="" disabled>Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                    </select>
                </InputWrapper>

                {/* PhoneNumber */}
                <InputWrapper label="Phone Number" required>
                    <input 
                        type="text" 
                        name="PhoneNumber" 
                        value={form.PhoneNumber} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>

                {/* Email */}
                <InputWrapper label="Email" required>
                    <input 
                        type="email" 
                        name="Email" 
                        value={form.Email} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>

                {/* FatherName */}
                <InputWrapper label="Father's Full Name">
                    <input 
                        type="text" 
                        name="FatherName" 
                        value={form.FatherName || ''} 
                        onChange={handleChange} 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* MotherName */}
                <InputWrapper label="Mother's Full Name">
                    <input 
                        type="text" 
                        name="MotherName" 
                        value={form.MotherName || ''} 
                        onChange={handleChange} 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                {/* */}
{/* Referred By (Supervisor) Dropdown */}
<InputWrapper label="Referred By (Supervisor)">
    <select 
        name="referred_by" 
        value={form.referred_by || ""} 
        onChange={(e) => setForm(prev => ({...prev, referred_by: Number(e.target.value) || null}))} 
        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
    >
        <option value="">Direct Registration (NovaEdu)</option>
        {supervisors && supervisors.map((sup) => (
            <option key={sup.id} value={sup.id}>
                {sup.Name}
            </option>
        ))}
    </select>
</InputWrapper>

            </div>

            {/* --- 2. Education Info --- */}
            <div className="grid grid-cols-2 gap-4 border p-4 rounded-lg border-gray-700">
                <h3 className="col-span-2 text-lg font-semibold text-gray-300 mb-2 border-b border-gray-800 pb-2">Education Details</h3>
                
                {/* HighSchoolName */}
                <InputWrapper label="High School Name">
                    <input 
                        type="text" 
                        name="HighSchoolName" 
                        value={form.HighSchoolName || ''} 
                        onChange={handleChange} 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* HighSchoolCountry */}
                <InputWrapper label="High School Country">
                    <input 
                        type="text" 
                        name="HighSchoolCountry" 
                        value={form.HighSchoolCountry || ''} 
                        onChange={handleChange} 
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* Grade */}
                <InputWrapper label="Grade (GPA/Percentage)">
                    <input 
                        type="text" 
                        name="Grade" 
                        value={form.Grade || ''} 
                        onChange={handleChange} 
                        placeholder="e.g. 95.5 or 3.8"
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* AppliedDegree */}
                <InputWrapper label="Applied Degree" required>
                    <select 
                        name="AppliedDegree" 
                        value={form.AppliedDegree} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    >
                        <option value="" disabled>Select Degree</option>
                        <option value="Bachelor">Bachelor</option>
                        <option value="Master">Master</option>
                    </select>
                </InputWrapper>
                
                {/* RegistrarName */}
                <InputWrapper label="Registrar Name" required>
                    <input 
                        type="text" 
                        name="RegistrarName" 
                        value={form.RegistrarName} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    />
                </InputWrapper>
                
                {/* ApplicationStatus */}
                <InputWrapper label="Application Status" required>
                    <select 
                        name="ApplicationStatus" 
                        value={form.ApplicationStatus} 
                        onChange={handleChange} 
                        required
                        className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white"
                    >
                        <option value="New">New</option>
                        <option value="Submitted">Submitted</option>
                        <option value="Processing">Processing</option>
                        <option value="Accepted">Accepted</option>
                        <option value="Rejected">Rejected</option>
                    </select>
                </InputWrapper>
            </div>


            {/* --- 3. Documents (Files) --- 
            // ⚠️ Note: Files should only be uploaded/changed during Add, 
            // or handled differently during Edit (e.g., showing old file URL).
            */}
            {!isEditing && (
                <div className="grid grid-cols-2 gap-4 border p-4 rounded-lg border-gray-700">
                    <h3 className="col-span-2 text-lg font-semibold text-gray-300 mb-2 border-b border-gray-800 pb-2">Documents Upload</h3>
                    
                    {/* Passport File */}
                    <InputWrapper label="Passport File" required={!isEditing}>
                        <input 
                            type="file" 
                            onChange={(e) => handleFileChange(e, 'PassportFile')} 
                            required={!isEditing}
                            className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white file:mr-4 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-700 file:text-white hover:file:bg-gray-600"
                        />
                    </InputWrapper>

                    {/* Transcript File */}
                    <InputWrapper label="Transcript File" required={!isEditing}>
                        <input 
                            type="file" 
                            onChange={(e) => handleFileChange(e, 'TranscriptFile')} 
                            required={!isEditing}
                            className="w-full p-2 bg-dark1 border border-gray-600 rounded text-sm text-white file:mr-4 file:py-1 file:px-2 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-gray-700 file:text-white hover:file:bg-gray-600"
                        />
                    </InputWrapper>
                    {/* Add other file inputs here if needed (e.g., PhotoFile, DiplomaFile, etc.) */}
                    
                </div>
            )}
            
            {/* --- Submit Button --- */}
            <div className="pt-4 border-t border-gray-700">
                <button
                    type="submit"
                    disabled={saving}
                    className="w-full px-4 py-3 rounded-lg bg-goldDark text-black font-bold hover:bg-yellow-600 transition flex items-center justify-center gap-2 disabled:bg-gray-600"
                >
                    <Save size={20} />
                    {saving ? "Processing..." : isEditing ? "Save Changes" : "Submit New Student"}
                </button>
            </div>
        </form>
      </div>
    </div>
  );
}


// Simple helper component for cleaner structure
interface InputWrapperProps {
    label: string;
    children: React.ReactNode;
    required?: boolean;
}
const InputWrapper: React.FC<InputWrapperProps> = ({ label, children, required = false }) => (
    <div className="space-y-1">
        <label className="block text-xs font-medium text-gray-400">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        {children}
    </div>
);