import { BookOpen, Library, Plus, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingCenter,
  Modal,
  PageHeader,
  Select,
  Textarea,
  useAsync,
  useToast,
} from '../components/ui';
import { ACCENT_PALETTE } from '../theme';
import type { Book, Course } from '../types';

const emptyForm = {
  titleAr: '', titleEn: '', author: '', description: '', courseId: '',
  coverColor: '#7a1b3d', chapterTitle: 'الفصل الأول', chapterContent: '',
};

export default function LibraryPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useAsync<Book[]>(() => api('/books'));
  const { data: courses } = useAsync<Course[]>(() => api('/courses'));
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const canAdd = ['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'].includes(user?.role || '');
  const books = data || [];
  const courseList = courses || [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? books.filter((b) => b.titleAr.toLowerCase().includes(q) || b.author.toLowerCase().includes(q))
      : books;
  }, [books, search]);

  const create = async () => {
    setSaving(true);
    try {
      await api('/books', {
        method: 'POST',
        body: {
          titleAr: form.titleAr,
          titleEn: form.titleEn,
          author: form.author,
          description: form.description,
          courseId: form.courseId ? Number(form.courseId) : null,
          coverColor: form.coverColor,
          chapters: form.chapterContent.trim()
            ? [{ titleAr: form.chapterTitle || 'الفصل الأول', content: form.chapterContent }]
            : [],
        },
      });
      toast('تمت إضافة الكتاب إلى مكتبة المؤسسة');
      setOpen(false);
      setForm(emptyForm);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingCenter />;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="المكتبة والكتب"
        subtitle="كتب ومراجع المؤسسة — اقرأها في القارئ التفاعلي مع التظليل والملاحظات"
        actions={
          canAdd && (
            <Button onClick={() => setOpen(true)}>
              <Plus size={17} /> إضافة كتاب
            </Button>
          )
        }
      />

      <div className="relative mb-6 max-w-md">
        <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/50" />
        <Input placeholder="ابحث بعنوان الكتاب أو المؤلف…" value={search} onChange={(e) => setSearch(e.target.value)} className="pe-9" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Library size={28} />}
          title="لا توجد كتب مطابقة"
          desc={canAdd ? 'أضف أول كتاب للمؤسسة مع فصوله، وسيظهر للطلاب فوراً في المكتبة.' : 'ستظهر كتب المؤسسة هنا فور إضافتها.'}
          action={canAdd ? <Button onClick={() => setOpen(true)}><Plus size={16} /> إضافة كتاب</Button> : undefined}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((book) => (
            <Link key={book.id} to={`/app/library/${book.id}/read`} className="group block">
              <Card className="flex h-full flex-col overflow-hidden transition duration-300 group-hover:-translate-y-1 group-hover:shadow-pop">
                {/* Cover */}
                <div
                  className="relative flex h-44 flex-col justify-between overflow-hidden p-5 text-white"
                  style={{ background: `linear-gradient(140deg, ${book.coverColor}, ${shade(book.coverColor, -35)})` }}
                >
                  <div className="pointer-events-none absolute -left-8 -top-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" aria-hidden />
                  <div className="relative flex items-start justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
                      <BookOpen size={19} />
                    </span>
                    <span className="num rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-bold backdrop-blur-sm">
                      {num(book.chaptersCount || 0)} فصل
                    </span>
                  </div>
                  <div className="relative">
                    <h3 className="text-lg font-extrabold leading-snug">{book.titleAr}</h3>
                    {book.titleEn && <p className="mt-0.5 truncate text-xs text-white/65" dir="ltr">{book.titleEn}</p>}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[13px] font-semibold text-ink/60 dark:text-white/60">{book.author || 'بدون مؤلف'}</p>
                  {book.description && (
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-6 text-ink/55 dark:text-white/55">{book.description}</p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-4">
                    {book.courseTitle ? <Badge color={book.coverColor}>{book.courseTitle}</Badge> : <span />}
                    <span className="text-[13px] font-extrabold text-primary transition group-hover:underline dark:text-accent">
                      ابدأ القراءة ←
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="إضافة كتاب إلى المكتبة"
        subtitle="أضف بيانات الكتاب وأول فصل — يمكنك إضافة فصول أكثر لاحقاً من صفحة القارئ"
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
            <Button onClick={() => void create()} disabled={saving || !form.titleAr.trim()}>
              {saving ? 'جارٍ الإضافة…' : 'إضافة الكتاب'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="عنوان الكتاب (عربي) *">
              <Input value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
            </Field>
            <Field label="العنوان بالإنجليزية">
              <Input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} className="text-left" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="المؤلف">
              <Input value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </Field>
            <Field label="مرتبط بكورس (اختياري)">
              <Select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
                <option value="">— كتاب عام للمؤسسة —</option>
                {courseList.map((c) => (
                  <option key={c.id} value={c.id}>{c.titleAr}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="وصف مختصر">
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink/80 dark:text-white/80">لون الغلاف</p>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, coverColor: c })}
                  className={`h-9 w-9 rounded-full transition ${form.coverColor === c ? 'ring-2 ring-primary ring-offset-2 dark:ring-accent' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                  dir="ltr"
                />
              ))}
              <input type="color" value={form.coverColor} onChange={(e) => setForm({ ...form, coverColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded-lg border border-primary/20 bg-white p-0.5" aria-label="لون مخصص" />
            </div>
          </div>
          <div className="rounded-2xl bg-primary/[0.04] p-4 dark:bg-white/[0.04]">
            <p className="mb-3 text-[13px] font-bold text-primary dark:text-accent">أول فصل في الكتاب</p>
            <div className="space-y-3">
              <Field label="عنوان الفصل">
                <Input value={form.chapterTitle} onChange={(e) => setForm({ ...form, chapterTitle: e.target.value })} />
              </Field>
              <Field label="محتوى الفصل" hint="كل فقرة في سطر مستقل — اترك سطراً فارغاً بين الفقرات">
                <Textarea
                  rows={7}
                  value={form.chapterContent}
                  onChange={(e) => setForm({ ...form, chapterContent: e.target.value })}
                  placeholder={'الفقرة الأولى من الفصل…\n\nالفقرة الثانية…'}
                />
              </Field>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}

/** Darken/lighten a hex color by amount (-100..100). */
function shade(hex: string, amount: number) {
  const m = hex.replace('#', '');
  if (m.length !== 6) return hex;
  const numVal = parseInt(m, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp((numVal >> 16) + amount);
  const g = clamp(((numVal >> 8) & 0xff) + amount);
  const b = clamp((numVal & 0xff) + amount);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
