// src/student/types.ts

export interface Student {
  id: number;
  FullName: string;
  PassportNumber: string;
  DateofBirth: string | null;
  FatherName: string | null;
  MotherName: string | null;
  PlaceofBirth: string | null;
  Nationality: string | null;
  Gender: string | null;
  PhoneNumber: string | null;
  Email: string | null;

  AppliedDegree: string | null;
  referred_by?: number | null;
  HighSchoolName: string | null;
  HighSchoolCountry: string | null;
  Grade: number | null;

  RegistrarName: string | null;
  ApplicationStatus: string | null;

  University: string | null;
  ProgramName: string | null;
  Major: string | null;
  StartDate: string | null;

  Photo: string | null;
  Passport: string | null;
  Transcript: string | null;
  YOSCertificate: string | null;
  LanguageCertificate: string | null;
  Diploma: string | null;

  createdat: string | null;
}

export interface NewStudentForm {
  FullName: string;
  PassportNumber: string;
  Nationality: string;
  Gender: string;
  PhoneNumber: string;
  Email: string;
  DateofBirth: string;
  PlaceofBirth: string;
  FatherName: string;
  MotherName: string;
  HighSchoolName: string;
  HighSchoolCountry: string;
  Grade: string;

  AppliedDegree: string;
  referred_by: number | null;
  RegistrarName: string;
  ApplicationStatus: string;

  // 🔥 هدول ضروريين جداً
  University: string | null;
  ProgramName: string | null;
  Major: string | null;
  StartDate: string | null;

  // Files
  PhotoFile: File | null;
  PassportFile: File | null;
  TranscriptFile: File | null;
  YOSFile: File | null;
  LanguageFile: File | null;
  DiplomaFile: File | null;
}
