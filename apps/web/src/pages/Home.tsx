import {
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  CircuitBoard,
  ClipboardList,
  Code,
  Compass,
  DraftingCompass,
  Globe,
  GraduationCap,
  HardHat,
  Landmark,
  Languages,
  Library,
  Mail,
  MapPin,
  Network,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

/**
 * Public home page of Cairo Higher Institute (CHI).
 * All copy is about the institute itself — its programs, vision and
 * student services — based on the institute's official public materials.
 */

const DIVISIONS = [
  {
    id: 'engineering',
    name: 'شعبة الهندسة',
    accent: '#eab830',
    gradient: 'from-[#eab830] to-[#b45309]',
    duration: '5 سنوات',
    degree: 'بكالوريوس الهندسة',
    icon: <HardHat size={24} />,
    programs: [
      { icon: <Building2 size={18} />, name: 'الهندسة المدنية', desc: 'تصميم وإنشاء المنشآت والبنية التحتية' },
      { icon: <DraftingCompass size={18} />, name: 'الهندسة المعمارية', desc: 'تصميم المباني والفراغات العمرانية' },
      {
        icon: <CircuitBoard size={18} />,
        name: 'هندسة الحاسبات والإلكترونيات',
        desc: 'إلكترونيات واتصالات · ميكاترونكس · هندسة حاسوب · هندسة حيوية طبية',
      },
    ],
  },
  {
    id: 'computing',
    name: 'شعبة الحاسبات والمعلومات',
    accent: '#00c451',
    gradient: 'from-[#00c451] to-[#065f46]',
    duration: '4 سنوات',
    degree: 'بكالوريوس الحاسبات والمعلومات',
    icon: <Code size={24} />,
    programs: [
      {
        icon: <Code size={18} />,
        name: 'علوم الحاسب',
        desc: 'تكنولوجيا المعلومات · شبكات الحاسوب · وسائط متعددة · هندسة البرمجيات',
      },
    ],
  },
  {
    id: 'business',
    name: 'شعبة إدارة الأعمال ونظم المعلومات',
    accent: '#d80089',
    gradient: 'from-[#d80089] to-[#86198f]',
    duration: '4 سنوات',
    degree: 'بكالوريوس إدارة الأعمال ونظم المعلومات',
    icon: <Briefcase size={24} />,
    programs: [
      { icon: <Briefcase size={18} />, name: 'إدارة الأعمال', desc: 'إدارة المنظمات والأعمال بالعربية والإنجليزية' },
      { icon: <Network size={18} />, name: 'نظم معلومات الأعمال', desc: 'تقنية المعلومات لدعم القرار والإدارة' },
    ],
  },
];

const WHY = [
  {
    icon: <Users size={20} />,
    title: 'نخبة من هيئة التدريس',
    desc: 'يُدرِّس بالمعهد نخبة متميزة من أعضاء هيئة التدريس بالجامعات المصرية.',
  },
  {
    icon: <Award size={20} />,
    title: 'درجات معادلة رسميًا',
    desc: 'جميع درجات المعهد معادلة من المجلس الأعلى للجامعات، ويقبل خريجوه بمرحلتي الماجستير والدكتوراه.',
  },
  {
    icon: <ShieldCheck size={20} />,
    title: 'نظام جودة ISO 9001',
    desc: 'شهادة نظام جودة معتمدة من UKAS البريطانية؛ وإعداد الخريجين وفق أحدث مستجدات سوق العمل.',
  },
  {
    icon: <Landmark size={20} />,
    title: 'عضوية النقابات المهنية',
    desc: 'خريجو المعهد أعضاء بالنقابات المهنية المختلفة: المهندسين والعلميين والتجاريين.',
  },
];

const PORTAL_SERVICES = [
  { icon: <BookOpen size={22} />, title: 'موادك الدراسية', desc: 'كورساتك وكتبك ومحاضراتك في مكان واحد' },
  { icon: <ClipboardList size={22} />, title: 'الواجبات والتسليمات', desc: 'استلم واجباتك وسلّمها وتابع ملاحظات مدرسينك' },
  { icon: <Award size={22} />, title: 'درجاتك', desc: 'نتائج واجباتك ومتوسطاتك أولًا بأول' },
  { icon: <Library size={22} />, title: 'مكتبة المعهد', desc: 'كتب الفصول الدراسية وقارئ تفاعلي للتظليل والملاحظات' },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/app/dashboard" replace />;

  return (
    <div className="min-h-screen bg-surface text-ink dark:bg-surface-dark dark:text-white">
      {/* ---------- Top navigation ---------- */}
      <header className="sticky top-0 z-40 border-b border-primary/10 bg-white/90 backdrop-blur-md dark:border-white/10 dark:bg-[#171114]/90">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center gap-4 px-4 sm:px-6">
          <a href="#" className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-dark text-lg font-extrabold text-accent shadow-md" dir="ltr">
              C
            </span>
            <span className="leading-tight">
              <span className="block max-w-[240px] truncate text-[15px] font-extrabold sm:max-w-none">
                معهد القاهرة العالي
              </span>
              <span className="block text-[10px] tracking-wide text-ink/50 dark:text-white/50" dir="ltr">
                CAIRO HIGHER INSTITUTE · CHI
              </span>
            </span>
          </a>

          <nav className="ms-auto hidden items-center gap-6 text-sm font-semibold text-ink/65 lg:flex dark:text-white/65">
            <a href="#programs" className="transition hover:text-primary dark:hover:text-accent">التخصصات</a>
            <a href="#about" className="transition hover:text-primary dark:hover:text-accent">عن المعهد</a>
            <a href="#portal" className="transition hover:text-primary dark:hover:text-accent">خدمات الطلاب</a>
            <a href="#contact" className="transition hover:text-primary dark:hover:text-accent">تواصل معنا</a>
          </nav>

          <Link
            to="/login"
            className="ms-auto inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-primary-dark active:scale-[0.98] lg:ms-6"
          >
            <GraduationCap size={17} />
            دخول بوابة الطلاب
          </Link>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-[#93335a] text-white">
        <div className="pointer-events-none absolute -left-24 -top-28 h-96 w-96 rounded-full bg-accent/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-40 right-1/4 h-[26rem] w-[26rem] rounded-full bg-white/10 blur-3xl" aria-hidden />
        <span className="pointer-events-none absolute -bottom-10 left-6 select-none text-[180px] font-extrabold leading-none text-white/[0.05]" dir="ltr" aria-hidden>
          CHI
        </span>

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-accent ring-1 ring-white/20">
              <CalendarDays size={14} />
              منذ عام 1995 · التجمع الأول — القاهرة الجديدة
            </span>
            <h1 className="mt-5 text-[32px] font-extrabold leading-[1.35] sm:text-[42px]">
              معهد القاهرة العالي
              <br />
              للهندسة وعلوم الحاسب والإدارة
            </h1>
            <p className="mt-3 text-xl font-bold text-accent sm:text-2xl">بداية الطريق لسوق العمل الفعلي</p>
            <p className="mt-4 max-w-2xl text-[15px] leading-8 text-white/75">
              يمنح المعهد درجة البكالوريوس في الهندسة وعلوم الحاسب وإدارة الأعمال بنظام الساعات
              المعتمدة، بدرجات معادلة من المجلس الأعلى للجامعات، وبأيدي نخبة من أعضاء هيئة
              التدريس بالجامعات المصرية — في بيئة أكاديمية متطورة تضع الطالب على أول طريق سوق العمل.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-black/20 transition hover:brightness-95 active:scale-[0.98]"
              >
                <GraduationCap size={18} />
                دخول بوابة الطلاب
                <ArrowLeft size={16} />
              </Link>
              <a
                href="#programs"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-6 py-3.5 text-sm font-bold text-white ring-1 ring-white/30 backdrop-blur-sm transition hover:bg-white/20"
              >
                استكشف التخصصات
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-2 text-xs font-semibold text-white/70">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 ring-1 ring-white/15">
                <ShieldCheck size={13} className="text-accent" /> شهادة ISO 9001 من UKAS البريطانية
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] px-3 py-1.5 ring-1 ring-white/15">
                <Award size={13} className="text-accent" /> درجات معادلة من المجلس الأعلى للجامعات
              </span>
            </div>
          </div>

          {/* Division showcase cards */}
          <div className="animate-fade-up space-y-3" style={{ animationDelay: '0.12s' }}>
            {DIVISIONS.map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-4 rounded-2xl bg-white/[0.08] p-4 ring-1 ring-white/15 backdrop-blur-md transition hover:bg-white/[0.13]"
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${d.gradient}`}>
                  {d.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold leading-snug">{d.name}</p>
                  <p className="truncate text-[13px] text-white/65">
                    {d.programs.map((p) => p.name).join(' · ')}
                  </p>
                </div>
                <span className="num shrink-0 rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-bold" dir="ltr">
                  {d.duration}
                </span>
              </div>
            ))}
            <p className="flex items-center gap-2 px-1 pt-1 text-[13px] font-semibold text-white/70">
              <Sparkles size={15} className="text-accent" />
              ثلاث شعب دراسية · ستة برامج بكالوريوس · نظام الساعات المعتمدة
            </p>
          </div>
        </div>
      </section>

      {/* ---------- Stats strip ---------- */}
      <section className="border-b border-primary/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4">
          {[
            { value: '1995', label: 'عام التأسيس' },
            { value: '3', label: 'شعب دراسية رئيسية' },
            { value: '6', label: 'برامج بكالوريوس' },
            { value: 'ISO 9001', label: 'نظام جودة معتمد — UKAS' },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="num text-[26px] font-extrabold text-primary dark:text-accent" dir="ltr">{s.value}</p>
              <p className="mt-1 text-[13px] font-semibold text-ink/55 dark:text-white/55">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Programs ---------- */}
      <section id="programs" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="mb-10 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-1.5 text-xs font-extrabold text-primary dark:bg-white/10 dark:text-accent">
              <GraduationCap size={14} /> برامج البكالوريوس
            </span>
            <h2 className="mt-4 text-3xl font-extrabold text-ink dark:text-white">شعب وتخصصات المعهد</h2>
            <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-8 text-ink/60 dark:text-white/60">
              ثلاث شعب دراسية بنظام الساعات المعتمدة، تمنح كلٌّ منها درجة البكالوريوس في تخصصها —
              لتبني مسارك من اليوم الأول نحو سوق العمل.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {DIVISIONS.map((d) => (
              <article
                key={d.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-primary/10 bg-white shadow-card transition duration-300 hover:-translate-y-1 hover:shadow-pop dark:border-white/10 dark:bg-white/[0.04]"
              >
                <div className={`bg-gradient-to-l p-5 text-white ${d.gradient}`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
                      {d.icon}
                    </span>
                    <span className="num rounded-full bg-black/25 px-3 py-1 text-xs font-bold">{d.duration}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-extrabold leading-snug">{d.name}</h3>
                  <p className="mt-0.5 text-[13px] font-semibold text-white/80">{d.degree}</p>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-5">
                  {d.programs.map((p) => (
                    <div key={p.name} className="flex items-start gap-3 rounded-2xl bg-primary/[0.04] p-3.5 dark:bg-white/[0.04]">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white" style={{ backgroundColor: d.accent }}>
                        {p.icon}
                      </span>
                      <span>
                        <span className="block text-sm font-extrabold text-ink dark:text-white">{p.name}</span>
                        <span className="mt-0.5 block text-[13px] leading-6 text-ink/55 dark:text-white/55">{p.desc}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- About ---------- */}
      <section id="about" className="scroll-mt-24 bg-white dark:bg-white/[0.03]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-700 dark:text-accent">
                <Landmark size={14} /> عن المعهد
              </span>
              <h2 className="mt-4 text-3xl font-extrabold leading-snug text-ink dark:text-white">
                منارة للتميّز في الهندسة
                <br />
                والحاسبات والإدارة منذ 1995
              </h2>
              <p className="mt-4 text-[15px] leading-8 text-ink/65 dark:text-white/65">
                أُنشئ معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة بالتجمع الأول بالقاهرة
                الجديدة، وبدأ بشعبتي إدارة الأعمال وعلوم الحاسب عام 1995، ثم أُضيفت شعبة الهندسة
                عام 1997 — ليصبح صرحًا أكاديميًا يجمع بين الهندسة والحوسبة والإدارة تحت سقف واحد،
                بهدف إعداد خريجين قادرين على المنافسة محليًا وعالميًا، ومتقنين لتخصصاتهم وفق أحدث
                تطورات العصر واحتياجات سوق العمل.
              </p>
              <div className="mt-6 space-y-3">
                {[
                  ['1995', 'قرار إنشاء شعبة إدارة الأعمال وعلوم الحاسب (قرار رقم 1206)'],
                  ['1997', 'قرار إنشاء شعبة الهندسة (قرار رقم 1102)'],
                  ['اليوم', 'ستة برامج بكالوريوس معادلة من المجلس الأعلى للجامعات'],
                ].map(([year, text]) => (
                  <div key={year} className="flex items-center gap-3">
                    <span className="num flex h-9 min-w-16 items-center justify-center rounded-xl bg-primary px-3 text-sm font-extrabold text-white" dir="ltr">
                      {year}
                    </span>
                    <span className="text-sm font-semibold text-ink/70 dark:text-white/70">{text}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-primary/10 bg-surface p-5 dark:border-white/10 dark:bg-white/[0.04] sm:col-span-2">
                <h3 className="mb-2 flex items-center gap-2 font-extrabold text-primary dark:text-accent">
                  <Compass size={18} /> رؤية المعهد
                </h3>
                <p className="text-sm leading-7 text-ink/65 dark:text-white/65">
                  الريادة والتميز في إعداد كفاءات وقيادات متميزة في مجالات الهندسة والحوسبة
                  والإدارة، تسهم بفاعلية في بناء مجتمع معرفي قائم على البحث العلمي، وتطوير حلول
                  مبتكرة تعزز النهضة الصناعية والتنمية المستدامة في مجتمع المعرفة.
                </p>
              </div>
              <div className="rounded-3xl border border-primary/10 bg-surface p-5 dark:border-white/10 dark:bg-white/[0.04] sm:col-span-2">
                <h3 className="mb-2 flex items-center gap-2 font-extrabold text-primary dark:text-accent">
                  <Sparkles size={18} /> رسالة المعهد
                </h3>
                <p className="text-sm leading-7 text-ink/65 dark:text-white/65">
                  إعداد كفاءات مبدعة في مجالات الهندسة والحاسبات والإدارة من خلال بيئة أكاديمية
                  متطورة تعلي من قيم التفكير النقدي والابتكار، مع بناء شراكات استراتيجية وبحث
                  علمي متطور يلبي تطلعات المجتمع المعرفي لتعزيز قدرات طلابنا التنافسية.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map((w) => (
              <div key={w.title} className="rounded-3xl border border-primary/10 bg-surface p-5 transition hover:border-accent/50 dark:border-white/10 dark:bg-white/[0.04]">
                <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-white">
                  {w.icon}
                </span>
                <h3 className="font-extrabold text-ink dark:text-white">{w.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-ink/55 dark:text-white/55">{w.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Student portal ---------- */}
      <section id="portal" className="scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-primary-dark to-primary p-6 text-white sm:p-10">
            <div className="pointer-events-none absolute -left-20 -top-24 h-72 w-72 rounded-full bg-accent/25 blur-3xl" aria-hidden />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_1.4fr]">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-extrabold text-accent ring-1 ring-white/20">
                  <GraduationCap size={14} /> بوابة طلاب المعهد
                </span>
                <h2 className="mt-4 text-2xl font-extrabold leading-snug sm:text-3xl">
                  كل ما تحتاجه في دراستك…
                  <br />
                  في مكان واحد
                </h2>
                <p className="mt-3 text-sm leading-7 text-white/70">
                  منصة المعهد الرقمية لطلابنا وأعضاء هيئة التدريس: موادك الدراسية وواجباتك
                  ودرجاتك ومكتبة المعهد — متاحة لك في أي وقت ومن أي مكان.
                </p>
                <Link
                  to="/login"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-black/20 transition hover:brightness-95 active:scale-[0.98]"
                >
                  <GraduationCap size={18} />
                  دخول بوابة الطلاب
                  <ArrowLeft size={16} />
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {PORTAL_SERVICES.map((s) => (
                  <div key={s.title} className="rounded-2xl bg-white/[0.08] p-4 ring-1 ring-white/15 backdrop-blur-sm transition hover:bg-white/[0.13]">
                    <span className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white">
                      {s.icon}
                    </span>
                    <h3 className="text-sm font-extrabold">{s.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-white/60">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Contact / footer ---------- */}
      <footer id="contact" className="scroll-mt-24 border-t border-primary/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-dark text-lg font-extrabold text-accent" dir="ltr">
                  C
                </span>
                <div>
                  <p className="font-extrabold text-ink dark:text-white">معهد القاهرة العالي</p>
                  <p className="text-[11px] text-ink/50 dark:text-white/50">للهندسة وعلوم الحاسب والإدارة</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-ink/55 dark:text-white/55">
                بداية الطريق لسوق العمل الفعلي — هندسة · حاسبات ومعلومات · إدارة أعمال ونظم معلومات.
              </p>
            </div>
            <div>
              <h3 className="mb-3 font-extrabold text-ink dark:text-white">تواصل مع المعهد</h3>
              <ul className="space-y-2.5 text-sm text-ink/60 dark:text-white/60">
                <li className="flex items-start gap-2">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-primary dark:text-accent" />
                  قطعة (2) – المنطقة الثانية – مركز خدمات البنفسج (2) – التجمع الأول – القاهرة الجديدة
                </li>
                <li className="flex items-center gap-2">
                  <Mail size={16} className="shrink-0 text-primary dark:text-accent" />
                  <a href="mailto:info@chi.edu.eg" className="hover:text-primary hover:underline dark:hover:text-accent" dir="ltr">
                    info@chi.edu.eg
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Globe size={16} className="shrink-0 text-primary dark:text-accent" />
                  <a href="https://chi.edu.eg" target="_blank" rel="noreferrer" className="hover:text-primary hover:underline dark:hover:text-accent" dir="ltr">
                    chi.edu.eg
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-3 font-extrabold text-ink dark:text-white">روابط سريعة</h3>
              <ul className="space-y-2.5 text-sm font-semibold text-ink/60 dark:text-white/60">
                <li>
                  <Link to="/login" className="inline-flex items-center gap-1.5 hover:text-primary dark:hover:text-accent">
                    <GraduationCap size={15} /> دخول بوابة الطلاب
                  </Link>
                </li>
                <li>
                  <a href="https://apps.chi.edu.eg/chiapplicant/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary dark:hover:text-accent">
                    <Languages size={15} /> طلب الالتحاق بالمعهد للطلاب الجدد
                  </a>
                </li>
                <li>
                  <a href="#programs" className="inline-flex items-center gap-1.5 hover:text-primary dark:hover:text-accent">
                    <BookOpen size={15} /> تخصصات وبرامج المعهد
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 pt-5 text-xs text-ink/45 dark:border-white/10 dark:text-white/45">
            <p>© 2026 معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة — جميع الحقوق محفوظة</p>
            <p className="flex items-center gap-1.5">
              <Sparkles size={13} className="text-accent" />
              بوابة طلاب المعهد الرقمية
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
