import { bigint, integer, pgTable, real, serial, text, uniqueIndex } from 'drizzle-orm/pg-core';

/**
 * CHILMS database schema (PostgreSQL — Supabase in production).
 *
 * Single-institute product: CHILMS serves exactly one institution — Cairo
 * Higher Institute (CHI). Institute profile/branding lives in the
 * singleton `institute` table (one row); there is no multi-tenancy,
 * no platform tier, and no per-tenant scoping in queries.
 *
 * Timestamps are epoch milliseconds in bigint columns mapped to TS
 * `number` (mode: 'number') so application code stays simple.
 */

const ts = (name: string) =>
  bigint(name, { mode: 'number' })
    .notNull()
    .$defaultFn(() => Date.now());

/** The one institute this platform serves (singleton row, id = 1). */
export const institute = pgTable('institute', {
  id: serial('id').primaryKey(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull().default(''),
  // university | school | training_center | academy | institute
  type: text('type').notNull().default('institute'),
  email: text('email').notNull().default(''),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  description: text('description').notNull().default(''),
  themeJson: text('theme_json').notNull().default('{}'),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  fullName: text('full_name').notNull(),
  // INSTITUTION_ADMIN | ACADEMIC_MANAGER | TEACHER | TEACHING_ASSISTANT |
  // STUDENT | PARENT
  role: text('role').notNull(),
  status: text('status').notNull().default('active'), // active | inactive
  phone: text('phone').notNull().default(''),
  code: text('code').notNull().default(''), // student / employee code
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const academicUnits = pgTable('academic_units', {
  id: serial('id').primaryKey(),
  parentId: integer('parent_id'),
  // faculty | department | program | semester | stage | grade | class |
  // batch | group | track | cohort
  kind: text('kind').notNull(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull().default(''),
  code: text('code').notNull().default(''),
  accentColor: text('accent_color').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const courses = pgTable('courses', {
  id: serial('id').primaryKey(),
  unitId: integer('unit_id'),
  teacherId: integer('teacher_id'),
  taId: integer('ta_id'),
  code: text('code').notNull().default(''),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull().default(''),
  description: text('description').notNull().default(''),
  credits: real('credits').notNull().default(3),
  semesterLabel: text('semester_label').notNull().default(''),
  accentColor: text('accent_color').notNull().default(''),
  capacity: integer('capacity').notNull().default(0),
  status: text('status').notNull().default('active'), // active | archived
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const enrollments = pgTable(
  'enrollments',
  {
    id: serial('id').primaryKey(),
    courseId: integer('course_id').notNull(),
    studentId: integer('student_id').notNull(),
    createdAt: ts('created_at'),
  },
  (t) => [uniqueIndex('enrollments_course_student_idx').on(t.courseId, t.studentId)],
);

export const parentStudents = pgTable(
  'parent_students',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id').notNull(),
    studentId: integer('student_id').notNull(),
    createdAt: ts('created_at'),
  },
  (t) => [uniqueIndex('parent_students_idx').on(t.parentId, t.studentId)],
);

export const books = pgTable('books', {
  id: serial('id').primaryKey(),
  titleAr: text('title_ar').notNull(),
  titleEn: text('title_en').notNull().default(''),
  author: text('author').notNull().default(''),
  description: text('description').notNull().default(''),
  courseId: integer('course_id'),
  coverColor: text('cover_color').notNull().default('#7a1b3d'),
  createdBy: integer('created_by'),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const bookChapters = pgTable('book_chapters', {
  id: serial('id').primaryKey(),
  bookId: integer('book_id').notNull(),
  titleAr: text('title_ar').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  // JSON array of paragraph strings
  contentJson: text('content_json').notNull().default('[]'),
  createdAt: ts('created_at'),
});

export const highlights = pgTable('highlights', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  bookId: integer('book_id').notNull(),
  chapterId: integer('chapter_id').notNull(),
  paragraphIndex: integer('paragraph_index').notNull(),
  startOffset: integer('start_offset').notNull(),
  endOffset: integer('end_offset').notNull(),
  text: text('text').notNull(),
  color: text('color').notNull().default('#fde047'),
  note: text('note').notNull().default(''),
  createdAt: ts('created_at'),
});

export const assignments = pgTable('assignments', {
  id: serial('id').primaryKey(),
  courseId: integer('course_id').notNull(),
  teacherId: integer('teacher_id').notNull(),
  titleAr: text('title_ar').notNull(),
  description: text('description').notNull().default(''),
  dueAt: bigint('due_at', { mode: 'number' }).notNull(),
  maxScore: integer('max_score').notNull().default(100),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const submissions = pgTable(
  'submissions',
  {
    id: serial('id').primaryKey(),
    assignmentId: integer('assignment_id').notNull(),
    studentId: integer('student_id').notNull(),
    content: text('content').notNull().default(''),
    fileName: text('file_name').notNull().default(''),
    // submitted | graded
    status: text('status').notNull().default('submitted'),
    score: real('score'),
    feedback: text('feedback').notNull().default(''),
    submittedAt: ts('submitted_at'),
    gradedAt: bigint('graded_at', { mode: 'number' }),
    gradedBy: integer('graded_by'),
  },
  (t) => [uniqueIndex('submissions_assignment_student_idx').on(t.assignmentId, t.studentId)],
);

export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull(),
  titleAr: text('title_ar').notNull(),
  bodyAr: text('body_ar').notNull().default(''),
  type: text('type').notNull().default('info'),
  link: text('link').notNull().default(''),
  isRead: integer('is_read').notNull().default(0),
  createdAt: ts('created_at'),
});
