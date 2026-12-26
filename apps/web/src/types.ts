import type { InstitutionTheme } from './theme';

export type Role =
  | 'PLATFORM_SUPER_ADMIN'
  | 'INSTITUTION_ADMIN'
  | 'ACADEMIC_MANAGER'
  | 'TEACHER'
  | 'TEACHING_ASSISTANT'
  | 'STUDENT'
  | 'PARENT';

export type InstitutionType = 'university' | 'school' | 'training_center' | 'academy' | 'institute';

export interface Institution {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  type: InstitutionType | string;
  email: string;
  phone: string;
  address: string;
  description: string;
  status: 'trial' | 'active' | 'suspended' | string;
  plan: 'free' | 'pro' | 'enterprise' | string;
  themeJson?: string;
  theme?: InstitutionTheme;
  createdAt: number;
  updatedAt?: number;
  stats?: { users: number; courses: number; students: number; teachers: number };
}

export interface PublicInstitution {
  id: number;
  slug: string;
  nameAr: string;
  nameEn: string;
  type: string;
  theme: InstitutionTheme;
}

export interface User {
  id: number;
  institutionId: number | null;
  email: string;
  fullName: string;
  role: Role;
  status: string;
  phone: string;
  code: string;
  createdAt: number;
  linkedStudents?: User[];
}

export type UnitKind =
  | 'faculty' | 'department' | 'program' | 'semester'
  | 'stage' | 'grade' | 'class' | 'batch' | 'group' | 'track' | 'cohort';

export interface AcademicUnit {
  id: number;
  institutionId: number;
  parentId: number | null;
  kind: UnitKind | string;
  nameAr: string;
  nameEn: string;
  code: string;
  accentColor: string;
  sortOrder: number;
  coursesCount?: number;
}

export interface Course {
  id: number;
  institutionId: number;
  unitId: number | null;
  teacherId: number | null;
  taId: number | null;
  code: string;
  titleAr: string;
  titleEn: string;
  description: string;
  credits: number;
  semesterLabel: string;
  accentColor: string;
  capacity: number;
  status: string;
  teacher?: User | null;
  ta?: User | null;
  teacherName?: string;
  unit?: { id: number; nameAr: string; kind: string; accentColor: string } | null;
  unitName?: string;
  enrolledCount?: number;
  assignmentsCount?: number;
  students?: User[];
}

export interface BookChapterMeta {
  id: number;
  titleAr: string;
  sortOrder: number;
  paragraphs?: string[];
}

export interface Book {
  id: number;
  institutionId: number;
  titleAr: string;
  titleEn: string;
  author: string;
  description: string;
  courseId: number | null;
  coverColor: string;
  chaptersCount?: number;
  courseTitle?: string;
  chapters?: BookChapterMeta[];
}

export interface Highlight {
  id: number;
  bookId: number;
  chapterId: number;
  paragraphIndex: number;
  startOffset: number;
  endOffset: number;
  text: string;
  color: string;
  note: string;
  createdAt: number;
}

export interface Submission {
  id: number;
  assignmentId?: number;
  studentId: number;
  content: string;
  fileName: string;
  status: 'submitted' | 'graded' | string;
  score: number | null;
  feedback: string;
  submittedAt: number;
  gradedAt: number | null;
  student?: User | null;
  studentName?: string;
}

export interface Assignment {
  id: number;
  institutionId: number;
  courseId: number;
  teacherId: number;
  titleAr: string;
  description: string;
  dueAt: number;
  maxScore: number;
  courseTitle?: string;
  courseCode?: string;
  accentColor?: string;
  enrolledCount?: number;
  submissionsCount?: number;
  gradedCount?: number;
  mySubmission?: Submission | null;
  submissions?: Submission[];
}

export interface AppNotification {
  id: number;
  userId: number;
  titleAr: string;
  bodyAr: string;
  type: string;
  link: string;
  isRead: number;
  createdAt: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export type DashboardStats = Record<string, any>;
