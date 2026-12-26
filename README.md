# CHILMS — نظام إدارة التعلم متعدد المؤسسات

**CHILMS** هو **Institution-Agnostic Multi-Tenant SaaS LMS**: نواة تعليمية واحدة تصلح لأي مؤسسة
تعليمية — جامعة، معهد، مدرسة، سنتر تعليمي، أو أكاديمية تدريب — وكل مؤسسة على المنصة لها
مستخدموها وهيكلها الأكاديمي وثيمها بشكل مستقل تماماً.

المؤسسة الأولى (Use Case) هي **معهد CHI** (type: `university`) بثيمه الرسمي، لكن الـ Architecture
مبنية من اليوم الأول لتكون عامة وقابلة للتوسع SaaS.

📐 القرارات المعمارية الكاملة: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## القرارات الأربعة المحسومة

1. **الحسابات:** ✅ مدير منصة عام (Super Admin) + مدير خاص لكل مؤسسة (Institution Admin)
2. **الأدوار:** ✅ `PLATFORM_SUPER_ADMIN` · `INSTITUTION_ADMIN` · `ACADEMIC_MANAGER` · `TEACHER` · `TEACHING_ASSISTANT` · `STUDENT` · `PARENT`
3. **إدارة المحتوى:** ✅ كل مؤسسة تنشئ كورساتها وكتبها وواجباتها بشكل مستقل
4. **نموذج المنتج:** ✅ SaaS Self-Service — أي مؤسسة تسجّل نفسها (Trial) وتبدأ فوراً؛ ويمكن لمدير المنصة إنشاء مؤسسات مفعّلة من لوحة التحكم

**الفصل المعماري المهم:** `Institution` (المؤسسة نفسها) منفصل تماماً عن `Academic Structure`
(الهيكل الأكاديمي الداخلي: كليات/أقسام/فصول للجامعة — مراحل/صفوف/شعب للمدرسة — مسارات/دفعات للسنتر).

## الثيم الافتراضي (CHI)

| Token | القيمة |
|---|---|
| Primary (عنابي) | `#7a1b3d` |
| Primary Dark | `#4e0f27` |
| Secondary (ذهبي/عنبري) | `#f48e06` |
| Surface Light (كريمي) | `#faf6f2` |
| Surface Dark | `#141012` |
| Ink | `#1f1a1c` |
| Success (Emerald) | `#059669` |

تمييز التخصصات: هندسة `#eab830` · علوم حاسب `#00c451` · إدارة أعمال ونظم معلومات `#d80089`

القارئ التفاعلي: نهاري `#ffffff` · دافئ (Sepia) ورق `#fbf6ec` على `#efe7d8` · ليلي ورق `#1c1619` على `#120e10`
— تظليل بألوان `#fde047` `#86efac` `#f9a8d4` `#93c5fd` مع ملاحظات محفوظة لكل طالب.

## التشغيل محلياً

المتطلبات: Node.js ≥ 22 (يستخدم `node:sqlite` المدمج — صفر تبعيات native)

```bash
npm install          # تثبيت كل الـ workspaces
npm run db:generate  # توليد Migrations من الـ schema (أول مرة فقط)
npm run db:migrate   # إنشاء قاعدة البيانات (SQLite)
npm run db:seed      # بيانات تجريبية لمعهد CHI وكل الأدوار
npm run build        # بناء الواجهة
npm start            # تشغيل الخادم (API + الواجهة) — المنفذ 4000 أو $PORT
```

أو للتطوير بحرارة (hot-reload) في منفذين منفصلين:

```bash
npm run dev:api      # http://localhost:4000
npm run dev:web      # http://localhost:5173 (يُمرّر /api إلى الخادم)
```

> ملحوظة: قاعدة البيانات الحالية SQLite عبر Drizzle ORM لتجربة صفرية البنية التحتية.
> كل الاستعلامات مهيأة Multi-Tenant من اليوم الأول، ومسار الإنتاج هو PostgreSQL
> (يوجد `docker-compose.yml` جاهز) — انظر docs/ARCHITECTURE.md.

## حسابات تجريبية (كلمة المرور: `demo1234`)

| البريد | الدور |
|---|---|
| `super@chilms.io` | مدير المنصة العام |
| `admin@chi.edu` | مدير مؤسسة CHI |
| `manager@chi.edu` | المدير الأكاديمي |
| `teacher.cs@chi.edu` | مدرّس علوم الحاسب |
| `teacher.eng@chi.edu` | مدرّس الهندسة |
| `teacher.bis@chi.edu` | مدرّس إدارة الأعمال |
| `ta@chi.edu` | معيد |
| `omar@chi.edu` | طالب (له تسليمات ودرجات وتظليلات) |
| `parent@chi.edu` | ولي أمر (مرتبط بعمر حسان) |

تتوفر هذه الحسابات أيضاً كأزرار «دخول سريع» في شاشة تسجيل الدخول.

## هيكل المشروع

```
apps/
  api/   Express + TypeScript + Drizzle (REST API, JWT, tenant-scoped)
    src/db/schema.ts      — كل الجداول (institutions منفصلة عن academic_units)
    src/routes/           — auth, institutions, units, users, courses,
                            library (books/highlights), assignments, dashboard
    src/db/seed.ts        — بيانات CHI التجريبية
  web/   React + Vite + TypeScript + Tailwind (واجهة عربية RTL كاملة)
    src/theme.ts          — توكنز CHI + أوضاع القارئ + ألوان التظليل
    src/pages/            — لوحات حسب الدور، مؤسسات، هيكل، مستخدمون، كورسات،
                            واجبات وتصحيح، مكتبة، قارئ تفاعلي، درجات، تقارير، إعدادات
docs/ARCHITECTURE.md      — القرارات والرودماب
docker-compose.yml        — PostgreSQL لبيئة الإنتاج
```

## ما تم بناؤه (Phase 0)

- **Multi-Tenancy حقيقية:** عزل كامل للبيانات بين المؤسسات (كل جدول له `institution_id`، وكل API مهيأ بـ tenant من التوكن)
- **تسجيل ذاتي SaaS:** أي مؤسسة تنشئ حسابها التجريبي من صفحة الدخول + Admin خاص بها
- **هيكل أكاديمي عام:** شجرة مرنة بأنواع تتكيف مع نوع المؤسسة (جامعة/مدرسة/مركز…)
- **7 أدوار** بواجهات وصلاحيات مختلفة
- **كورسات وتسجيلات الطلاب، مكتبة كتب، قارئ تفاعلي** (3 أوضاع + تظليل + ملاحظات محفوظة في قاعدة البيانات)
- **واجبات وتسليم وتصحيح** بصندوق تصحيح للمدرس/المعيد وإشعارات فورية
- **إشعارات** لكل الأدوار، **تقارير** للإدارة، **ثيم لكل مؤسسة** يُطبّق حياً من الإعدادات
- وضع داكن للواجهة، دعم جوال كامل، واجهة عربية RTL

## خارطة الطريق

1. **Phase 1:** رفع ملفات فعلي (كتب وواجبات على Object Storage) · اختبارات · حضور · خطط مدفوعة
2. **Phase 2:** PostgreSQL للإنتاج · نطاقات فرعية لكل مؤسسة (subdomain) · سجل تدقيق Audit Log · واجهة موبايل

## النشر (Deployment)

قاعدة البيانات PostgreSQL (Supabase في الإنتاج). الواجهة لوحدها على Vercel مش كفاية: الـ API لازم يتنشر على استضافة Node، والواجهة تتوجه له بمتغير `VITE_API_BASE_URL`.

### الإعداد مرة واحدة (Supabase)
1. أنشئ مشروعًا مجانيًا على [supabase.com](https://supabase.com).
2. من المشروع: **Settings → Database → Connection pooling** ← انسخ رابط الاتصال بصيغة **Session pooler** (يبدأ بـ `postgresql://postgres.<ref>:...@aws-...pooler.supabase.com:5432/...`). ده قيمة `DATABASE_URL`.

### نشر الـ API على Render
الريبو فيه `render.yaml` جاهز: من Render اختار **New → Blueprint** واربط الريبو، ولما يُطلب متغير `DATABASE_URL` ضع رابط Supabase. السيرفس بيتبني (`npm install && npm run build`) وبيشغّل (`npm start`)، وبيطبّق الهجرات والبيانات التجريبية تلقائيًا أول مرة. الخطة المجانية بتنام بعد خمول — أول فتح ممكن ياخد دقيقة.

### الواجهة على Vercel
في Vercel: **Settings → Environment Variables** ← أضف `VITE_API_BASE_URL` بقيمة رابط سيرفس Render (من غير `/api` في الآخر)، وبعدين **Redeploy**. (أو تخطَّ Vercel تمامًا واستخدم رابط Render نفسه — بيقدّم الواجهة والـ API معًا.)

### التطوير المحلي
- من غير Docker: `npm run db:local --workspace=@chilms/api` بيشغّل Postgres محلي مضمّن (PGlite) على المنفذ 54329 ويحفظ البيانات في `apps/api/data/pglite`. بعدها: `DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54329/postgres npm run dev:api`.
- مع Docker: `docker compose up -d` ثم `DATABASE_URL=postgresql://chilms:chilms@localhost:5432/chilms npm run dev:api`.
- اختبار دخان كامل ضد Postgres مضمّن (هجرات + بذرة + دخول + واجبات + مكتبة + معاملات): `npm run test:pg --workspace=@chilms/api`.
