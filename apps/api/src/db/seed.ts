/**
 * Demo seed — CHI Institute as the first tenant (university use-case).
 * Re-running (`npm run db:seed`) wipes and recreates the demo data.
 * Demo password for every seeded account: demo1234
 */
import { db, runMigrations } from './client.js';
import {
  academicUnits,
  assignments,
  bookChapters,
  books,
  courses,
  enrollments,
  highlights,
  institutions,
  notifications,
  parentStudents,
  submissions,
  users,
} from './schema.js';
import { hashPassword } from '../lib/auth.js';
import { DEFAULT_THEME } from '../lib/helpers.js';

const DAY = 24 * 3600 * 1000;
const now = Date.now();
const PASSWORD = 'demo1234';

await runMigrations();

// wipe ------------------------------------------------------------------
for (const t of [
  highlights, notifications, submissions, assignments, bookChapters, books,
  enrollments, parentStudents, courses, academicUnits, users, institutions,
]) {
  await db.delete(t);
}

// platform super admin ----------------------------------------------------
await db.insert(users).values({
  institutionId: null,
  email: 'super@chilms.io',
  passwordHash: hashPassword(PASSWORD),
  fullName: 'مدير منصة CHILMS',
  role: 'PLATFORM_SUPER_ADMIN',
});

// CHI institution ---------------------------------------------------------
const chi = (await db
  .insert(institutions)
  .values({
    slug: 'chi',
    nameAr: 'معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة',
    nameEn: 'Cairo Higher Institute for Engineering, Computer Science & Management',
    type: 'university',
    email: 'info@chi.edu.eg',
    phone: '+20 11 4600 0103',
    address: 'قطعة (2) – المنطقة الثانية – مركز خدمات البنفسج (2) – التجمع الأول – القاهرة الجديدة',
    description: 'معهد القاهرة العالي للهندسة وعلوم الحاسب والإدارة — التجمع الأول، القاهرة الجديدة. بداية الطريق لسوق العمل الفعلي.',
    status: 'active',
    plan: 'pro',
    themeJson: JSON.stringify(DEFAULT_THEME),
  })
  .returning())[0];

// users -------------------------------------------------------------------
async function addUser(
  email: string, fullName: string, role: string,
  extra: Partial<typeof users.$inferInsert> = {},
) {
  return (await db
    .insert(users)
    .values({
      institutionId: chi.id, email, fullName, role,
      passwordHash: hashPassword(PASSWORD), ...extra,
    })
    .returning())[0];
}

const admin = await addUser('admin@chi.edu', 'د. خالد المنصوري', 'INSTITUTION_ADMIN', { code: 'ADM-001' });
const manager = await addUser('manager@chi.edu', 'د. ريهام فاروق', 'ACADEMIC_MANAGER', { code: 'AM-002' });
const teacherCs = await addUser('teacher.cs@chi.edu', 'د. سارة محمود', 'TEACHER', { code: 'T-CS-01', phone: '+20 100 111 2233' });
const teacherEng = await addUser('teacher.eng@chi.edu', 'د. أحمد الشريف', 'TEACHER', { code: 'T-ENG-01' });
const teacherBis = await addUser('teacher.bis@chi.edu', 'د. منى عبد الرحمن', 'TEACHER', { code: 'T-BIS-01' });
const ta = await addUser('ta@chi.edu', 'م. كريم سامي', 'TEACHING_ASSISTANT', { code: 'TA-01' });

const omar = await addUser('omar@chi.edu', 'عمر حسان', 'STUDENT', { code: '2023-001' });
const nour = await addUser('nour@chi.edu', 'نور الهدى سامح', 'STUDENT', { code: '2023-002' });
const youssef = await addUser('youssef@chi.edu', 'يوسف طارق', 'STUDENT', { code: '2023-003' });
const farida = await addUser('farida@chi.edu', 'فريدة عماد', 'STUDENT', { code: '2023-004' });
const adam = await addUser('adam@chi.edu', 'آدم وليد', 'STUDENT', { code: '2023-005' });
const mariam = await addUser('mariam@chi.edu', 'مريم خالد', 'STUDENT', { code: '2023-006' });
const parent = await addUser('parent@chi.edu', 'هاني حسان', 'PARENT', { phone: '+20 122 345 6789' });

await db.insert(parentStudents).values({ institutionId: chi.id, parentId: parent.id, studentId: omar.id });

// academic structure (university) ------------------------------------------
async function addUnit(
  key: string, parentKey: string | null, kind: string, nameAr: string,
  accentColor = '', code = '',
) {
  const parentId = parentKey ? unitIds[parentKey] : null;
  const row = (await db
    .insert(academicUnits)
    .values({ institutionId: chi.id, parentId, kind, nameAr, code, accentColor })
    .returning())[0];
  unitIds[key] = row.id;
  return row;
}
const unitIds: Record<string, number> = {};

await addUnit('facEng', null, 'faculty', 'كلية الهندسة', '#eab830', 'ENG');
await addUnit('deptCompEng', 'facEng', 'department', 'هندسة الحاسبات والاتصالات', '#eab830', 'CE');
await addUnit('progSoft', 'deptCompEng', 'program', 'برنامج هندسة البرمجيات', '#eab830', 'SWE');

await addUnit('facCs', null, 'faculty', 'كلية الحاسبات والذكاء الاصطناعي', '#00c451', 'CS');
await addUnit('deptCs', 'facCs', 'department', 'علوم الحاسب', '#00c451', 'CS');
await addUnit('progAi', 'deptCs', 'program', 'برنامج الذكاء الاصطناعي وعلوم البيانات', '#00c451', 'AI');

await addUnit('facBis', null, 'faculty', 'كلية إدارة الأعمال ونظم المعلومات', '#d80089', 'BIS');
await addUnit('deptIs', 'facBis', 'department', 'نظم معلومات الأعمال', '#d80089', 'IS');
await addUnit('deptBa', 'facBis', 'department', 'إدارة الأعمال', '#d80089', 'BA');

await addUnit('sem1', null, 'semester', 'الفصل الدراسي الأول 2026/2027', '', 'F2026');
await addUnit('sem2', null, 'semester', 'الفصل الدراسي الثاني 2026/2027', '', 'S2027');

// courses -------------------------------------------------------------------
async function addCourse(data: Omit<typeof courses.$inferInsert, 'institutionId'>) {
  return (await db.insert(courses).values({ institutionId: chi.id, ...data }).returning())[0];
}

const cs101 = await addCourse({
  unitId: unitIds.deptCs, teacherId: teacherCs.id, taId: ta.id,
  code: 'CS101', titleAr: 'مقدمة البرمجة باستخدام بايثون', titleEn: 'Introduction to Programming with Python',
  description: 'أساسيات البرمجة: المتغيرات، الشروط، الحلقات، الدوال وبنية البيانات البسيطة.',
  credits: 3, semesterLabel: 'الفصل الأول 2026/2027', accentColor: '#00c451', capacity: 40,
});
const cs205 = await addCourse({
  unitId: unitIds.deptCs, teacherId: teacherCs.id, taId: ta.id,
  code: 'CS205', titleAr: 'هياكل البيانات والخوارزميات', titleEn: 'Data Structures & Algorithms',
  description: 'المصفوفات، القوائم المرتبطة، الأشجار، الجرافات، والفرز والبحث وتحليل التعقيد.',
  credits: 4, semesterLabel: 'الفصل الأول 2026/2027', accentColor: '#00c451', capacity: 35,
});
const eng110 = await addCourse({
  unitId: unitIds.deptCompEng, teacherId: teacherEng.id,
  code: 'ENG110', titleAr: 'الرسم الهندسي والحاسب', titleEn: 'Engineering Drawing & CAD',
  description: 'قراءة الرسومات الهندسية وإنتاجها باستخدام برامج الرسم الحاسبي ثنائية وثلاثية الأبعاد.',
  credits: 2, semesterLabel: 'الفصل الأول 2026/2027', accentColor: '#eab830', capacity: 30,
});
const eng220 = await addCourse({
  unitId: unitIds.deptCompEng, teacherId: teacherEng.id, taId: ta.id,
  code: 'ENG220', titleAr: 'الدوائر الكهربائية', titleEn: 'Electric Circuits',
  description: 'قوانين أوم وكيرشوف، تحليل الدوائر، والمكونات الأساسية في المعمل والتطبيق.',
  credits: 3, semesterLabel: 'الفصل الأول 2026/2027', accentColor: '#eab830', capacity: 30,
});
const bis210 = await addCourse({
  unitId: unitIds.deptIs, teacherId: teacherBis.id,
  code: 'BIS210', titleAr: 'نظم المعلومات الإدارية', titleEn: 'Management Information Systems',
  description: 'كيف تدعم نظم المعلومات اتخاذ القرار داخل المؤسسات، ودورة حياة النظام.',
  credits: 3, semesterLabel: 'الفصل الأول 2026/2027', accentColor: '#d80089', capacity: 45,
});
const bis315 = await addCourse({
  unitId: unitIds.deptBa, teacherId: teacherBis.id,
  code: 'BIS315', titleAr: 'إدارة المشروعات', titleEn: 'Project Management',
  description: 'تخطيط المشروعات وجدولة الأعمال وإدارة المخاطر والموارد باستخدام أدوات حديثة.',
  credits: 3, semesterLabel: 'الفصل الثاني 2026/2027', accentColor: '#d80089', capacity: 40, status: 'active',
});

async function enroll(courseId: number, studentId: number) {
  await db.insert(enrollments).values({ institutionId: chi.id, courseId, studentId });
}
for (const s of [omar, nour, youssef, farida]) await enroll(cs101.id, s.id);
for (const s of [omar, farida, mariam]) await enroll(cs205.id, s.id);
for (const s of [adam, youssef, mariam]) await enroll(eng110.id, s.id);
for (const s of [adam, mariam, omar]) await enroll(eng220.id, s.id);
for (const s of [nour, adam, farida, youssef]) await enroll(bis210.id, s.id);
for (const s of [nour, mariam]) await enroll(bis315.id, s.id);

// books + chapters ------------------------------------------------------------
const book1 = (await db.insert(books).values({
  institutionId: chi.id, titleAr: 'أساسيات الخوارزميات وبنية البيانات',
  titleEn: 'Algorithms & Data Structures Fundamentals', author: 'د. سارة محمود',
  description: 'مدخل عملي إلى الخوارزميات وهياكل البيانات الأساسية مع أمثلة محلولة وتمارين.',
  courseId: cs205.id, coverColor: '#00c451', createdBy: teacherCs.id,
}).returning())[0];

const chapters1: Array<[string, string[]]> = [
  ['ما الخوارزمية؟', [
    'الخوارزمية هي مجموعة من الخطوات الدقيقة والمنتهية التي تهدف إلى حل مشكلة محددة. عندما نكتب برنامجاً، فإننا في الحقيقة نحوّل فكرتنا إلى خوارزمية مكتوبة بلغة يفهمها الحاسب، لذلك فإن فهم الخوارزميات هو الأساس الذي تبنى عليه كل البرمجيات الجيدة.',
    'لكي تكون الخطوات خوارزمية صحيحة يجب أن تمتلك خصائص واضحة: أن تكون محددة بلا غموض، وأن تنتهي بعد عدد محدود من الخطوات، وأن تنتج مخرجات صحيحة لكل المدخلات الممكنة. إذا غابت خاصية الانتهاء، تحولت الخوارزمية إلى حلقة لا نهائية تعلّق البرنامج بالكامل.',
    'لنأخذ مثالاً بسيطاً من الحياة اليومية: تحضير فنجان شاي. نغلي الماء، نضع الكيس في الكوب، نسكب الماء، ننتظر قليلاً، ثم نضيف السكر حسب الرغبة. كل خطوة تعتمد على ما قبلها، والنتيجة النهائية معروفة مسبقاً. بهذا المنطق نفسه تُبنى خوارزميات الحاسب لكن بدقة أعلى.',
    'في البرمجة نعبّر عن الخوارزمية بثلاث صور أساسية: الكلام اليومي البسيط، والمخطط الانسيابي، ثم الكود الفعلي بلغة مثل بايثون. الانتقال من الفكرة إلى الكود يتطلب تفكيك المشكلة إلى خطوات أصغر قابلة للتنفيذ، وهذه المهارة هي جوهر التفكير الحاسوبي.',
    'من أشهر الخوارزميات الأولى التي يتعلمها كل مبرمج خوارزمية البحث الخطي وإيجاد أكبر عنصر في قائمة. تبدو هذه الأمثلة تافهة، لكنها تعلّمنا نمط التفكير نفسه الذي سنستخدمه لاحقاً في خوارزميات معقدة كالبحث الثنائي والفرز السريع.',
    'تذكّر دائماً: الخوارزمية الصحيحة ليست بالضرورة الخوارزمية الأفضل. خوارزميتان قد تنتجان النتيجة نفسها، لكن إحداهما أسرع أو تستهلك ذاكرة أقل. دراسة الكفاءة هي ما يميز المهندس الجيد عن المبرمج العادي.',
  ]],
  ['هياكل البيانات الأساسية', [
    'هيكل البيانات هو طريقة لتنظيم المعلومات وتخزينها بحيث يمكن الوصول إليها وتعديلها بكفاءة. اختيار الهيكل المناسب للمشكلة لا يقل أهمية عن اختيار الخوارزمية نفسها، فقد تتحول خوارزمية جيدة إلى أداء سيئ إذا خُزّنت البيانات بطريقة غير ملائمة.',
    'المصفوفة هي أبسط الهياكل: عناصر متجاورة في الذاكرة بفهارس تبدأ من صفر. قوتها في الوصول السريع لأي عنصر بالفهرس، وضعفها في صعوبة الإدخال والحذف في المنتصف لأن العناصر تحتاج إلى إزاحة. لذلك تُستخدم عندما نعرف الحجم مسبقاً ونحتاج وصولاً عشوائياً سريعاً.',
    'القائمة المرتبطة على العكس تماماً: كل عنصر يشير إلى التالي، فلا حاجة لذاكرة متجاورة، والإدخال والحذف سهلان، لكن الوصول العشوائي مستحيل لأننا نمشي من البداية في كل مرة. المفاضلة بين الهياكل هي جوهر هندسة البرمجيات العملية.',
    'المكدسStack يعمل بمبدأ الأخير يدخل أولاً يخرج، مثل أطباق في مطعم. أما الطابور Queue فيعمل بمبدأ الأول يدخل أولاً يخرج، مثل طابور الانتظار في البنك. هذان الهيكلان البسيطان خلفهما أنظمة كاملة: من المترجمات إلى جدولة المعالجات.',
    'الأشجار هياكل هرمية، كل عقدة لها أب وأبناء. الشجرة الثنائية للبحث تسمح بالبحث والإدخال والحذف في وقت لوغاريتمي في المتوسط، وهي أساس قواعد البيانات والفهارس. أما الجرافات فهي الأكثر عمومية: عقد وحواف، وتُستخدم في الشبكات وخرائط الطرق وأنظمة التوصية.',
    'القاعدة الذهبية: ابدأ بالهيكل الأبسط الذي يلبي احتياجك، ثم قِس الأداء، ثم حسّن عند الحاجة. التعقيد المبكر عدوك الأول، والقياس قبل التحسين هو منهج المهندس المحترف.',
  ]],
  ['تحليل التعقيد وقياس الكفاءة', [
    'كيف نقارن بين خوارزميتين؟ لا يكفي أن نجربهما مرة واحدة على جهازنا، لأن النتائج تتغير بتغير حجم البيانات والجهاز. الحل هو التعقيد الزمني: عدد الخطوات الأساسية بالنسبة لحجم المدخل، معبّراً عنه بالرمز O.',
    'التعقيد الثابت O(1) يعني خطوة واحدة مهما كبر المدخل، مثل الوصول لعنصر في مصفوفة. التعقيد الخطي O(n) يكبر مع المدخل بنفس النسبة، مثل البحث الخطي. أما اللوغاريتمي O(log n) فهو ممتاز: مضاعفة الحجم تضيف خطوة واحدة فقط، كما في البحث الثنائي.',
    'التعقيد التربيعي O(n²) شائع في الخوارزميات الساذجة للفرز، ويصبح كارثياً مع البيانات الكبيرة: ألف عنصر يعني مليون خطوة، ومليون عنصر يعني تريليون خطوة. لذلك فإن تحسين التعقيد من تربيعي إلى خطي لوغاريتمي ليس رفاهية بل ضرورة عملية.',
    'نميز أيضاً بين أسوأ حالة وأفضل حالة والمتوسط. البحث الثنائي أسوأ حالته لوغاريتمية، بينما البحث الخطي أفضل حالة له ثابتة عندما يوجد العنصر في البداية. عند التصميم نهتم عادة بأسوأ حالة لأنها الضمان الذي لا يخوننا في الإنتاج.',
    'التعقيد المكاني يصف الذاكرة الإضافية التي تحتاجها الخوارزمية. أحياناً نضحي بالذاكرة من أجل السرعة أو العكس، وهذه المقايضات قرارات هندسية واعية وليست صدفة. الخوارزمية الجيدة توازن بين الزمن والذاكرة حسب طبيعة المشكلة.',
    'في الممارسة العملية، ابدأ بحساب التعقيد على الورق قبل كتابة سطر واحد من الكود، ثم تحقق بالقياس الفعلي على بيانات واقعية. من يجمع بين التحليل النظري والقياس العملي يمتلك مهارة نادرة في سوق العمل.',
  ]],
];

const chapterRows: Array<{ id: number; paragraphs: string[] }> = [];
for (const [idx, [title, paragraphs]] of chapters1.entries()) {
  const row = (await db.insert(bookChapters).values({
    institutionId: chi.id, bookId: book1.id, titleAr: title, sortOrder: idx,
    contentJson: JSON.stringify(paragraphs),
  }).returning())[0];
  chapterRows.push({ id: row.id, paragraphs });
}

const book2 = (await db.insert(books).values({
  institutionId: chi.id, titleAr: 'مقدمة في نظم المعلومات الإدارية',
  titleEn: 'Introduction to Management Information Systems', author: 'د. منى عبد الرحمن',
  description: 'كيف توظف المؤسسات التكنولوجيا والنظم لدعم اتخاذ القرار وتحسين الأداء.',
  courseId: bis210.id, coverColor: '#d80089', createdBy: teacherBis.id,
}).returning())[0];

const chapters2: Array<[string, string[]]> = [
  ['ما نظام المعلومات؟', [
    'نظام المعلومات ليس مجرد أجهزة حاسب، بل منظومة متكاملة من الأفراد والإجراءات والبيانات والتقنية تعمل معاً لتحويل البيانات إلى معلومات مفيدة تدعم القرار. نجاح النظام يتوقف على العنصر البشري بقدر توقفه على التقنية نفسها.',
    'تمر البيانات داخل النظام بمراحل: جمعها، ثم معالجتها، ثم تخزينها، وأخيراً عرضها في صورة تقارير ومؤشرات. كل مرحلة فرصة لضمان الجودة أو مصدر محتمل للأخطاء، لذلك تُبنى الأنظمة المحترفة بضوابط تحقق في كل خطوة.',
    'تختلف نظم المعلومات باختلاف مستخدميها: نظم معالجة العمليات اليومية للموظفين، ونظم إدارة التقارير للمدراء الأوسط، ونظم دعم القرار لكبار التنفيذيين. فهم المستخدم النهائي هو الخطوة الأولى في أي مشروع ناجح.',
  ]],
  ['دورة حياة النظام', [
    'يبدأ مشروع النظام بدراسة الجدوى: هل المشكلة حقيقية؟ وهل الفوائد تفوق التكاليف؟ كثير من المشاريع تفشل لأنها تبدأ بالحل قبل فهم المشكلة، بينما الدراسة الجيدة توفر الوقت والمال وتحدد نطاق العمل بوضوح.',
    'بعد الدراسة تأتي مرحلة التحليل التي توثق متطلبات المستخدمين، ثم التصميم الذي يرسم شكل النظام وقواعد بياناته، ثم التطوير والاختبار، وأخيراً التنفيذ والتدريب والدعم المستمر. التدريب ليس خطوة أخيرة شكلية، بل عامل حاسم في قبول المستخدمين.',
    'الخلاصة: التقنية وحدها لا تصنع النجاح. مؤسسة تستثمر في الناس والإجراءات إلى جانب الأنظمة تحقق أضعاف ما تحققه مؤسسة تشتري أحدث الأجهزة فقط. هذه هي الرسالة المركزية لعلم نظم المعلومات الإدارية.',
  ]],
];
for (const [idx, [title, paragraphs]] of chapters2.entries()) {
  await db.insert(bookChapters).values({
    institutionId: chi.id, bookId: book2.id, titleAr: title, sortOrder: idx,
    contentJson: JSON.stringify(paragraphs),
  });
}

// seed one highlight for Omar in chapter 1 --------------------------------
{
  const para = chapterRows[0].paragraphs[0];
  const phrase = 'الخوارزمية هي مجموعة من الخطوات الدقيقة';
  const start = para.indexOf(phrase);
  if (start >= 0) {
    await db.insert(highlights).values({
      institutionId: chi.id, userId: omar.id, bookId: book1.id, chapterId: chapterRows[0].id,
      paragraphIndex: 0, startOffset: start, endOffset: start + phrase.length,
      text: phrase, color: '#fde047', note: 'تعريف مهم — يُحفظ للامتحان',
    });
  }
}

// assignments + submissions -------------------------------------------------
async function addAssignment(data: Omit<typeof assignments.$inferInsert, 'institutionId'>) {
  return (await db.insert(assignments).values({ institutionId: chi.id, ...data }).returning())[0];
}
async function addSubmission(data: Omit<typeof submissions.$inferInsert, 'institutionId'>) {
  return (await db.insert(submissions).values({ institutionId: chi.id, ...data }).returning())[0];
}

const a1 = await addAssignment({
  courseId: cs101.id, teacherId: teacherCs.id,
  titleAr: 'الواجب الأول: متغيرات وشروط',
  description: 'اكتب برنامج بايثون يقرأ عمر المستخدم ويطبع رسالة مناسبة حسب الفئة العمرية، مع تعليقات واضحة على الكود.',
  dueAt: now - 2 * DAY, maxScore: 20,
});
const a2 = await addAssignment({
  courseId: cs101.id, teacherId: teacherCs.id,
  titleAr: 'الواجب الثاني: الحلقات والدوال',
  description: 'نفّذ دالة لحساب الأعداد الأولية حتى عدد معين، واشرح تعقيد الحل في فقرة قصيرة.',
  dueAt: now + 5 * DAY, maxScore: 20,
});
const a3 = await addAssignment({
  courseId: cs205.id, teacherId: teacherCs.id,
  titleAr: 'مشروع المصفوفات والبحث الثنائي',
  description: 'قارن عملياً بين البحث الخطي والثنائي على مصفوفة مرتبة كبيرة، وارفع تقريرك مع القياسات.',
  dueAt: now + 3 * DAY, maxScore: 50,
});
const a4 = await addAssignment({
  courseId: eng110.id, teacherId: teacherEng.id,
  titleAr: 'رسم فني لقطعة ميكانيكية',
  description: 'ارسم الإسقاطات الثلاثة للقطعة المرفقة في المحاضرة مع توضيح الأبعاد الأساسية.',
  dueAt: now - 1 * DAY, maxScore: 30,
});
const a5 = await addAssignment({
  courseId: eng220.id, teacherId: teacherEng.id,
  titleAr: 'تقرير معمل الدوائر: قانون أوم',
  description: 'لخّص تجربة المعمل مع الجداول والنتائج واستنتاج لا يتجاوز صفحة.',
  dueAt: now - 4 * DAY, maxScore: 30,
});
const a6 = await addAssignment({
  courseId: bis210.id, teacherId: teacherBis.id,
  titleAr: 'دراسة حالة: نظام مخزون لشركة تجزئة',
  description: 'حلّل احتياجات نظام المخزون المقترح واقترح ثلاثة مؤشرات أداء للإدارة.',
  dueAt: now + 7 * DAY, maxScore: 40,
});

await addSubmission({
  assignmentId: a1.id, studentId: omar.id,
  content: 'كتبت البرنامج باستخدام if/elif/else للفئات العمرية، وأضفت تحققاً من إدخال رقم سالب.',
  fileName: 'omar_w1.py', status: 'graded', score: 18,
  feedback: 'حل ممتاز وتنظيم واضح. ملحوظة بسيطة: جرّب استخدام دالة منفصلة لكل فئة في الواجب القادم.',
  submittedAt: now - 3 * DAY, gradedAt: now - 2 * DAY, gradedBy: teacherCs.id,
});
await addSubmission({
  assignmentId: a1.id, studentId: nour.id,
  content: 'أنجزت المطلوب مع اختبارات لثلاث حالات إدخال مختلفة موثقة في نهاية الملف.',
  fileName: 'nour_w1.py', status: 'submitted', submittedAt: now - 2 * DAY,
});
await addSubmission({
  assignmentId: a3.id, studentId: farida.id,
  content: 'أرفقت جدول المقارنة بين طريقة البحثين على أحجام متزايدة، والنتائج تؤكد الفارق اللوغاريتمي.',
  fileName: 'farida_project.pdf', status: 'submitted', submittedAt: now - 1 * DAY,
});
await addSubmission({
  assignmentId: a4.id, studentId: adam.id,
  content: 'الرسم مكتمل أبعاده، أرجو مراجعة خطوط الإخفاء في الإسقاط الجانبي.',
  fileName: 'adam_drawing.dwg', status: 'submitted', submittedAt: now - 1 * DAY,
});
await addSubmission({
  assignmentId: a5.id, studentId: mariam.id,
  content: 'التقرير يشمل جدول القياسات وخطأ النسبة المئوية بين النظري والعملي.',
  fileName: 'mariam_lab_report.pdf', status: 'graded', score: 27,
  feedback: 'تحليل دقيق ومناقشة ممتازة لمصادر الخطأ.',
  submittedAt: now - 5 * DAY, gradedAt: now - 4 * DAY, gradedBy: teacherEng.id,
});
await addSubmission({
  assignmentId: a5.id, studentId: omar.id,
  content: 'سلّمت التقرير مبدئياً وانتظر تعليماتك حول تنسيق الجداول.',
  fileName: 'omar_lab.pdf', status: 'submitted', submittedAt: now - 4 * DAY,
});

// notifications ---------------------------------------------------------------
async function notifyUser(userId: number, titleAr: string, bodyAr: string, type: string, link = '') {
  await db.insert(notifications).values({ institutionId: chi.id, userId, titleAr, bodyAr, type, link });
}
await notifyUser(omar.id, 'تم تصحيح واجب: الواجب الأول', 'حصلت على 18 من 20 — راجع ملاحظات المدرس.', 'grade', '/app/grades');
await notifyUser(teacherCs.id, 'تسليم جديد بانتظار التصحيح', 'نور الهدى سامح سلّمت: الواجب الأول', 'submission', '/app/assignments');
await notifyUser(teacherCs.id, 'تسليم جديد بانتظار التصحيح', 'فريدة عماد سلّمت: مشروع المصفوفات', 'submission', '/app/assignments');
await notifyUser(omar.id, 'واجب جديد: الواجب الثاني', 'في كورس مقدمة البرمجة — الموعد النهائي بعد أيام.', 'assignment', '/app/assignments');
await notifyUser(parent.id, 'تحديث أكاديمي عن عمر حسان', 'تم تصحيح واجب مقدمة البرمجة: 18 من 20.', 'grade', '/app/grades');
await notifyUser(admin.id, 'أهلاً بك في CHILMS', 'تم تجهيز مؤسسة CHI بنجاح. ابدأ بإعداد الهيكل الأكاديمي والمستخدمين.', 'info', '/app/structure');

console.log('Seed complete — CHI Institute tenant created.');
console.log('Demo accounts (password: demo1234):');
console.log('  super@chilms.io        PLATFORM_SUPER_ADMIN');
console.log('  admin@chi.edu          INSTITUTION_ADMIN');
console.log('  manager@chi.edu        ACADEMIC_MANAGER');
console.log('  teacher.cs@chi.edu     TEACHER (CS)');
console.log('  teacher.eng@chi.edu    TEACHER (Engineering)');
console.log('  teacher.bis@chi.edu    TEACHER (Business)');
console.log('  ta@chi.edu             TEACHING_ASSISTANT');
console.log('  omar@chi.edu           STUDENT');
console.log('  parent@chi.edu         PARENT');
void admin; void manager;
