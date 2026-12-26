import { Bell, CheckCheck, ClipboardList, FileCheck2, Info, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, fmtDateTime } from '../api';
import {
  Button,
  EmptyState,
  LoadingCenter,
  PageHeader,
  useAsync,
  useToast,
} from '../components/ui';
import type { AppNotification } from '../types';

const TYPE_META: Record<string, { icon: React.ReactNode; color: string }> = {
  assignment: { icon: <ClipboardList size={18} />, color: '#b45309' },
  submission: { icon: <FileCheck2 size={18} />, color: '#1e40af' },
  grade: { icon: <Sparkles size={18} />, color: '#059669' },
  info: { icon: <Info size={18} />, color: '#7a1b3d' },
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, reload, setData } = useAsync<{ items: AppNotification[]; unreadCount: number }>(
    () => api('/notifications'),
  );
  const [busy, setBusy] = useState(false);

  const items = data?.items || [];

  const openItem = async (n: AppNotification) => {
    if (!n.isRead) {
      setData((prev) =>
        prev
          ? {
              ...prev,
              unreadCount: Math.max(0, prev.unreadCount - 1),
              items: prev.items.map((x) => (x.id === n.id ? { ...x, isRead: 1 } : x)),
            }
          : prev,
      );
      api(`/notifications/${n.id}/read`, { method: 'PATCH' }).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const readAll = async () => {
    setBusy(true);
    try {
      await api('/notifications/read-all', { method: 'POST' });
      toast('تم تحديد الكل كمقروء');
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingCenter />;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الإشعارات"
        subtitle={data?.unreadCount ? `${data.unreadCount} إشعار غير مقروء` : 'كل إشعاراتك محدثة'}
        actions={
          (data?.unreadCount || 0) > 0 ? (
            <Button variant="outline" onClick={() => void readAll()} disabled={busy}>
              <CheckCheck size={16} /> تحديد الكل كمقروء
            </Button>
          ) : undefined
        }
      />

      {items.length ? (
        <div className="space-y-2.5">
          {items.map((n) => {
            const meta = TYPE_META[n.type] || TYPE_META.info;
            return (
              <button
                key={n.id}
                onClick={() => void openItem(n)}
                className={`flex w-full items-start gap-3.5 rounded-2xl border p-4 text-right transition ${
                  n.isRead
                    ? 'border-primary/[0.07] bg-white hover:bg-primary/[0.03] dark:border-white/[0.07] dark:bg-white/[0.03]'
                    : 'border-primary/25 bg-primary/[0.05] shadow-sm hover:bg-primary/[0.08] dark:bg-white/[0.06]'
                }`}
              >
                <span
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: meta.color }}
                >
                  {meta.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={`font-bold ${n.isRead ? 'text-ink/70 dark:text-white/70' : 'text-ink dark:text-white'}`}>
                      {n.titleAr}
                    </span>
                    {!n.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />}
                  </span>
                  {n.bodyAr && (
                    <span className="mt-0.5 block text-[13px] leading-6 text-ink/55 dark:text-white/55">{n.bodyAr}</span>
                  )}
                  <span className="mt-1 block text-[11px] text-ink/40 dark:text-white/40">{fmtDateTime(n.createdAt)}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={<Bell size={28} />} title="لا توجد إشعارات بعد" desc="ستظهر هنا إشعارات الواجبات والتسليمات والدرجات فور حدوثها." />
      )}
    </div>
  );
}
