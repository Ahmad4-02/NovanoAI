// src/student/api.ts (الكود الكامل مع الحقول الجديدة وتصحيح الأخطاء)

import { supabase } from "../../supabase/supabaseClient";
// ⚠️ تأكد أنك تستورد الواجهات ProgramData و NewProgramFormAPI
import type { Student, NewStudentForm } from "./types"; // أو أي مكان تعرف فيه الطالب
import { uploadSingleFile } from "./upload"; // (Existing import)

// ------------------------------------
// Interfaces (ProgramData & NewProgramFormAPI) - نستخدم هنا تعريف داخلي للحقول الجديدة
// ------------------------------------
interface ProgramData {
    id: number;
    UniversityName: string;
    ProgramName: string;
    degree: string | null;
    language: string | null;
    tuition_before_discount: number | null;
    tuition_after_discount: number | null;
    cash_discount: number | null;
    tuition_unit: number | null;
    status: string | null;
    
    // ⬅️ الحقول الجديدة المضافة
    EducationType: string | null;
    Duration: string | null;
    ApplicationFee: number | null;
    Installment: number | null;
    AdmissionRequirements: string | null;
    StartDate: string | null;
    EndDate: string | null;
}

interface NewProgramFormAPI {
    UniversityName: string;
    ProgramName: string;
    degree: string | null;
    language: string | null;
    tuition_before_discount: string | null;
    tuition_after_discount: string | null;
    cash_discount: string | null;
    tuition_unit: string | null;
    status: string | null;
    
    // ⬅️ الحقول الجديدة المضافة
    EducationType: string | null;
    Duration: string | null;
    ApplicationFee: string | null; // يتم التعامل معها كـ string من النموذج
    Installment: string | null;     // يتم التعامل معها كـ string من النموذج
    AdmissionRequirements: string | null;
    StartDate: string | null;
    EndDate: string | null;
}
// ------------------------------------


/* ============================================================
   1) GET ALL STUDENTS (Existing & Fixed)
   ============================================================ */
export async function getStudents(): Promise<Student[]> {
  const { data, error } = await supabase
    .from("StudentsTable")
    .select(`id, PassportNumber, FullName, Nationality, DateofBirth, FatherName, MotherName, PlaceofBirth, Gender, PhoneNumber, Email, AppliedDegree, HighSchoolName, HighSchoolCountry, Grade, RegistrarName, ApplicationStatus, createdat, ProgramName, University, Major, StartDate, Photo, Passport, Transcript, YOSCertificate, LanguageCertificate, Diploma`)
    .order("id", { ascending: true });

  if (error) {
    console.error("Error loading students:", error);
    return [];
  }

  return data as Student[];
}

/* ============================================================
   2) INSERT STUDENT (Existing - Modified for NewLead default)
   ============================================================ */
export async function insertStudent(form: NewStudentForm): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const fullName = form.FullName;
    const passportNumber = form.PassportNumber;

    const [ photoUrl, passportUrl, transcriptUrl, yosUrl, languageUrl, diplomaUrl, ] = await Promise.all([
      uploadSingleFile(form.PhotoFile, "photo", fullName, passportNumber),
      uploadSingleFile(form.PassportFile, "passport", fullName, passportNumber),
      uploadSingleFile( form.TranscriptFile, "transcript", fullName, passportNumber ),
      uploadSingleFile(form.YOSFile, "yos", fullName, passportNumber),
      uploadSingleFile( form.LanguageFile, "language", fullName, passportNumber ),
      uploadSingleFile(form.DiplomaFile, "diploma", fullName, passportNumber),
    ]);
    
    const payload = {
      FullName: form.FullName?.trim() || "",
      PassportNumber: form.PassportNumber?.trim() || "TEMP-MANUAL-LEAD", // ⬅️ قيمة مؤقتة إذا لم يُرسل
      Nationality: form.Nationality?.trim() || "",
      Gender: form.Gender?.trim() || "",
      PhoneNumber: form.PhoneNumber?.trim() || "",
      Email: form.Email?.trim() || "",
      AppliedDegree: form.AppliedDegree?.trim() || "",
      RegistrarName: form.RegistrarName?.trim() || "",
      ApplicationStatus: form.ApplicationStatus || "NewLead", // ⬅️ تم التعديل إلى "NewLead" كحالة افتراضية

      DateofBirth: form.DateofBirth?.trim() || "",
      FatherName: form.FatherName?.trim() || "",
      MotherName: form.MotherName?.trim() || "",
      PlaceofBirth: form.PlaceofBirth?.trim() || "",
      HighSchoolName: form.HighSchoolName?.trim() || "",
      HighSchoolCountry: form.HighSchoolCountry?.trim() || "",
      Grade: form.Grade ? Number(form.Grade) : null,

      University: null, ProgramName: null, Major: null, StartDate: null,

      Photo: photoUrl, Passport: passportUrl, Transcript: transcriptUrl, YOSCertificate: yosUrl, 
       LanguageCertificate: languageUrl, Diploma: diplomaUrl,

      createdat: new Date().toISOString().split("T")[0],
    };

    const { error } = await supabase.from("StudentsTable").insert([payload]);

    if (error) {
      console.error("Insert error:", error);
      return { success: false, message: error.message };
    }

    return { success: true, message: "Student added successfully" };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/* ============================================================
   3) UPDATE STUDENT (FULL EDIT) (Existing)
   ============================================================ */
export async function updateStudent(
  id: number,
  form: NewStudentForm
): Promise<{ success: boolean; message: string }> {
  try {
    const updateData: any = {
      FullName: form.FullName, PassportNumber: form.PassportNumber, Nationality: form.Nationality, 
       Gender: form.Gender, PhoneNumber: form.PhoneNumber, Email: form.Email, 
       AppliedDegree: form.AppliedDegree, RegistrarName: form.RegistrarName, ApplicationStatus: form.ApplicationStatus,

      DateofBirth: form.DateofBirth, FatherName: form.FatherName, MotherName: form.MotherName, 
       PlaceofBirth: form.PlaceofBirth, HighSchoolName: form.HighSchoolName, HighSchoolCountry: form.HighSchoolCountry, 
       Grade: form.Grade ? Number(form.Grade) : null,
    };

    async function uploadIfChanged(file: File | null, category: string) {
      if (!file) return null;
      return await uploadSingleFile(file, category, form.FullName, form.PassportNumber);
    }

    const uploaded = await Promise.all([
      uploadIfChanged(form.PhotoFile, "photo"), uploadIfChanged(form.PassportFile, "passport"), 
       uploadIfChanged(form.TranscriptFile, "transcript"), uploadIfChanged(form.YOSFile, "yos"), 
       uploadIfChanged(form.LanguageFile, "language"), uploadIfChanged(form.DiplomaFile, "diploma"),
    ]);

    const fields = [ "Photo", "Passport", "Transcript", "YOSCertificate", "LanguageCertificate", "Diploma", ];

    uploaded.forEach((url, i) => {
      if (url) updateData[fields[i]] = url;
    });

    const { error } = await supabase.from("StudentsTable").update(updateData).eq("id", id);

    if (error) return { success: false, message: error.message };

    return { success: true, message: "Student updated successfully" };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/* ============================================================
   4) UPDATE ADMISSION (Existing)
   ============================================================ */
export async function updateAdmission(
  id: number,
  data: { University: string | null; ProgramName: string | null; Major: string | null; StartDate: string | null; }
) {
  try {
    const { error } = await supabase
      .from("StudentsTable")
      .update({ University: data.University, ProgramName: data.ProgramName, Major: data.Major, StartDate: data.StartDate, })
      .eq("id", id);

    if (error) return { success: false, message: error.message };

    return { success: true };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
}

/* ============================================================
   5) DELETE STUDENT (Existing)
   ============================================================ */
export async function deleteStudent(id: number) {
  const { error } = await supabase.from("StudentsTable").delete().eq("id", id);

  if (error) return { success: false, message: error.message };

  return { success: true };
}

/* ============================================================
   6) GET PROGRAMS (Fixed - Added new fields)
   ============================================================ */
export async function getProgramsTable(): Promise<{ data: ProgramData[] | null, error: any }> {
  const { data, error } = await supabase
    .from("ProgramsTable")
    .select(`id, UniversityName, ProgramName, degree, language, tuition_before_discount, tuition_after_discount, cash_discount, tuition_unit, status, EducationType, Duration, ApplicationFee, Installment, AdmissionRequirements, StartDate, EndDate`) // ⬅️ إضافة الحقول الجديدة
    .order("UniversityName", { ascending: true });

  if (error) {
     console.error("Error fetching programs:", error);
     return { data: [], error: error };
  }

  return { data: (data as ProgramData[]), error: null };
}

/* ============================================================
   7) GET STUDENT BY ID (Fixed)
   ============================================================ */
export async function getStudentById(id: number): Promise<Student | null> {
  const { data, error } = await supabase
    .from("StudentsTable")
    .select(`id, PassportNumber, FullName, Nationality, DateofBirth, FatherName, MotherName, PlaceofBirth, Gender, PhoneNumber, Email, AppliedDegree, HighSchoolName, HighSchoolCountry, Grade, RegistrarName, ApplicationStatus, createdat, ProgramName, University, Major, StartDate, Photo, Passport, Transcript, YOSCertificate, LanguageCertificate, Diploma`)
    .eq("id", id)
    .single();

  if (error) return null;

  return data as Student;
}


/* ============================================================
   8) INSERT PROGRAM (New - Added new fields)
   ============================================================ */
export async function insertProgram(form: NewProgramFormAPI): Promise<{ success: boolean; message: string }> {
    try {
        const payload = {
            "UniversityName": form.UniversityName, "ProgramName": form.ProgramName, "degree": form.degree, "language": form.language,
            "tuition_before_discount": form.tuition_before_discount ? Number(form.tuition_before_discount) : null,
            "tuition_after_discount": form.tuition_after_discount ? Number(form.tuition_after_discount) : null,
            "cash_discount": form.cash_discount ? Number(form.cash_discount) : null,
            "tuition_unit": form.tuition_unit ? Number(form.tuition_unit) : null,
            "status": form.status || 'active',
            
            // ⬅️ إضافة الحقول الجديدة ⬅️
            "EducationType": form.EducationType,
            "Duration": form.Duration,
            "ApplicationFee": form.ApplicationFee ? Number(form.ApplicationFee) : null,
            "Installment": form.Installment ? Number(form.Installment) : null,
            "AdmissionRequirements": form.AdmissionRequirements,
            "StartDate": form.StartDate,
            "EndDate": form.EndDate,
        };

        const { error } = await supabase.from("ProgramsTable").insert([payload]);

        if (error) { return { success: false, message: `Failed to insert program: ${error.message}` }; }
        return { success: true, message: "Program inserted successfully." };

    } catch (err: any) { return { success: false, message: `An unexpected error occurred: ${err.message}` }; }
}


/* ============================================================
   9) UPDATE PROGRAM (New - Added new fields)
   ============================================================ */
export async function updateProgram(id: number, form: NewProgramFormAPI): Promise<{ success: boolean; message: string }> {
    try {
        const payload = {
            "UniversityName": form.UniversityName, "ProgramName": form.ProgramName, "degree": form.degree, "language": form.language,
            "tuition_before_discount": form.tuition_before_discount ? Number(form.tuition_before_discount) : null,
            "tuition_after_discount": form.tuition_after_discount ? Number(form.tuition_after_discount) : null,
            "cash_discount": form.cash_discount ? Number(form.cash_discount) : null,
            "tuition_unit": form.tuition_unit ? Number(form.tuition_unit) : null,
            "status": form.status || 'active',
            
            // ⬅️ إضافة الحقول الجديدة ⬅️
            "EducationType": form.EducationType,
            "Duration": form.Duration,
            "ApplicationFee": form.ApplicationFee ? Number(form.ApplicationFee) : null,
            "Installment": form.Installment ? Number(form.Installment) : null,
            "AdmissionRequirements": form.AdmissionRequirements,
            "StartDate": form.StartDate,
            "EndDate": form.EndDate,
        };

        const { error } = await supabase.from("ProgramsTable").update(payload).eq("id", id);

        if (error) { return { success: false, message: `Failed to update program: ${error.message}` }; }
        return { success: true, message: "Program updated successfully." };

    } catch (err: any) { return { success: false, message: `An unexpected error occurred: ${err.message}` }; }
}


/* ============================================================
   10) DELETE PROGRAM (Existing)
   ============================================================ */
export async function deleteProgram(id: number): Promise<{ success: boolean; message: string }> {
    try {
        const { error } = await supabase.from("ProgramsTable").delete().eq("id", id);

        if (error) { return { success: false, message: `Failed to delete program: ${error.message}` }; }
        return { success: true, message: "Program deleted successfully." };

    } catch (err: any) { return { success: false, message: err.message }; }
}

export type { ProgramData, NewProgramFormAPI };