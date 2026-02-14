// src/student/AdmissionForm.tsx (Final Verified TypeScript Code)

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getStudentById, getProgramsTable } from "../student/api";
import { updateAdmission } from '../student/api';
import type { Student } from './types'; // استيراد الواجهة الصريحة

import { Save, ChevronLeft, User, BookOpen, DollarSign, GraduationCap, Info } from 'lucide-react';

// --- 1. Program Data Interface (Must match api.ts select result) ---
interface ProgramData {
    id: number;
    UniversityName: string;
    ProgramName: string;
    degree: string | null;
    language: string | null;
    tuition_after_discount: number | null;
}

// --- 2. Local State Interface ---
interface AdmissionFormData {
    University: string;
    ProgramName: string;
    Major: string;
    StartDate: string;
}

// --- 3. Admission Form Component ---

export default function AdmissionForm() {
    // تحديد نوع الـ params
    const { studentId } = useParams<{ studentId: string }>(); 
    const navigate = useNavigate();

    // تحديد أنواع الـ State بشكل صريح
    const [student, setStudent] = useState<Student | null>(null);
    const [programs, setPrograms] = useState<ProgramData[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [saving, setSaving] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const getTodayDate = (): string => new Date().toISOString().split('T')[0];

    const [formData, setFormData] = useState<AdmissionFormData>({
        University: '',
        ProgramName: '',
        Major: '', 
        StartDate: getTodayDate(), 
    });

    useEffect(() => {
        // التحقق من وجود studentId قبل محاولة الجلب
        if (studentId) {
            loadData(studentId);
        } else {
            setError("Student ID is missing in URL.");
            setLoading(false);
        }
    }, [studentId]); // التبعية على studentId

    
    const loadData = async (id: string) => {
        setLoading(true);
        setError(null);
        
        const idNum = Number(id);
        if (isNaN(idNum) || idNum <= 0) {
            setError("Invalid student ID format.");
            setLoading(false);
            return;
        }

        try {
            // 1. Get Student Data by ID
            const currentStudent = await getStudentById(idNum);
            
            if (!currentStudent) {
                setError("Student record not found or unauthorized.");
                setLoading(false);
                return;
            }
            // الإسناد الآمن للنوع
            setStudent(currentStudent);

            // 2. Get Program Data (يجب أن يتم الإسناد كنوع ProgramData[])
            const { data, error } = await getProgramsTable();
            if (error) throw error;          // أو عالجها بطريقتك
            const programsData: ProgramData[] = data ?? [];
            setPrograms(programsData);

            // 3. Populate form if already admitted
            if (currentStudent.University) {
                setFormData({
                    University: currentStudent.University,
                    ProgramName: currentStudent.ProgramName || '',
                    Major: currentStudent.Major || '',
                    // ⚠️ تم حل مشكلة StartDate: نستخدم الحقل من الواجهة المصححة
                    StartDate: currentStudent.StartDate || getTodayDate(), 
                });
            }

        } catch (e: any) {
            setError(`Failed to load data: ${e.message}`);
        } finally {
            setLoading(false);
        }
    };
    
    // استخدام Array.from لضمان أن الناتج array
    const universities: string[] = Array.from(new Set(programs.map(p => p.UniversityName)));
    const filteredPrograms: ProgramData[] = programs.filter(p => p.UniversityName === formData.University);
    
    // تحديد نوع selectedProgram ليكون ProgramData | undefined
    const selectedProgram: ProgramData | undefined = programs.find(p => p.ProgramName === formData.ProgramName);

    // ⚠️ دالة handleInput تم تصحيح نوعها ليتوافق مع input/select
    const handleInput = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
        const { name, value } = e.target;
        
        setFormData(f => ({ ...f, [name]: value }));
        
        // Logic to reset dependent fields
        if (name === 'University') {
            setFormData(f => ({ ...f, ProgramName: '', Major: '', University: value }));
        }
        if (name === 'ProgramName') {
            setFormData(f => ({ ...f, ProgramName: value, Major: value }));
        }
    };
    

    const handleSubmit = async (e: React.FormEvent): Promise<void> => {
        e.preventDefault();
        const idNum = Number(studentId);
        if (isNaN(idNum) || !idNum) return;

        setSaving(true);
        setError(null);
        
        const result = await updateAdmission(idNum, {
            University: formData.University,
            ProgramName: formData.ProgramName,
            Major: formData.Major,
            StartDate: formData.StartDate,
        });

        if (result.success) {
            alert("Admission details saved successfully!");
            navigate('/students-board');
        } else {
            setError(result.message);
            setSaving(false);
        }
    };
    
    // --- UI Rendering ---
    
    if (loading) {
        return <div className="p-6 bg-dark1 min-h-screen text-white text-center"><p className="text-xl mt-10">Loading Admission Form...</p></div>;
    }
    
    if (error) {
        return <div className="p-6 bg-dark1 min-h-screen text-white text-center"><p className="text-xl mt-10 text-red-500">{error}</p></div>;
    }
    
    // استخدام optional chaining (?) للوصول الآمن للبيانات
    return (
        <div className="p-6 bg-dark1 min-h-screen text-white max-w-4xl mx-auto">
            <button onClick={() => navigate('/students-board')} className="text-gray-400 hover:text-white transition flex items-center gap-2 mb-4">
                <ChevronLeft size={20} /> Back to Student List
            </button>
            
            <h1 className="text-3xl font-bold mb-6 text-goldDark flex items-center gap-2">
                <GraduationCap size={28} /> Program Admission for: {student?.FullName}
            </h1>
            
            <div className="bg-dark2 p-8 rounded-xl shadow-xl border border-gray-700">
                
                {/* Read Only Student Info */}
                <div className="mb-8 p-4 bg-dark3 rounded-lg border border-gray-600 grid grid-cols-2 gap-3 text-sm">
                    <p className="text-gray-400 flex items-center gap-2"><User size={16} /> Passport: <span className="text-white font-semibold">{student?.PassportNumber || 'N/A'}</span></p>
                    <p className="text-gray-400 flex items-center gap-2"><BookOpen size={16} /> Applied Degree: <span className="text-white font-semibold">{student?.AppliedDegree || 'N/A'}</span></p>
                    <p className="text-gray-400 flex items-center gap-2">
                        <Info size={16} /> Status: <span className="text-goldDark font-semibold">{student?.ApplicationStatus || 'N/A'}</span>
                    </p>
                </div>
                
                {/* Admission Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                    
                    {/* University Selection */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Select University</label>
                        <select 
                            name="University"
                            value={formData.University}
                            onChange={handleInput}
                            required
                            className="w-full p-3 bg-dark1 border border-gray-700 rounded-lg text-sm text-white"
                        >
                            <option value="" disabled>-- Select University --</option>
                            {universities.map(uni => (
                                <option key={uni} value={uni}>{uni}</option>
                            ))}
                        </select>
                    </div>

                    {/* Program Selection */}
                    {formData.University && (
                        <div>
                            <label className="block text-sm font-medium text-gray-400 mb-2">Select Program/Major</label>
                            <select 
                                name="ProgramName"
                                value={formData.ProgramName}
                                onChange={handleInput}
                                required
                                className="w-full p-3 bg-dark1 border border-gray-700 rounded-lg text-sm text-white disabled:bg-gray-800"
                                disabled={filteredPrograms.length === 0}
                            >
                                <option value="" disabled>-- Select Program --</option>
                                {filteredPrograms.map(p => (
                                    <option key={p.id} value={p.ProgramName}>
                                        {p.ProgramName} ({p.degree || 'N/A'} - {p.language || 'N/A'})
                                    </option>
                                ))}
                            </select>
                            {filteredPrograms.length === 0 && <p className='text-sm text-red-400 mt-2'>No programs found for {formData.University}.</p>}
                        </div>
                    )}
                    
                    {/* Start Date */}
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Program Start Date</label>
                        <input 
                            type="date"
                            name="StartDate"
                            value={formData.StartDate}
                            onChange={handleInput} 
                            required
                            className="w-full p-3 bg-dark1 border border-gray-700 rounded-lg text-sm text-white"
                        />
                    </div>
                    
                    {/* Selected Program Details (Read Only) */}
                    {selectedProgram && (
                        <div className="p-4 rounded-lg bg-dark3 border border-green-600/50 space-y-2">
                            <h4 className="text-lg font-bold text-green-400 flex items-center gap-2"><DollarSign size={18} /> Financial Snapshot</h4>
                            <p className="text-gray-300 ml-5">Tuition After Discount: <span className="font-semibold">
                                {selectedProgram.tuition_after_discount ? selectedProgram.tuition_after_discount.toLocaleString() : 'N/A'} SAR
                            </span></p>
                            <p className="text-gray-300 ml-5">Degree: {selectedProgram.degree || 'N/A'} | Language: {selectedProgram.language || 'N/A'}</p>
                        </div>
                    )}


                    {/* Submit Button */}
                    <div className="pt-6 border-t border-gray-700">
                        <button
                            type="submit"
                            disabled={saving || !formData.University || !formData.ProgramName || !formData.StartDate} 
                            className="px-6 py-3 rounded-lg bg-green-600 text-white hover:bg-green-700 font-bold transition flex items-center gap-2 disabled:bg-gray-600 disabled:cursor-not-allowed"
                        >
                            <Save size={18} />
                            {saving ? "Saving Admission..." : "Save Admission Details"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}