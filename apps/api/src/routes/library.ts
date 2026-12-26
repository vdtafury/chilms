import { and, asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { bookChapters, books, courses, highlights } from '../db/schema.js';
import { authMw, requireRoles, requireTenant } from '../lib/auth.js';

export const libraryRouter = Router();
libraryRouter.use(authMw);

const chapterInput = z.object({
  titleAr: z.string().min(1, 'عنوان الفصل مطلوب'),
  paragraphs: z.array(z.string()).default([]),
  content: z.string().optional(), // alternative: one paragraph per line
});

const bookSchema = z.object({
  titleAr: z.string().min(1, 'عنوان الكتاب مطلوب'),
  titleEn: z.string().default(''),
  author: z.string().default(''),
  description: z.string().default(''),
  courseId: z.number().nullable().optional(),
  coverColor: z.string().default('#7a1b3d'),
  chapters: z.array(chapterInput).optional(),
});

function toParagraphs(ch: z.infer<typeof chapterInput>) {
  if (ch.paragraphs?.length) return ch.paragraphs;
  return (ch.content || '').split(/\n{1,}/).map((s) => s.trim()).filter(Boolean);
}

function decorateBook(book: typeof books.$inferSelect, tid: number) {
  const chapters = db
    .select()
    .from(bookChapters)
    .where(and(eq(bookChapters.bookId, book.id), eq(bookChapters.institutionId, tid)))
    .orderBy(asc(bookChapters.sortOrder), asc(bookChapters.id))
    .all();
  const course = book.courseId ? db.select().from(courses).where(eq(courses.id, book.courseId)).get() : null;
  return {
    ...book,
    courseTitle: course?.titleAr || '',
    chaptersCount: chapters.length,
    chapters: chapters.map((c) => ({ id: c.id, titleAr: c.titleAr, sortOrder: c.sortOrder })),
  };
}

libraryRouter.get('/books', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const rows = db.select().from(books).where(eq(books.institutionId, tid)).orderBy(asc(books.id)).all();
  res.json(rows.map((b) => decorateBook(b, tid)));
});

libraryRouter.post('/books', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = bookSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { chapters, ...data } = parsed.data;
  const created = db.transaction((tx) => {
    const book = tx
      .insert(books)
      .values({ ...data, courseId: data.courseId ?? null, institutionId: tid, createdBy: req.user!.id })
      .returning()
      .get();
    (chapters || []).forEach((ch, idx) => {
      tx.insert(bookChapters)
        .values({
          institutionId: tid,
          bookId: book.id,
          titleAr: ch.titleAr,
          sortOrder: idx,
          contentJson: JSON.stringify(toParagraphs(ch)),
        })
        .run();
    });
    return book;
  });
  res.status(201).json(decorateBook(created, tid));
});

libraryRouter.get('/books/:id', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const book = db.select().from(books).where(and(eq(books.id, id), eq(books.institutionId, tid))).get();
  if (!book) return res.status(404).json({ error: 'الكتاب غير موجود' });
  const chapters = db
    .select()
    .from(bookChapters)
    .where(and(eq(bookChapters.bookId, id), eq(bookChapters.institutionId, tid)))
    .orderBy(asc(bookChapters.sortOrder), asc(bookChapters.id))
    .all()
    .map((c) => ({
      id: c.id,
      titleAr: c.titleAr,
      sortOrder: c.sortOrder,
      paragraphs: safeJsonArray(c.contentJson),
    }));
  const course = book.courseId ? db.select().from(courses).where(eq(courses.id, book.courseId)).get() : null;
  res.json({ ...book, courseTitle: course?.titleAr || '', chapters });
});

libraryRouter.post('/books/:id/chapters', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const bookId = Number(req.params.id);
  const book = db.select().from(books).where(and(eq(books.id, bookId), eq(books.institutionId, tid))).get();
  if (!book) return res.status(404).json({ error: 'الكتاب غير موجود' });
  const parsed = chapterInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const count = db.select().from(bookChapters).where(eq(bookChapters.bookId, bookId)).all().length;
  const row = db
    .insert(bookChapters)
    .values({ institutionId: tid, bookId, titleAr: parsed.data.titleAr, sortOrder: count, contentJson: JSON.stringify(toParagraphs(parsed.data)) })
    .returning()
    .get();
  res.status(201).json({ id: row.id, titleAr: row.titleAr, sortOrder: row.sortOrder, paragraphs: safeJsonArray(row.contentJson) });
});

// --- Highlights (interactive reader) ---------------------------------------
const highlightSchema = z.object({
  bookId: z.number(),
  chapterId: z.number(),
  paragraphIndex: z.number().int().min(0),
  startOffset: z.number().int().min(0),
  endOffset: z.number().int().min(1),
  text: z.string().min(1),
  color: z.string().default('#fde047'),
  note: z.string().default(''),
});

libraryRouter.get('/books/:id/highlights', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const rows = db
    .select()
    .from(highlights)
    .where(and(eq(highlights.bookId, Number(req.params.id)), eq(highlights.userId, req.user!.id), eq(highlights.institutionId, tid)))
    .orderBy(asc(highlights.chapterId), asc(highlights.paragraphIndex), asc(highlights.startOffset))
    .all();
  res.json(rows);
});

libraryRouter.post('/highlights', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = highlightSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const row = db
    .insert(highlights)
    .values({ ...parsed.data, institutionId: tid, userId: req.user!.id })
    .returning()
    .get();
  res.status(201).json(row);
});

libraryRouter.patch('/highlights/:id', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const schema = z.object({ color: z.string().optional(), note: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'بيانات غير صحيحة' });
  const updated = db
    .update(highlights)
    .set(parsed.data)
    .where(and(eq(highlights.id, id), eq(highlights.userId, req.user!.id), eq(highlights.institutionId, tid)))
    .returning()
    .get();
  if (!updated) return res.status(404).json({ error: 'التظليل غير موجود' });
  res.json(updated);
});

libraryRouter.delete('/highlights/:id', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  db.delete(highlights)
    .where(and(eq(highlights.id, Number(req.params.id)), eq(highlights.userId, req.user!.id), eq(highlights.institutionId, tid)))
    .run();
  res.json({ ok: true });
});

function safeJsonArray(json: string): string[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}
