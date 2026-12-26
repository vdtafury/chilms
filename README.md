# CHILMS — نظام إدارة التعلم لمعهد CHI

**CHILMS** هو نظام إدارة التعلم (LMS) الخاص بـ**معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة**
فقط. المنصة مهيأة لمعهد واحد هو CHI، ولن تُستخدم لأي مؤسسة أخرى: لا يوجد تعدد مؤسسات،
لا تسجيل ذاتي، ولا اختيار مؤسسة عند الدخول — الدخول بالبريد الإلكتروني وكلمة المرور فقط.

📐 القرارات المعمارية الكاملة: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

---

## القرارات الأساسية

1. **النطاق:** معهد واحد فقط (CHI) — صف واحد في جدول `institute` يحمل بيانات المعهد وثيمه، وكل جداول المحتوى (كورسات، كتب، واجبات، مستخدمون…) تخص هذا المعهد مباشرة بدون أي عمود مؤسسة.
2. **الأدوار (6):** `INSTITUTION_ADMIN` · `ACADEMIC_MANAGER` · `TEACHER` · `TEACHING_ASSISTANT` · `STUDENT` · `PARENT`
3. **الدخول:** بريد إلكتروني + كلمة مرور فقط (`POST /api/auth/login`).

**الفصل المعماري المهم:** بيانات المعهد نفسها (الاسم، التواصل، الثيم — في جدول `institute`) منفصلة
تماماً عن `Academic Structure` (الهيكل الأكاديمي الداخلي للمعهد: كليات/أقسام/برامج/فصول)،
والهيكل الداخلي شجرة مرنة قابلة للتعديل بحرية.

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

المتطلبات: Node.js ≥ 22. قاعدة البيانات PostgreSQL (انظر قسم التطوير المحلي أسفل).

```bash
npm install          # تثبيت كل الـ workspaces
npm run build        # بناء الواجهة
npm start            # تشغيل الخادم (API + الواجهة) — المنفذ 4000 أو $PORT
```

الهجرات (migrations) تُطبَّق تلقائياً عند الإقلاع، وعندما تكون قاعدة البيانات فارغة
تُزرع البيانات التجريبية لمعهد CHI تلقائياً أول مرة.

أو للتطوير بحرارة (hot-reload) في منفذين منفصلين:

```bash
npm run dev:api      # http://localhost:4000
npm run dev:web      # http://localhost:5173 (يُمرّر /api إلى الخادم)
```

## حسابات تجريبية (كلمة المرور: `demo1234`)

| البريد | الدور |
|---|---|
| `admin@chi.edu` | مدير المعهد |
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
  api/   Express + TypeScript + Drizzle (REST API, JWT)
    src/db/schema.ts      — كل الجداول (institute وحيدة منفصلة عن academic_units)
    src/routes/           — auth, institute, units, users, courses,
                            library (books/highlights), assignments, dashboard, notifications
    src/db/seed.ts        — بيانات CHI التجريبية
  web/   React + Vite + TypeScript + Tailwind (واجهة عربية RTL كاملة)
    src/theme.ts          — توكنز CHI + أوضاع القارئ + ألوان التظليل
    src/pages/            — لوحات حسب الدور، هيكل، مستخدمون، كورسات،
                            واجبات وتصحيح، مكتبة، قارئ تفاعلي، درجات، تقارير، إعدادات
docs/ARCHITECTURE.md      — القرارات والرودماب
docker-compose.yml        — PostgreSQL لبيئة الإنتاج
```

## ما تم بناؤه

- **6 أدوار** بواجهات وصلاحيات مختلفة، ودخول بالبريد وكلمة المرور فقط
- **هيكل أكاديمي داخلي** شجري مرن (كليات/أقسام/برامج/فصول…) منفصل عن بيانات المعهد
- **كورسات وتسجيلات الطلاب، مكتبة كتب، قارئ تفاعلي** (3 أوضاع + تظليل + ملاحظات محفوظة في قاعدة البيانات)
- **واجبات وتسليم وتصحيح** بصندوق تصحيح للمدرس/المعيد وإشعارات فورية
- **إشعارات** لكل الأدوار، **تقارير** للإدارة، و**إعدادات المعهد والثيم** من صفحة الإعدادات (تُطبَّق حياً)
- وضع داكن للواجهة، دعم جوال كامل، واجهة عربية RTL
- PostgreSQL عبر Drizzle ORM، هجرات تلقائية عند الإقلاع وبذرة أولى تلقائية

## خارطة الطريق

1. **المرحلة التالية:** رفع ملفات فعلي (كتب وواجبات على Object Storage) · اختبارات · حضور
2. **لاحقاً:** سجل تدقيق (Audit Log) · تقوية واجهة الجوال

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
