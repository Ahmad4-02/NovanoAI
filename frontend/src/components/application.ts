export interface Application {
  id: string;
  student_name: string;
  university: string;
  department: string;
  degree: string;
  language: string;
  intake: string;
  admission_status: string;
  user_name: string | null;
  role: string | null;
  created_by: string | null;
  created_at: string;
}
