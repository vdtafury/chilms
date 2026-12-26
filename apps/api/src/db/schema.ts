import {
  bigint,
  index,
  integer,
  pgTable,
  real,
  serial,
  text,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

const ts = (name: string) =>
  bigint(name, { mode: 'number' })
    .notNull()
    .$defaultFn(() => Date.now());

export const institute = pgTable('institute', {
  id: serial('id').primaryKey(),
  nameAr: text('name_ar').notNull(),
  nameEn: text('name_en').notNull().default(''),
  type: text('type').notNull().default('institute'),
  email: text('email').notNull().default(''),
  phone: text('phone').notNull().default(''),
  address: text('address').notNull().default(''),
  description: text('description').notNull().default(''),
  themeJson: text('theme_json').notNull().default('{}'),
  createdAt: ts('created_at'),
  updatedAt: ts('updated_at'),
});

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    fullName: text('full_name').notNull(),
    role: text('role').notNull(),
    status: text('status').notNull().default('active'),
    phone: text('phone').notNull().default(''),
    code: text('code').notNull().default(''),
    createdAt: ts('created_at'),
    updatedAt: ts('updated_at'),
  },
  (t) => [index('users_role_status_idx').on(t.role, t.status)],
);

export const academicUnits = pgTable(
  'academic_units',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id'),
    kind: text('kind').notNull(),
    nameAr: text('name_ar').notNull(),
    nameEn: text('name_en').notNull().default(''),
    code: text('code').notNull().default(''),
    accentColor: text('accent_color').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: ts('created_at'),
    updatedAt: ts('updated_at'),
  },
  (t) => [index('academic_units_parent_idx').on(t.parentId)],
);

export const courses = pgTable(
  'courses',
  {
    id: serial('id').primaryKey(),
    unitId: integer('unit_id').references(() => academicUnits.id, { onDelete: 'set null' }),
    teacherId: integer('teacher_id').references(() => users.id, { onDelete: 'set null' }),
    taId: integer('ta_id').references(() => users.id, { onDelete: 'set null' }),
    code: text('code').notNull().default(''),
    titleAr: text('title_ar').notNull(),
    titleEn: text('title_en').notNull().default(''),
    description: text('description').notNull().default(''),
    credits: real('credits').notNull().default(3),
    semesterLabel: text('semester_label').notNull().default(''),
    accentColor: text('accent_color').notNull().default(''),
    capacity: integer('capacity').notNull().default(0),
    status: text('status').notNull().default('active'),
    createdAt: ts('created_at'),
    updatedAt: ts('updated_at'),
  },
  (t) => [index('courses_unit_idx').on(t.unitId), index('courses_teacher_idx').on(t.teacherId)],
);

export const enrollments = pgTable(
  'enrollments',
  {
    id: serial('id').primaryKey(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    studentId: integer('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: ts('created_at'),
  },
  (t) => [
    uniqueIndex('enrollments_course_student_idx').on(t.courseId, t.studentId),
    index('enrollments_student_idx').on(t.studentId),
  ],
);

export const parentStudents = pgTable(
  'parent_students',
  {
    id: serial('id').primaryKey(),
    parentId: integer('parent_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    studentId: integer('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: ts('created_at'),
  },
  (t) => [uniqueIndex('parent_students_idx').on(t.parentId, t.studentId)],
);

export const books = pgTable(
  'books',
  {
    id: serial('id').primaryKey(),
    titleAr: text('title_ar').notNull(),
    titleEn: text('title_en').notNull().default(''),
    author: text('author').notNull().default(''),
    description: text('description').notNull().default(''),
    courseId: integer('course_id').references(() => courses.id, { onDelete: 'set null' }),
    coverColor: text('cover_color').notNull().default('#7a1b3d'),
    createdBy: integer('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: ts('created_at'),
    updatedAt: ts('updated_at'),
  },
  (t) => [index('books_course_idx').on(t.courseId)],
);

export const bookChapters = pgTable(
  'book_chapters',
  {
    id: serial('id').primaryKey(),
    bookId: integer('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    titleAr: text('title_ar').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    contentJson: text('content_json').notNull().default('[]'),
    createdAt: ts('created_at'),
  },
  (t) => [index('book_chapters_book_idx').on(t.bookId, t.sortOrder)],
);

export const highlights = pgTable(
  'highlights',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bookId: integer('book_id')
      .notNull()
      .references(() => books.id, { onDelete: 'cascade' }),
    chapterId: integer('chapter_id')
      .notNull()
      .references(() => bookChapters.id, { onDelete: 'cascade' }),
    paragraphIndex: integer('paragraph_index').notNull(),
    startOffset: integer('start_offset').notNull(),
    endOffset: integer('end_offset').notNull(),
    text: text('text').notNull(),
    color: text('color').notNull().default('#fde047'),
    note: text('note').notNull().default(''),
    createdAt: ts('created_at'),
  },
  (t) => [index('highlights_user_book_idx').on(t.userId, t.bookId)],
);

export const assignments = pgTable(
  'assignments',
  {
    id: serial('id').primaryKey(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    teacherId: integer('teacher_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    titleAr: text('title_ar').notNull(),
    description: text('description').notNull().default(''),
    dueAt: bigint('due_at', { mode: 'number' }).notNull(),
    maxScore: integer('max_score').notNull().default(100),
    createdAt: ts('created_at'),
    updatedAt: ts('updated_at'),
  },
  (t) => [index('assignments_course_idx').on(t.courseId)],
);

export const submissions = pgTable(
  'submissions',
  {
    id: serial('id').primaryKey(),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    studentId: integer('student_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    content: text('content').notNull().default(''),
    fileName: text('file_name').notNull().default(''),
    status: text('status').notNull().default('submitted'),
    score: real('score'),
    feedback: text('feedback').notNull().default(''),
    submittedAt: ts('submitted_at'),
    gradedAt: bigint('graded_at', { mode: 'number' }),
    gradedBy: integer('graded_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (t) => [
    uniqueIndex('submissions_assignment_student_idx').on(t.assignmentId, t.studentId),
    index('submissions_student_idx').on(t.studentId),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    titleAr: text('title_ar').notNull(),
    bodyAr: text('body_ar').notNull().default(''),
    type: text('type').notNull().default('info'),
    link: text('link').notNull().default(''),
    isRead: integer('is_read').notNull().default(0),
    createdAt: ts('created_at'),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.createdAt)],
);
