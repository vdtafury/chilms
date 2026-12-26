import {
  ALargeSmall,
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Highlighter,
  ListOrdered,
  Moon,
  Plus,
  StickyNote,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Button,
  Field,
  Input,
  LoadingCenter,
  Modal,
  Textarea,
  useToast,
} from '../components/ui';
import { HIGHLIGHT_COLORS, READER_MODES, type ReaderMode } from '../theme';
import type { Book, Highlight } from '../types';

interface SelectionState {
  chapterId: number;
  paragraphIndex: number;
  startOffset: number;
  endOffset: number;
  text: string;
  x: number;
  y: number;
}

export default function ReaderPage() {
  const { bookId } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [book, setBook] = useState<Book | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [chapterId, setChapterId] = useState<number | null>(null);
  const [mode, setMode] = useState<ReaderMode>(() => (localStorage.getItem('chilms_reader_mode') as ReaderMode) || 'sepia');
  const [fontSize, setFontSize] = useState(() => Number(localStorage.getItem('chilms_reader_font')) || 19);
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [panelTab, setPanelTab] = useState<'chapters' | 'highlights'>('chapters');
  const [noteFor, setNoteFor] = useState<Highlight | SelectionState | null>(null);
  const [noteText, setNoteText] = useState('');
  const [pendingColor, setPendingColor] = useState<string | null>(null);

  const paperRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    if (!bookId) return;
    setLoading(true);
    try {
      const [b, h] = await Promise.all([
        api<Book>(`/books/${bookId}`),
        api<Highlight[]>(`/books/${bookId}/highlights`),
      ]);
      setBook(b);
      setHighlights(h);
      const locked = params.get('chapter');
      const first = locked ? b.chapters?.find((c) => String(c.id) === locked) : b.chapters?.[0];
      setChapterId(first?.id ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذّر تحميل الكتاب');
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    localStorage.setItem('chilms_reader_mode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('chilms_reader_font', String(fontSize));
  }, [fontSize]);

  const chapter = useMemo(
    () => book?.chapters?.find((c) => c.id === chapterId) || book?.chapters?.[0],
    [book, chapterId],
  );

  const chapterIndex = useMemo(
    () => book?.chapters?.findIndex((c) => c.id === chapter?.id) ?? -1,
    [book, chapter],
  );

  // Remember progress for "continue reading" card.
  useEffect(() => {
    if (book && chapter) {
      localStorage.setItem(
        'chilms_last_read',
        JSON.stringify({ bookId: book.id, bookTitle: book.titleAr, chapterId: chapter.id, chapterTitle: chapter.titleAr }),
      );
    }
  }, [book, chapter]);

  const chapterHighlights = useMemo(
    () => highlights.filter((h) => h.chapterId === chapter?.id),
    [highlights, chapter],
  );

  /** Split a paragraph into plain/highlighted segments. */
  const renderParagraph = (text: string, pIdx: number) => {
    const hs = chapterHighlights
      .filter((h) => h.paragraphIndex === pIdx)
      .sort((a, b) => a.startOffset - b.startOffset);
    if (!hs.length) return text;
    const segments: React.ReactNode[] = [];
    let cursor = 0;
    hs.forEach((h) => {
      const start = Math.max(cursor, h.startOffset);
      const end = Math.min(text.length, h.endOffset);
      if (start > cursor) segments.push(text.slice(cursor, start));
      if (end > start) {
        segments.push(
          <mark
            key={h.id}
            role="button"
            tabIndex={0}
            className="cursor-pointer rounded-[3px] px-[1px] transition hover:brightness-95"
            style={{ backgroundColor: h.color, color: '#1f1a1c' }}
            title={h.note || 'تظليل — اضغط على الملاحظة في اللوحة الجانبية'}
            onClick={() => {
              setPanelTab('highlights');
              setNoteFor(h);
              setNoteText(h.note || '');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setPanelTab('highlights');
                setNoteFor(h);
                setNoteText(h.note || '');
              }
            }}
          >
            {text.slice(start, end)}
          </mark>,
        );
      }
      cursor = Math.max(cursor, end);
    });
    if (cursor < text.length) segments.push(text.slice(cursor));
    return segments;
  };

  const captureSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      setSelection(null);
      return;
    }
    const range = sel.getRangeAt(0);
    const anchorP = (sel.anchorNode?.parentElement as HTMLElement | null)?.closest('[data-para]');
    const focusP = (sel.focusNode?.parentElement as HTMLElement | null)?.closest('[data-para]');
    if (!anchorP || !focusP || anchorP !== focusP) {
      setSelection(null);
      return;
    }
    const pIdx = Number(anchorP.getAttribute('data-para'));
    const pEl = anchorP as HTMLElement;
    // Offsets relative to paragraph text (marks split the textContent).
    const preAnchor = range.cloneRange();
    preAnchor.selectNodeContents(pEl);
    preAnchor.setEnd(range.startContainer, range.startOffset);
    const startOffset = preAnchor.toString().length;
    const text = range.toString();
    if (!text.trim()) {
      setSelection(null);
      return;
    }
    const rect = range.getBoundingClientRect();
    setSelection({
      chapterId: chapter!.id,
      paragraphIndex: pIdx,
      startOffset,
      endOffset: startOffset + text.length,
      text,
      x: Math.min(Math.max(rect.left + rect.width / 2, 90), window.innerWidth - 90),
      y: rect.top,
    });
    setPendingColor(null);
  };

  const applyHighlight = async (color: string) => {
    if (!selection || !book) return;
    try {
      const created = await api<Highlight>('/highlights', {
        method: 'POST',
        body: {
          bookId: book.id,
          chapterId: selection.chapterId,
          paragraphIndex: selection.paragraphIndex,
          startOffset: selection.startOffset,
          endOffset: selection.endOffset,
          text: selection.text,
          color,
        },
      });
      setHighlights((prev) => [...prev, created].sort((a, b) => a.chapterId - b.chapterId || a.paragraphIndex - b.paragraphIndex || a.startOffset - b.startOffset));
      toast('تم حفظ التظليل');
      setSelection(null);
      window.getSelection()?.removeAllRanges();
      setPanelTab('highlights');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  const deleteHighlight = async (id: number) => {
    try {
      await api(`/highlights/${id}`, { method: 'DELETE' });
      setHighlights((prev) => prev.filter((h) => h.id !== id));
      toast('تم حذف التظليل');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  const saveNote = async () => {
    if (!noteFor) return;
    if ('id' in noteFor) {
      try {
        const updated = await api<Highlight>(`/highlights/${noteFor.id}`, { method: 'PATCH', body: { note: noteText } });
        setHighlights((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
        toast('تم حفظ الملاحظة');
      } catch (e) {
        toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
      }
    } else {
      // note attached to a fresh selection: create the highlight with note
      setPendingColor('#fde047');
      setNoteText(noteText);
      // create immediately with default first color then user picks? create now:
      if (book) {
        try {
          const created = await api<Highlight>('/highlights', {
            method: 'POST',
            body: {
              bookId: book.id, chapterId: noteFor.chapterId, paragraphIndex: noteFor.paragraphIndex,
              startOffset: noteFor.startOffset, endOffset: noteFor.endOffset, text: noteFor.text,
              color: '#fde047', note: noteText,
            },
          });
          setHighlights((prev) => [...prev, created]);
          toast('تم حفظ التظليل مع الملاحظة');
          setSelection(null);
          window.getSelection()?.removeAllRanges();
        } catch (e) {
          toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
        }
      }
    }
    setNoteFor(null);
    setNoteText('');
  };

  const goChapter = (idx: number) => {
    const ch = book?.chapters?.[idx];
    if (!ch) return;
    setChapterId(ch.id);
    setSelection(null);
    paperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const scrollToHighlight = (h: Highlight) => {
    if (h.chapterId !== chapter?.id) setChapterId(h.chapterId);
    setTimeout(() => {
      document.getElementById(`para-${h.paragraphIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  if (loading) return <LoadingCenter text="جارٍ فتح الكتاب…" />;
  if (error || !book) {
    return (
      <div className="rounded-2xl bg-white p-10 text-center dark:bg-white/[0.04]">
        <p className="font-bold text-red-600">{error || 'الكتاب غير موجود'}</p>
        <Link to="/app/library" className="mt-4 inline-block text-sm font-bold text-primary hover:underline dark:text-accent">
          العودة إلى المكتبة
        </Link>
      </div>
    );
  }

  const modeCfg = READER_MODES[mode];
  const paragraphs = chapter?.paragraphs || [];
  const progress = book.chapters?.length ? Math.round(((chapterIndex + 1) / book.chapters.length) * 100) : 0;
  const canAddChapter = ['INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'].includes(user?.role || '');

  return (
    <div className="animate-fade-up" style={{ color: modeCfg.ink }}>
      {/* Reader toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-primary/10 bg-white px-4 py-3 shadow-card dark:border-white/10 dark:bg-white/[0.04]">
        <Link
          to="/app/library"
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[13px] font-bold text-primary transition hover:bg-primary/5 dark:text-accent"
        >
          <ArrowRight size={16} /> المكتبة
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-extrabold text-ink dark:text-white">{book.titleAr}</h1>
          <p className="truncate text-xs text-ink/50 dark:text-white/50">
            {book.author} · {chapter?.titleAr}
            {(book.chapters?.length || 0) > 0 && <span className="num"> · فصل {num(chapterIndex + 1)} من {num(book.chapters?.length || 0)}</span>}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-primary/[0.05] p-1 dark:bg-white/[0.06]" role="radiogroup" aria-label="وضع القراءة">
          {([
            ['light', <Sun key="s" size={15} />],
            ['sepia', <Coffee key="c" size={15} />],
            ['dark', <Moon key="m" size={15} />],
          ] as Array<[ReaderMode, React.ReactNode]>).map(([m, icon]) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                mode === m ? 'bg-primary text-white shadow-sm' : 'text-ink/60 hover:text-primary dark:text-white/60'
              }`}
              title={READER_MODES[m].labelAr}
            >
              {icon}
              <span className="hidden sm:inline">{READER_MODES[m].labelAr}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1" aria-label="حجم الخط">
          <ALargeSmall size={16} className="text-ink/45" />
          <button onClick={() => setFontSize((s) => Math.max(15, s - 1))} className="num flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-primary ring-1 ring-primary/20 transition hover:bg-primary/5 dark:text-accent" aria-label="تصغير الخط">A−</button>
          <button onClick={() => setFontSize((s) => Math.min(28, s + 1))} className="num flex h-8 w-8 items-center justify-center rounded-lg text-sm font-extrabold text-primary ring-1 ring-primary/20 transition hover:bg-primary/5 dark:text-accent" aria-label="تكبير الخط">A+</button>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-4 flex items-center gap-3 px-1">
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary/10 dark:bg-white/10">
          <span className="block h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${progress}%` }} />
        </span>
        <span className="num text-xs font-bold text-ink/50 dark:text-white/50">{num(progress)}%</span>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[300px_1fr]">
        {/* Side panel */}
        <aside className="order-2 overflow-hidden rounded-2xl border border-primary/10 bg-white shadow-card dark:border-white/10 dark:bg-white/[0.04] lg:order-1 lg:sticky lg:top-24">
          <div className="flex border-b border-primary/10 dark:border-white/10">
            <button
              onClick={() => setPanelTab('chapters')}
              className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-3 text-[13px] font-bold transition ${panelTab === 'chapters' ? 'bg-primary/[0.06] text-primary dark:text-accent' : 'text-ink/55 dark:text-white/55'}`}
            >
              <ListOrdered size={15} /> الفصول
            </button>
            <button
              onClick={() => setPanelTab('highlights')}
              className={`flex flex-1 items-center justify-center gap-1.5 px-3 py-3 text-[13px] font-bold transition ${panelTab === 'highlights' ? 'bg-primary/[0.06] text-primary dark:text-accent' : 'text-ink/55 dark:text-white/55'}`}
            >
              <Highlighter size={15} /> تظليلاتي
              <span className="num rounded-full bg-primary/10 px-1.5 text-[11px] text-primary dark:bg-white/10 dark:text-accent">{num(highlights.length)}</span>
            </button>
          </div>

          <div className="max-h-[480px] overflow-y-auto p-2">
            {panelTab === 'chapters' && (
              <div className="space-y-1">
                {(book.chapters || []).map((ch, i) => {
                  const done = localStorage.getItem(`chilms_read_${book.id}_${ch.id}`) === '1';
                  return (
                    <button
                      key={ch.id}
                      onClick={() => goChapter(i)}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-right text-sm transition ${
                        ch.id === chapter?.id
                          ? 'bg-primary font-bold text-white shadow-sm'
                          : 'font-semibold text-ink/70 hover:bg-primary/5 hover:text-primary dark:text-white/70'
                      }`}
                    >
                      <span className={`num flex h-7 w-7 items-center justify-center rounded-lg text-xs font-extrabold ${ch.id === chapter?.id ? 'bg-white/20' : 'bg-primary/10 text-primary'}`}>
                        {num(i + 1)}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{ch.titleAr}</span>
                      {done && <span className={ch.id === chapter?.id ? 'text-white' : 'text-success'}>✓</span>}
                    </button>
                  );
                })}
                {!book.chapters?.length && <p className="px-3 py-6 text-center text-[13px] text-ink/45">لا توجد فصول بعد.</p>}
              </div>
            )}

            {panelTab === 'highlights' && (
              <div className="space-y-2">
                {highlights.length === 0 && (
                  <p className="px-3 py-6 text-center text-[13px] leading-6 text-ink/45">
                    لا توجد تظليلات بعد.
                    <br />
                    حدّد أي نص في الصفحة ثم اختر لوناً من النافذة المنبثقة.
                  </p>
                )}
                {highlights.map((h) => (
                  <div key={h.id} className="group rounded-xl bg-primary/[0.03] p-2.5 ring-1 ring-primary/[0.07] dark:bg-white/[0.04]">
                    <button onClick={() => scrollToHighlight(h)} className="block w-full text-right">
                      <span className="line-clamp-2 rounded px-1 text-[13px] leading-6 text-ink/80 dark:text-white/85" style={{ backgroundColor: `${h.color}` }}>
                        <mark className="bg-transparent">{h.text}</mark>
                      </span>
                      {h.note && <span className="mt-1 block text-xs leading-5 text-ink/55 dark:text-white/55">{h.note}</span>}
                    </button>
                    <div className="mt-1.5 flex items-center gap-1">
                      <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: h.color }} />
                      <button
                        onClick={() => {
                          setNoteFor(h);
                          setNoteText(h.note || '');
                        }}
                        className="ms-auto flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-primary transition hover:bg-primary/10 dark:text-accent"
                      >
                        <StickyNote size={12} /> ملاحظة
                      </button>
                      <button onClick={() => void deleteHighlight(h.id)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10" aria-label="حذف التظليل">
                        <Trash2 size={12} /> حذف
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Highlight palette legend */}
          <div className="border-t border-primary/10 px-4 py-3 dark:border-white/10">
            <p className="mb-2 text-[11px] font-bold text-ink/45">ألوان التظليل الرسمية</p>
            <div className="flex items-center gap-1.5" dir="ltr">
              {HIGHLIGHT_COLORS.map((c) => (
                <span key={c} className="h-5 w-7 rounded-md ring-1 ring-black/10" style={{ backgroundColor: c }} title={c} />
              ))}
            </div>
          </div>
        </aside>

        {/* Paper */}
        <div className="order-1 lg:order-2">
          <div
            className="reader-paper rounded-xl shadow-card transition-colors duration-300"
            style={{ backgroundColor: modeCfg.backdrop }}
          >
            <article
              ref={paperRef}
              className="mx-auto max-w-[760px] rounded-[4px] px-6 py-10 shadow-lg transition-colors duration-300 sm:px-12 sm:py-14"
              style={{ backgroundColor: modeCfg.paper, color: modeCfg.ink }}
              onMouseUp={captureSelection}
              onTouchEnd={() => setTimeout(captureSelection, 60)}
            >
              <p className="mb-2 text-center text-xs font-bold tracking-wide opacity-50" style={{ color: modeCfg.ink }}>
                {book.titleAr}
              </p>
              <h2 className="mb-8 text-center text-2xl font-extrabold leading-snug sm:text-[28px]">{chapter?.titleAr}</h2>
              <div className="mx-auto mb-9 h-1 w-16 rounded-full bg-accent" />

              {paragraphs.length === 0 ? (
                <p className="py-10 text-center text-sm opacity-60">لا يوجد محتوى نصي لهذا الفصل بعد.</p>
              ) : (
                paragraphs.map((p, i) => (
                  <p
                    key={i}
                    id={`para-${i}`}
                    data-para={i}
                    className="mb-6 leading-[2.1]"
                    style={{ fontSize, textAlign: 'justify' }}
                  >
                    {renderParagraph(p, i)}
                  </p>
                ))
              )}

              <div className="mt-4 flex items-center justify-between border-t pt-6 opacity-70" style={{ borderColor: `${modeCfg.ink}22` }}>
                <span className="text-xs">
                  {book.author} · {chapter?.titleAr}
                </span>
                <span className="num text-xs" dir="ltr">
                  {num(chapterIndex + 1)} / {num(book.chapters?.length || 0)}
                </span>
              </div>
            </article>
          </div>

          {/* Chapter navigation */}
          <div className="mt-4 flex items-center justify-between gap-3">
            <Button
              variant="outline"
              disabled={chapterIndex <= 0}
              onClick={() => goChapter(chapterIndex - 1)}
            >
              <ChevronRight size={16} /> الفصل السابق
            </Button>
            <button
              onClick={() => {
                if (chapter) localStorage.setItem(`chilms_read_${book.id}_${chapter.id}`, '1');
                toast('أحسنت! تم تعليم هذا الفصل كمقروء');
              }}
              className="rounded-xl px-4 py-2.5 text-[13px] font-bold text-success ring-1 ring-emerald-200 transition hover:bg-emerald-50 dark:ring-emerald-500/30 dark:hover:bg-emerald-500/10"
            >
              ✓ تعليم الفصل كمقروء
            </button>
            <Button
              variant="outline"
              disabled={chapterIndex >= (book.chapters?.length || 1) - 1}
              onClick={() => goChapter(chapterIndex + 1)}
            >
              الفصل التالي <ChevronLeft size={16} />
            </Button>
          </div>

          {canAddChapter && <AddChapterForm bookId={book.id} onAdded={() => void load()} />}
        </div>
      </div>

      {/* Selection floating palette */}
      {selection && (
        <div
          className="animate-pop fixed z-[80] flex -translate-x-1/2 items-center gap-1.5 rounded-2xl bg-[#1f1a1c] p-2 shadow-pop"
          style={{ left: selection.x, top: Math.max(12, selection.y - 64) }}
          dir="rtl"
        >
          <span className="px-1 text-[11px] font-bold text-white/60">ظلّل:</span>
          {HIGHLIGHT_COLORS.map((c) => (
            <button
              key={c}
              onClick={() => void applyHighlight(c)}
              className="h-7 w-7 rounded-full ring-2 ring-white/25 transition hover:scale-110"
              style={{ backgroundColor: c }}
              aria-label={`تظليل باللون ${c}`}
              title={c}
              dir="ltr"
            />
          ))}
          <button
            onClick={() => {
              setNoteFor(selection);
              setNoteText('');
            }}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/15"
          >
            <StickyNote size={13} /> ملاحظة
          </button>
          <button
            onClick={() => {
              setSelection(null);
              window.getSelection()?.removeAllRanges();
            }}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/15"
            aria-label="إلغاء التحديد"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Note modal */}
      <Modal
        open={!!noteFor}
        onClose={() => setNoteFor(null)}
        title="ملاحظة على التظليل"
        subtitle={noteFor ? `«${noteFor.text.slice(0, 60)}${noteFor.text.length > 60 ? '…' : ''}»` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setNoteFor(null)}>إلغاء</Button>
            <Button onClick={() => void saveNote()}>حفظ الملاحظة</Button>
          </>
        }
      >
        <Field label="نص الملاحظة">
          <Textarea rows={4} value={noteText} onChange={(e) => setNoteText(e.target.value)} placeholder="ما الذي تريد تذكّره عن هذا الجزء؟" autoFocus />
        </Field>
        {pendingColor && <p className="mt-2 text-xs text-ink/45">سيُحفظ التظليل باللون الأصفر مع هذه الملاحظة.</p>}
      </Modal>
    </div>
  );
}

function AddChapterForm({ bookId, onAdded }: { bookId: number; onAdded: () => void }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api(`/books/${bookId}/chapters`, {
        method: 'POST',
        body: { titleAr: title, content },
      });
      toast('تمت إضافة الفصل');
      setOpen(false);
      setTitle('');
      setContent('');
      onAdded();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 py-3 text-sm font-bold text-primary transition hover:bg-primary/5 dark:text-accent"
      >
        <Plus size={16} /> إضافة فصل جديد لهذا الكتاب
      </button>
      {open && (
        <div className="animate-pop mt-3 space-y-3 rounded-2xl border border-primary/15 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
          <Field label="عنوان الفصل">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="المحتوى" hint="كل فقرة في سطر مستقل">
            <Textarea rows={6} value={content} onChange={(e) => setContent(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Button onClick={() => void save()} disabled={saving || !title.trim() || !content.trim()}>
              {saving ? 'جارٍ الحفظ…' : 'حفظ الفصل'}
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-ink/40">
            <BookOpen size={13} /> سيظهر الفصل الجديد فوراً في قائمة الفصول لكل مستخدمي المؤسسة.
          </p>
        </div>
      )}
    </div>
  );
}
