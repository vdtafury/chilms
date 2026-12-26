import { integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

/**
 * CHILMS database schema.
 *
 * Multi-tenancy rule: every tenant-owned table carries `institutionId`.
 * The API always scopes queries by the caller's institutionId (from JWT),
 * except the Platform Super Admin who explicitly selects a tenant.
 *
 * `institution` (the tenant) is intentionally separated from
 * `academicUnits` (the tenant's internal hierarchy), whose `kind` values
 * depend on the institution type (university / school / training center...).
 */

const ts = (name: string) =>
  integer(name, { mode: 'number' })
    .notNull()
    .$defaultFn(() => Date.now());

export const institutions = sqliteTable('institutions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  slug: text('slug').notNull().unique(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull().default(''),
  // university | school | training_center | academy | institute
  type: text('type').notNull().default('university'),
  email: text('email').notNull().default(''),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  description: text('description').notNull().default(''),
  // trial | active | suspended
  status: text('status').notNull().default('trial'),
  // free | pro | enterprise
  plan: text('plan').notNull().default('free'),
  themeJson: text('theme_json').notNull().default('{}'),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const users = sqliteTable(
  'users',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    // null => platform-level identity (Super Admin only)
    institutionId: integer('institution_id'),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    fullName: text('full_name').notNull(),
    // PLATFORM_SUPER_ADMIN | INSTITUTION_ADMIN | ACADEMIC_MANAGER |
    // TEACHER | TEACHING_ASSISTANT | STUDENT | PARENT
    role: text('role').notNull(),
    status: text('status').notNull().default('active'), // active | inactive
    phone: text('phone').notNull().default(''),
    code: text('code').notNull().default(''), // student / employee code
    createdAt: ts('created_at'),
    updatedAt: ts('updated_at'),
  },
  (t) => [uniqueIndex('users_institution_email_idx').on(t.institutionId, t.email)],
);

export const academicUnits = sqliteTable('academic_units', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id').notNull(),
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

export const courses = sqliteTable('courses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id').notNull(),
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

export const enrollments = sqliteTable(
  'enrollments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    institutionId: integer('institution_id').notNull(),
    courseId: integer('course_id').notNull(),
    studentId: integer('student_id').notNull(),
    createdAt: ts('created_at'),
  },
  (t) => [uniqueIndex('enrollments_course_student_idx').on(t.courseId, t.studentId)],
);

export const parentStudents = sqliteTable(
  'parent_students',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    institutionId: integer('institution_id').notNull(),
    parentId: integer('parent_id').notNull(),
    studentId: integer('student_id').notNull(),
    createdAt: ts('created_at'),
  },
  (t) => [uniqueIndex('parent_students_idx').on(t.parentId, t.studentId)],
);

export const books = sqliteTable('books', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id').notNull(),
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

export const bookChapters = sqliteTable('book_chapters', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id').notNull(),
  bookId: integer('book_id').notNull(),
  titleAr: text('title_ar').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  // JSON array of paragraph strings
  contentJson: text('content_json').notNull().default('[]'),
  createdAt: ts('created_at'),
});

export const highlights = sqliteTable('highlights', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id').notNull(),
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

export const assignments = sqliteTable('assignments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id').notNull(),
  courseId: integer('course_id').notNull(),
  teacherId: integer('teacher_id').notNull(),
  titleAr: text('title_ar').notNull(),
  description: text('description').notNull().default(''),
  dueAt: integer('due_at', { mode: 'number' }).notNull(),
  maxScore: integer('max_score').notNull().default(100),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const submissions = sqliteTable(
  'submissions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    institutionId: integer('institution_id').notNull(),
    assignmentId: integer('assignment_id').notNull(),
    studentId: integer('student_id').notNull(),
    content: text('content').notNull().default(''),
    fileName: text('file_name').notNull().default(''),
    // submitted | graded
    status: text('status').notNull().default('submitted'),
    score: real('score'),
    feedback: text('feedback').notNull().default(''),
    submittedAt: ts('submitted_at'),
    gradedAt: integer('graded_at', { mode: 'number' }),
    gradedBy: integer('graded_by'),
  },
  (t) => [uniqueIndex('submissions_assignment_student_idx').on(t.assignmentId, t.studentId)],
);

export const notifications = sqliteTable('notifications', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  institutionId: integer('institution_id'),
  userId: integer('user_id').notNull(),
  titleAr: text('title_ar').notNull(),
  bodyAr: text('body_ar').notNull().default(''),
  type: text('type').notNull().default('info'),
  link: text('link').notNull().default(''),
  isRead: integer('is_read').notNull().default(0),
  createdAt: ts('created_at'),
});
