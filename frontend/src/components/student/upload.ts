// src/student/upload.ts
import { supabase } from "../../supabase/supabaseClient";

// تنظيف الأسماء لتناسب اسم الملف
export function cleanString(str: string): string {
  return str
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "");
}

/**
 * رفع ملف واحد إلى Storage
 * 
 * @param file ملف المستخدم
 * @param fileType نوع الملف (photo, passport, transcript...)
 * @param fullName اسم الطالب
 * @param passportNumber رقم الجواز
 * @returns رابط الملف النهائي أو null
 */
export async function uploadSingleFile(
  file: File | null | undefined,
  fileType: string,
  fullName: string,
  passportNumber: string
): Promise<string | null> {
  if (!file) return null;

  const cleanName = cleanString(fullName);
  const cleanPassport = cleanString(passportNumber);

  const timestamp = Date.now();
  const ext = file.name.split(".").pop();
  const fileName = `${fileType}_${cleanName}_${cleanPassport}_${timestamp}.${ext}`;

  // تحديد المجلد الصحيح
  const folderName = fileType.toLowerCase();

  const filePath = `${folderName}/${fileName}`;

  const {error} = await supabase.storage
    .from("studentsFiles")
    .upload(filePath, file);

  if (error) {
    console.error("Upload error:", error);
    return null;
  }

  // جلب رابط الملف
  const { data: publicUrlData } = supabase.storage
    .from("studentsFiles")
    .getPublicUrl(filePath);

  return publicUrlData.publicUrl;
}
