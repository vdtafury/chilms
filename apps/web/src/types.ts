import type { InstituteTheme } from './theme';

export type Role =
  | 'INSTITUTION_ADMIN'
  | 'ACADEMIC_MANAGER'
  | 'TEACHER'
  | 'TEACHING_ASSISTANT'
  | 'STUDENT'
  | 'PARENT';

export type InstituteType = 'institute' | 'university' | 'school' | 'training_center' | 'academy';

export interface Institute {
  id: number;
  nameAr: string;
  nameEn: string;
  type: InstituteType | string;
  email: string;
  phone: string;
  address: string;
  description: string;
  theme: InstituteTheme;
}


export interface User {
  id: number;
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

export interface StudentSummary {
  student: User;
  coursesCount: number;
  assignmentsTotal: number;
  submittedCount: number;
  gradedCount: number;
  pendingCount: number;
  overdueCount: number;
  averagePercent: number;
}

export interface CourseEnrollmentStat {
  courseId: number;
  titleAr: string;
  code: string;
  unitName?: string;
  accentColor: string;
  enrolledCount: number;
  teacherName: string;
  pendingCount: number;
  assignmentsCount: number;
  nextDueAt: number | null;
}

export interface DashboardGrade extends Submission {
  assignmentTitle: string;
  maxScore: number;
  courseTitle: string;
}

export interface DashboardSubmission extends Submission {
  assignmentTitle: string;
  courseTitle: string;
  studentName: string;
}

export interface DashboardStats {
  role: Role;
  institute: Institute | null;
  usersTotal: number;
  usersByRole: Record<string, number>;
  studentsTotal: number;
  teachersTotal: number;
  coursesTotal: number;
  booksTotal: number;
  pendingGrading: number;
  gradedCount: number;
  submissionsTotal: number;
  upcomingAssignments: Assignment[];
  recentSubmissions: DashboardSubmission[];
  enrollmentsPerCourse: CourseEnrollmentStat[];
  courses: Course[];
  studentSummary?: StudentSummary | null;
  pendingAssignments?: Assignment[];
  recentGrades?: DashboardGrade[];
  children?: StudentSummary[];
}
