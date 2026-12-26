import { ChevronDown, ChevronLeft, Network, Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  kindsForType,
  LoadingCenter,
  Modal,
  PageHeader,
  Select,
  UNIT_KIND_LABELS,
  useAsync,
  useToast,
} from '../components/ui';
import { ACCENT_PALETTE } from '../theme';
import type { AcademicUnit } from '../types';

interface TreeNode extends AcademicUnit {
  children: TreeNode[];
  depth: number;
}

function buildTree(units: AcademicUnit[]): TreeNode[] {
  const byId = new Map<number, TreeNode>();
  units.forEach((u) => byId.set(u.id, { ...u, children: [], depth: 0 }));
  const roots: TreeNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const walk = (nodes: TreeNode[], depth: number) => {
    nodes.forEach((n) => {
      n.depth = depth;
      walk(n.children, depth + 1);
    });
  };
  walk(roots, 0);
  return roots;
}

const emptyForm = { parentId: '' as string, kind: 'department', nameAr: '', nameEn: '', code: '', accentColor: '#7a1b3d' };

export default function StructurePage() {
  const { user, institution } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useAsync<AcademicUnit[]>(() => api('/units'));
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicUnit | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<AcademicUnit | null>(null);
  const [deleting, setDeleting] = useState(false);

  const units = data || [];
  const tree = useMemo(() => buildTree(units), [units]);
  const canWrite = user?.role === 'PLATFORM_SUPER_ADMIN' || user?.role === 'INSTITUTION_ADMIN' || user?.role === 'ACADEMIC_MANAGER';
  const kinds = kindsForType(institution?.type || 'university');

  const openCreate = (parent?: AcademicUnit) => {
    setEditing(null);
    setForm({ ...emptyForm, parentId: parent ? String(parent.id) : '', kind: kinds[0] || 'department', accentColor: parent?.accentColor || '#7a1b3d' });
    setModalOpen(true);
  };

  const openEdit = (u: AcademicUnit) => {
    setEditing(u);
    setForm({
      parentId: u.parentId ? String(u.parentId) : '',
      kind: u.kind, nameAr: u.nameAr, nameEn: u.nameEn, code: u.code,
      accentColor: u.accentColor || '#7a1b3d',
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const payload = {
      parentId: form.parentId ? Number(form.parentId) : null,
      kind: form.kind, nameAr: form.nameAr, nameEn: form.nameEn,
      code: form.code, accentColor: form.accentColor,
    };
    try {
      if (editing) await api(`/units/${editing.id}`, { method: 'PATCH', body: payload });
      else await api('/units', { method: 'POST', body: payload });
      toast(editing ? 'تم حفظ التعديلات' : 'تمت الإضافة إلى الهيكل الأكاديمي');
      setModalOpen(false);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api(`/units/${toDelete.id}`, { method: 'DELETE' });
      toast('تم الحذف');
      setToDelete(null);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const toggle = (id: number) =>
    setCollapsed((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (loading) return <LoadingCenter />;
  const totalCourses = units.reduce((a, u) => a + (u.coursesCount || 0), 0);

  const renderNode = (node: TreeNode) => {
    const isCollapsed = collapsed.has(node.id);
    const hasChildren = node.children.length > 0;
    return (
      <div key={node.id}>
        <div
          className="group flex items-center gap-2.5 rounded-xl px-3 py-2.5 transition hover:bg-primary/[0.05] dark:hover:bg-white/[0.05]"
          style={{ marginInlineStart: node.depth * 22 }}
        >
          <button
            onClick={() => toggle(node.id)}
            className={`flex h-6 w-6 items-center justify-center rounded-md text-ink/45 transition hover:bg-primary/10 dark:text-white/45 ${hasChildren ? '' : 'invisible'}`}
            aria-label={isCollapsed ? 'توسيع' : 'طي'}
          >
            {isCollapsed ? <ChevronLeft size={16} /> : <ChevronDown size={16} />}
          </button>
          <span className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white dark:ring-white/20" style={{ backgroundColor: node.accentColor || '#c9c2c6' }} />
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-ink dark:text-white">{node.nameAr}</span>
              <Badge color={node.accentColor || '#7a1b3d'}>{UNIT_KIND_LABELS[node.kind] || node.kind}</Badge>
              {node.code && <span className="num text-[11px] text-ink/40" dir="ltr">{node.code}</span>}
              {node.nameEn && <span className="text-[11px] text-ink/40" dir="ltr">{node.nameEn}</span>}
            </span>
          </span>
          {(node.coursesCount || 0) > 0 && (
            <span className="num text-xs font-semibold text-ink/50 dark:text-white/50">{num(node.coursesCount || 0)} كورس</span>
          )}
          {canWrite && (
            <span className="flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
              <button onClick={() => openCreate(node)} className="flex h-8 w-8 items-center justify-center rounded-lg text-primary hover:bg-primary/10 dark:text-accent" title="إضافة عنصر فرعي" aria-label="إضافة فرع">
                <Plus size={16} />
              </button>
              <button onClick={() => openEdit(node)} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink/55 hover:bg-primary/10 hover:text-primary dark:text-white/55" title="تعديل" aria-label="تعديل">
                <Pencil size={15} />
              </button>
              <button onClick={() => setToDelete(node)} className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10" title="حذف" aria-label="حذف">
                <Trash2 size={15} />
              </button>
            </span>
          )}
        </div>
        {hasChildren && !isCollapsed && <div>{node.children.map(renderNode)}</div>}
      </div>
    );
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الهيكل الأكاديمي"
        subtitle={`الهيكل الداخلي لمؤسستك (${UNIT_KIND_LABELS[kinds[0]] ? '' : ''}${institution?.nameAr || ''}) — منفصل تماماً عن تعريف المؤسسة نفسها ويمكن تعديله بحرية`}
        actions={
          canWrite && (
            <Button onClick={() => openCreate()}>
              <Plus size={17} /> إضافة عنصر
            </Button>
          )
        }
      />

      <div className="mb-5 flex flex-wrap gap-2">
        <Badge color="#7a1b3d">{num(units.length)} عنصر أكاديمي</Badge>
        <Badge color="#065f46">{num(totalCourses)} كورس مرتبط</Badge>
        <Badge color="#b45309">أنواع العناصر لهذه المؤسسة: {kinds.map((k) => UNIT_KIND_LABELS[k] || k).join(' · ')}</Badge>
      </div>

      {units.length === 0 ? (
        <EmptyState
          icon={<Network size={28} />}
          title="لا يوجد هيكل أكاديمي بعد"
          desc="ابنِ هيكل مؤسستك: للجامعة كليات وأقسام وفصول دراسية، وللمدرسة مراحل وصفوف، وللمركز مسارات ودفعات."
          action={canWrite ? <Button onClick={() => openCreate()}><Plus size={16} /> إضافة أول عنصر</Button> : undefined}
        />
      ) : (
        <Card className="p-3 sm:p-4">
          <div className="space-y-0.5">{tree.map(renderNode)}</div>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تعديل العنصر الأكاديمي' : 'إضافة عنصر أكاديمي جديد'}
        subtitle="يظهر العنصر مباشرة في شجرة الهيكل ويمكن ربط الكورسات به"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
            <Button onClick={() => void save()} disabled={saving || !form.nameAr.trim()}>
              {saving ? 'جارٍ الحفظ…' : 'حفظ'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="العنصر الأب (اختياري)">
              <Select value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
                <option value="">— مستوى رئيسي —</option>
                {units.filter((u) => u.id !== editing?.id).map((u) => (
                  <option key={u.id} value={u.id}>
                    {UNIT_KIND_LABELS[u.kind] || u.kind}: {u.nameAr}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="نوع العنصر">
              <Select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                {(editing ? Array.from(new Set([...kinds, editing.kind])) : kinds).map((k) => (
                  <option key={k} value={k}>{UNIT_KIND_LABELS[k] || k}</option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الاسم (عربي) *">
              <Input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="مثال: كلية الحاسبات" />
            </Field>
            <Field label="الاسم بالإنجليزية">
              <Input dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            </Field>
          </div>
          <Field label="الكود (اختياري)">
            <Input dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CS, ENG, F2026…" />
          </Field>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink/80 dark:text-white/80">لون التمييز</p>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, accentColor: c })}
                  className={`h-9 w-9 rounded-full transition ${form.accentColor === c ? 'ring-2 ring-primary ring-offset-2 dark:ring-accent' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                  dir="ltr"
                />
              ))}
              <input
                type="color"
                value={form.accentColor || '#7a1b3d'}
                onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                className="h-9 w-12 cursor-pointer rounded-lg border border-primary/20 bg-white p-0.5"
                aria-label="لون مخصص"
              />
              <span className="num text-xs text-ink/45" dir="ltr">{form.accentColor}</span>
            </div>
            <p className="mt-2 text-xs text-ink/45 dark:text-white/45">
              ألوان CHI الرسمية: هندسة <span dir="ltr">#eab830</span> · حاسب <span dir="ltr">#00c451</span> · إدارة ونظم <span dir="ltr">#d80089</span>
            </p>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void doDelete()}
        loading={deleting}
        title="حذف العنصر الأكاديمي؟"
        message={`سيتم حذف «${toDelete?.nameAr}» نهائياً من الهيكل الأكاديمي. العناصر التي لها فروع لن تُحذف حتى تحذف فروعها أولاً.`}
      />
    </div>
  );
}
