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

export const COLUMN_ORDER: ApplicationStatus[] = [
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

/**
 * ✅ هذا الشكل النهائي اللي راح نستخدمه في البورد والمودال
 * - حقول التقديم من applicationsTable
 * - حقول الطالب من StudentsTable
 * - application_id لربط التحديث بالجدول الصحيح
 */
export type Student = {
  // من applicationsTable
  application_id: number;
  student_name: string;
  university: string;
  department: string;
  degree: string;
  language: string;
  intake: string;
  admission_status: ApplicationStatus | null;
  user_name: string;
  role: string;
  created_by: string;
  created_at: string;

  // من StudentsTable (نفس بياناتك القديمة)
  id: number | null; // student id (قد يكون null لو ما لقينا طالب مطابق)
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
  ProgramName?: string;
  UniversityName?: string;
  createdat?: string; // إن كان موجود عندك في StudentsTable
};