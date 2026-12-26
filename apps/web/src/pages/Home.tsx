import {
  ArrowLeft,
  Award,
  BookOpen,
  Briefcase,
  Building2,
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
 * Editorial, document-like layout: flat surfaces, hairline rules,
 * division colors used only to identify each division (see docs/DESIGN.md).
 */

const DIVISIONS = [
  {
    id: 'engineering',
    name: 'شعبة الهندسة',
    accent: '#eab830',
    duration: '5 سنوات',
    degree: 'بكالوريوس الهندسة',
    icon: <HardHat size={20} />,
    programs: [
      { icon: <Building2 size={17} />, name: 'الهندسة المدنية', desc: 'تصميم وإنشاء المنشآت والبنية التحتية' },
      { icon: <DraftingCompass size={17} />, name: 'الهندسة المعمارية', desc: 'تصميم المباني والفراغات العمرانية' },
      {
        icon: <CircuitBoard size={17} />,
        name: 'هندسة الحاسبات والإلكترونيات',
        desc: 'إلكترونيات واتصالات · ميكاترونكس · هندسة حاسوب · هندسة حيوية طبية',
      },
    ],
  },
  {
    id: 'computing',
    name: 'شعبة الحاسبات والمعلومات',
    accent: '#00c451',
    duration: '4 سنوات',
    degree: 'بكالوريوس الحاسبات والمعلومات',
    icon: <Code size={20} />,
    programs: [
      {
        icon: <Code size={17} />,
        name: 'علوم الحاسب',
        desc: 'تكنولوجيا المعلومات · شبكات الحاسوب · وسائط متعددة · هندسة البرمجيات',
      },
    ],
  },
  {
    id: 'business',
    name: 'شعبة إدارة الأعمال ونظم المعلومات',
    accent: '#d80089',
    duration: '4 سنوات',
    degree: 'بكالوريوس إدارة الأعمال ونظم المعلومات',
    icon: <Briefcase size={20} />,
    programs: [
      { icon: <Briefcase size={17} />, name: 'إدارة الأعمال', desc: 'إدارة المنظمات والأعمال بالعربية والإنجليزية' },
      { icon: <Network size={17} />, name: 'نظم معلومات الأعمال', desc: 'تقنية المعلومات لدعم القرار والإدارة' },
    ],
  },
];

const WHY = [
  {
    icon: <Users size={18} />,
    title: 'نخبة من هيئة التدريس',
    desc: 'يُدرِّس بالمعهد نخبة متميزة من أعضاء هيئة التدريس بالجامعات المصرية.',
  },
  {
    icon: <Award size={18} />,
    title: 'درجات معادلة رسميًا',
    desc: 'جميع درجات المعهد معادلة من المجلس الأعلى للجامعات، ويقبل خريجوه بمرحلتي الماجستير والدكتوراه.',
  },
  {
    icon: <ShieldCheck size={18} />,
    title: 'نظام جودة ISO 9001',
    desc: 'شهادة نظام جودة معتمدة من UKAS البريطانية؛ وإعداد الخريجين وفق أحدث مستجدات سوق العمل.',
  },
  {
    icon: <Landmark size={18} />,
    title: 'عضوية النقابات المهنية',
    desc: 'خريجو المعهد أعضاء بالنقابات المهنية المختلفة: المهندسين والعلميين والتجاريين.',
  },
];

const PORTAL_SERVICES = [
  { icon: <BookOpen size={20} />, title: 'موادك الدراسية', desc: 'كورساتك وكتبك ومحاضراتك في مكان واحد' },
  { icon: <ClipboardList size={20} />, title: 'الواجبات والتسليمات', desc: 'استلم واجباتك وسلّمها وتابع ملاحظات مدرسينك' },
  { icon: <Award size={20} />, title: 'درجاتك', desc: 'نتائج واجباتك ومتوسطاتك أولًا بأول' },
  { icon: <Library size={20} />, title: 'مكتبة المعهد', desc: 'كتب الفصول الدراسية وقارئ تفاعلي للتظليل والملاحظات' },
];

const STATS = [
  { value: '1995', label: 'عام التأسيس' },
  { value: '3', label: 'شعب دراسية رئيسية' },
  { value: '6', label: 'برامج بكالوريوس' },
  { value: 'ISO 9001', label: 'نظام جودة معتمد — UKAS' },
];

export default function HomePage() {
  const { user, loading } = useAuth();
  if (!loading && user) return <Navigate to="/app/dashboard" replace />;

  return (
    <div className="min-h-screen bg-surface text-ink dark:bg-surface-dark dark:text-white">
      {/* ---------- Top navigation ---------- */}
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-white dark:border-white/10 dark:bg-[#171114]">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <a href="#" className="flex items-center gap-3" aria-label="معهد القاهرة العالي — الصفحة الرئيسية">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-lg font-extrabold text-accent" dir="ltr" aria-hidden>
              C
            </span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold">معهد القاهرة العالي</span>
              <span className="block text-[10px] tracking-wide text-ink/55 dark:text-white/55" dir="ltr">
                CAIRO HIGHER INSTITUTE · CHI
              </span>
            </span>
          </a>

          <nav aria-label="أقسام الصفحة" className="ms-auto hidden items-center gap-6 text-sm font-semibold text-ink/70 lg:flex dark:text-white/70">
            <a href="#programs" className="transition-colors hover:text-primary dark:hover:text-accent">التخصصات</a>
            <a href="#about" className="transition-colors hover:text-primary dark:hover:text-accent">عن المعهد</a>
            <a href="#portal" className="transition-colors hover:text-primary dark:hover:text-accent">خدمات الطلاب</a>
            <a href="#contact" className="transition-colors hover:text-primary dark:hover:text-accent">تواصل معنا</a>
          </nav>

          <Link
            to="/login"
            className="ms-auto inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary-dark lg:ms-6"
          >
            <GraduationCap size={17} />
            دخول بوابة الطلاب
          </Link>
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="bg-primary-dark text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-semibold text-white/70">
              <span>التجمع الأول — القاهرة الجديدة</span>
              <span className="text-accent" aria-hidden>·</span>
              <span>منذ عام 1995</span>
            </p>
            <h1 className="mt-4 text-[30px] font-bold leading-[1.45] sm:text-[38px] sm:leading-[1.4]">
              معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة
            </h1>
            <p className="mt-3 text-lg font-semibold text-accent">بداية الطريق لسوق العمل الفعلي</p>
            <p className="mt-4 max-w-2xl text-[15px] leading-8 text-white/80">
              يمنح المعهد درجة البكالوريوس في الهندسة وعلوم الحاسب وإدارة الأعمال بنظام الساعات
              المعتمدة، بدرجات معادلة من المجلس الأعلى للجامعات، وبأيدي نخبة من أعضاء هيئة
              التدريس بالجامعات المصرية.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/login"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-bold text-ink transition hover:brightness-95"
              >
                <GraduationCap size={18} />
                دخول بوابة الطلاب
                <ArrowLeft size={16} aria-hidden />
              </Link>
              <a
                href="#programs"
                className="inline-flex min-h-[44px] items-center rounded-lg border border-white/35 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                استكشف التخصصات
              </a>
            </div>
          </div>

          {/* Divisions index */}
          <div className="self-start rounded-xl border border-white/15">
            <p className="border-b border-white/15 px-5 py-3 text-[13px] font-bold text-white/70">
              الشعب الدراسية الثلاث
            </p>
            <ul className="divide-y divide-white/10">
              {DIVISIONS.map((d, i) => (
                <li key={d.id}>
                  <a href="#programs" className="flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-white/[0.06]">
                    <span className="num text-sm font-bold text-white/40" dir="ltr">{String(i + 1).padStart(2, '0')}</span>
                    <span className="h-8 w-1 shrink-0 rounded-full" style={{ backgroundColor: d.accent }} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-bold">{d.name}</span>
                      <span className="block truncate text-[13px] text-white/60">
                        {d.programs.map((p) => p.name).join(' · ')}
                      </span>
                    </span>
                    <span className="num shrink-0 text-xs font-semibold text-white/60">{d.duration}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="flex items-center gap-2 border-t border-white/15 px-5 py-3 text-xs font-semibold text-white/60">
              <ShieldCheck size={14} className="text-accent" aria-hidden />
              درجات معادلة من المجلس الأعلى للجامعات · نظام جودة ISO 9001
            </p>
          </div>
        </div>

        {/* Stats strip */}
        <div className="border-t border-white/15">
          <dl className="mx-auto grid max-w-6xl grid-cols-2 divide-x divide-white/10 px-4 sm:px-6 lg:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="px-4 py-5 text-center">
                <dd className="num text-[22px] font-bold leading-7" dir="ltr">{s.value}</dd>
                <dt className="mt-0.5 text-[13px] font-medium text-white/65">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Programs ---------- */}
      <section id="programs" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-[26px] font-bold leading-10 text-ink dark:text-white">شعب وتخصصات المعهد</h2>
            <p className="mt-2 text-[15px] leading-8 text-ink/65 dark:text-white/65">
              ثلاث شعب دراسية بنظام الساعات المعتمدة، تمنح كلٌّ منها درجة البكالوريوس في تخصصها.
              اللون المميز لكل شعبة يرافقها في موادك داخل بوابة المعهد أيضًا.
            </p>
          </div>

          <div className="space-y-12">
            {DIVISIONS.map((d) => (
              <section key={d.id} aria-label={d.name}>
                <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t-4 pt-4" style={{ borderColor: d.accent }}>
                  <h3 className="flex items-center gap-2.5 text-xl font-bold text-ink dark:text-white">
                    <span className="text-ink/50 dark:text-white/50" aria-hidden>{d.icon}</span>
                    {d.name}
                  </h3>
                  <span className="text-sm font-semibold text-ink/60 dark:text-white/60">
                    {d.degree} · <span className="num">{d.duration}</span>
                  </span>
                </div>
                <ul className="divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
                  {d.programs.map((p) => (
                    <li key={p.name} className="flex items-start gap-4 px-5 py-4">
                      <span className="mt-0.5 shrink-0 text-ink/45 dark:text-white/45" aria-hidden>{p.icon}</span>
                      <span>
                        <span className="block text-[15px] font-bold text-ink dark:text-white">{p.name}</span>
                        <span className="mt-0.5 block text-sm leading-6 text-ink/60 dark:text-white/60">{p.desc}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- About ---------- */}
      <section id="about" className="scroll-mt-20 border-y border-ink/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-start gap-10 lg:grid-cols-2">
            <div>
              <h2 className="text-[26px] font-bold leading-10 text-ink dark:text-white">
                عن المعهد
              </h2>
              <p className="mt-4 text-[15px] leading-8 text-ink/70 dark:text-white/70">
                أُنشئ معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة بالتجمع الأول بالقاهرة
                الجديدة، وبدأ بشعبتي إدارة الأعمال وعلوم الحاسب عام 1995، ثم أُضيفت شعبة الهندسة
                عام 1997 — ليجمع بين الهندسة والحوسبة والإدارة تحت سقف واحد، بهدف إعداد خريجين
                قادرين على المنافسة محليًا وعالميًا، وفق أحدث مستجدات العصر واحتياجات سوق العمل.
              </p>
              <dl className="mt-7 space-y-0 divide-y divide-ink/10 border-y border-ink/10 dark:divide-white/10 dark:border-white/10">
                {[
                  ['1995', 'قرار إنشاء شعبة إدارة الأعمال وعلوم الحاسب — رقم 1206'],
                  ['1997', 'قرار إنشاء شعبة الهندسة — رقم 1102'],
                  ['اليوم', 'ستة برامج بكالوريوس معادلة من المجلس الأعلى للجامعات'],
                ].map(([year, text]) => (
                  <div key={year} className="flex items-center gap-4 py-3.5">
                    <dt className="num w-16 shrink-0 text-[15px] font-bold text-primary dark:text-accent" dir="ltr">{year}</dt>
                    <dd className="text-sm font-medium text-ink/70 dark:text-white/70">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-ink/10 p-5 dark:border-white/10">
                <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-primary dark:text-accent">
                  <Compass size={18} aria-hidden /> رؤية المعهد
                </h3>
                <p className="text-sm leading-7 text-ink/70 dark:text-white/70">
                  الريادة والتميز في إعداد كفاءات وقيادات متميزة في مجالات الهندسة والحوسبة
                  والإدارة، تسهم بفاعلية في بناء مجتمع معرفي قائم على البحث العلمي، وتطوير حلول
                  مبتكرة تعزز النهضة الصناعية والتنمية المستدامة في مجتمع المعرفة.
                </p>
              </div>
              <div className="rounded-xl border border-ink/10 p-5 dark:border-white/10">
                <h3 className="mb-2 flex items-center gap-2 text-base font-bold text-primary dark:text-accent">
                  <Sparkles size={18} aria-hidden /> رسالة المعهد
                </h3>
                <p className="text-sm leading-7 text-ink/70 dark:text-white/70">
                  إعداد كفاءات مبدعة في مجالات الهندسة والحاسبات والإدارة من خلال بيئة أكاديمية
                  متطورة تعلي من قيم التفكير النقدي والابتكار، مع بناء شراكات استراتيجية وبحث
                  علمي متطور يلبي تطلعات المجتمع المعرفي لتعزيز قدرات طلابنا التنافسية.
                </p>
              </div>
            </div>
          </div>

          <ul className="mt-10 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
            {WHY.map((w) => (
              <li key={w.title} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 text-primary dark:text-accent" aria-hidden>{w.icon}</span>
                <span>
                  <span className="block text-sm font-bold text-ink dark:text-white">{w.title}</span>
                  <span className="mt-1 block text-[13px] leading-6 text-ink/60 dark:text-white/60">{w.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Student portal ---------- */}
      <section id="portal" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <h2 className="text-[26px] font-bold leading-10 text-ink dark:text-white">
                بوابتك الرقمية لخدمات المعهد
              </h2>
              <p className="mt-3 max-w-md text-[15px] leading-8 text-ink/65 dark:text-white/65">
                موادك الدراسية وواجباتك ودرجاتك ومكتبة المعهد — كلها خلف تسجيل دخول واحد
                بحسابك الأكاديمي، لأعضاء هيئة التدريس والطلاب.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-primary-dark"
              >
                <GraduationCap size={18} aria-hidden />
                دخول بوابة الطلاب
                <ArrowLeft size={16} aria-hidden />
              </Link>
            </div>
            <ul className="divide-y divide-ink/10 rounded-xl border border-ink/10 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-white/[0.03]">
              {PORTAL_SERVICES.map((s) => (
                <li key={s.title} className="flex items-start gap-4 px-5 py-4">
                  <span className="mt-0.5 shrink-0 text-primary dark:text-accent" aria-hidden>{s.icon}</span>
                  <span>
                    <span className="block text-[15px] font-bold text-ink dark:text-white">{s.title}</span>
                    <span className="mt-0.5 block text-sm text-ink/60 dark:text-white/60">{s.desc}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Footer ---------- */}
      <footer id="contact" className="scroll-mt-20 border-t border-ink/10 bg-white dark:border-white/10 dark:bg-white/[0.03]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-lg font-extrabold text-accent" dir="ltr" aria-hidden>
                  C
                </span>
                <div>
                  <p className="font-bold text-ink dark:text-white">معهد القاهرة العالي</p>
                  <p className="text-[11px] text-ink/55 dark:text-white/55">للهندسة وعلوم الحاسب والإدارة</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-ink/60 dark:text-white/60">
                بداية الطريق لسوق العمل الفعلي — هندسة · حاسبات ومعلومات · إدارة أعمال ونظم معلومات.
              </p>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-bold text-ink dark:text-white">تواصل مع المعهد</h3>
              <ul className="space-y-2.5 text-sm text-ink/65 dark:text-white/65">
                <li className="flex items-start gap-2">
                  <MapPin size={16} className="mt-0.5 shrink-0 text-primary dark:text-accent" aria-hidden />
                  قطعة (2) – المنطقة الثانية – مركز خدمات البنفسج (2) – التجمع الأول – القاهرة الجديدة
                </li>
                <li className="flex items-center gap-2">
                  <Mail size={16} className="shrink-0 text-primary dark:text-accent" aria-hidden />
                  <a href="mailto:info@chi.edu.eg" className="hover:text-primary hover:underline dark:hover:text-accent" dir="ltr">
                    info@chi.edu.eg
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Globe size={16} className="shrink-0 text-primary dark:text-accent" aria-hidden />
                  <a href="https://chi.edu.eg" target="_blank" rel="noreferrer" className="hover:text-primary hover:underline dark:hover:text-accent" dir="ltr">
                    chi.edu.eg
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h3 className="mb-3 text-sm font-bold text-ink dark:text-white">روابط سريعة</h3>
              <ul className="space-y-2.5 text-sm font-semibold text-ink/65 dark:text-white/65">
                <li>
                  <Link to="/login" className="inline-flex items-center gap-1.5 transition-colors hover:text-primary dark:hover:text-accent">
                    <GraduationCap size={15} aria-hidden /> دخول بوابة الطلاب
                  </Link>
                </li>
                <li>
                  <a href="https://apps.chi.edu.eg/chiapplicant/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition-colors hover:text-primary dark:hover:text-accent">
                    <Languages size={15} aria-hidden /> طلب الالتحاق بالمعهد للطلاب الجدد
                  </a>
                </li>
                <li>
                  <a href="#programs" className="inline-flex items-center gap-1.5 transition-colors hover:text-primary dark:hover:text-accent">
                    <BookOpen size={15} aria-hidden /> تخصصات وبرامج المعهد
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-5 text-xs text-ink/55 dark:border-white/10 dark:text-white/55">
            <p>© 2026 معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة — جميع الحقوق محفوظة</p>
            <p>بوابة طلاب المعهد الرقمية</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
