/**
 * Local Postgres smoke test (no Docker / no cloud needed).
 *
 * Boots an embedded Postgres (PGlite served over the wire protocol),
 * starts the API against it with a FRESH database, and exercises:
 * migrations-on-boot, auto-seed, logins (all key roles), dashboards,
 * assignment submit→grade, library + highlights, and the transaction
 * path (create book with chapters).
 *
 * Run: npm run test:pg   (workspace @chilms/api)
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PG_PORT = 54329;
const API_PORT = 4002;
const BASE = `http://127.0.0.1:${API_PORT}/api`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) failures++;
}

const pg = new PGlite();
const server = new PGLiteSocketServer({ db: pg, port: PG_PORT, host: '127.0.0.1' });
await server.start();
console.log(`[pg] embedded Postgres on :${PG_PORT}`);

const env = {
  ...process.env,
  DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${PG_PORT}/postgres`,
  PORT: String(API_PORT),
};
const apiCwd = fileURLToPath(new URL('..', import.meta.url));
const api = spawn('npx', ['tsx', 'src/index.ts'], { cwd: apiCwd, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
// Kill the whole process group so the tsx grandchild is not orphaned.
function killApi() {
  try { process.kill(-api.pid, 'SIGTERM'); } catch { /* already gone */ }
}
api.stdout.on('data', (d) => process.stdout.write('[api] ' + d));
api.stderr.on('data', (d) => process.stderr.write('[api!] ' + d));

let up = false;
for (let i = 0; i < 90 && !up; i++) {
  try {
    const r = await fetch(`${BASE}/health`);
    up = r.ok;
  } catch {}
  if (!up) await sleep(500);
}
check('api healthy (migrations run)', up);
if (!up) {
  killApi();
  await server.stop().catch(() => {});
  process.exit(1);
}

async function req(method, path, { token, tenant, body } = {}) {
  let r;
  try {
    r = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(tenant ? { 'x-institution-id': String(tenant) } : {}),
    },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    return { status: 0, data: { error: `fetch failed: ${e?.cause?.code || e?.message || e}` } };
  }
  const data = await r.json().catch(() => ({}));
  return { status: r.status, data };
}
const login = (email, slug) =>
  req('POST', '/auth/login', { body: { email, password: 'demo1234', ...(slug ? { institutionSlug: slug } : {}) } });

// 1) fresh DB: boot auto-migrations + auto-seed already ran
const pub = await req('GET', '/institutions/public');
check('public institutions (auto-seed on fresh DB)', pub.status === 200 && pub.data.some((i) => i.slug === 'chi'));

// 2) logins
const omar = await login('omar@chi.edu', 'chi');
check('student login', omar.status === 200 && omar.data.user?.role === 'STUDENT');
const teacher = await login('teacher.cs@chi.edu', 'chi');
check('teacher login', teacher.status === 200 && teacher.data.user?.role === 'TEACHER');
const parent = await login('parent@chi.edu', 'chi');
check('parent login', parent.status === 200 && parent.data.user?.role === 'PARENT');
const sup = await login('super@chilms.io');
check('super admin login (no slug)', sup.status === 200 && sup.data.user?.role === 'PLATFORM_SUPER_ADMIN');

const tStudent = omar.data.token;
const tTeacher = teacher.data.token;
const chiId = omar.data.institution?.id;

// 3) dashboards
const dStudent = await req('GET', '/dashboard/stats', { token: tStudent });
check('student dashboard', dStudent.status === 200 && JSON.stringify(dStudent.data).length > 50, `status=${dStudent.status} ${JSON.stringify(dStudent.data).slice(0, 200)}`);
const dParent = await req('GET', '/dashboard/stats', { token: parent.data.token });
check('parent dashboard has 1 linked child', dParent.status === 200 && Array.isArray(dParent.data.children) && dParent.data.children.length === 1, `status=${dParent.status} ${JSON.stringify(dParent.data).slice(0, 200)}`);
const dSuper = await req('GET', '/dashboard/stats', { token: sup.data.token, tenant: chiId });
check('super admin in-tenant dashboard', dSuper.status === 200, `status=${dSuper.status} ${JSON.stringify(dSuper.data).slice(0, 200)}`);

// 4) assignments: list -> submit -> grade
const list = await req('GET', '/assignments', { token: tStudent });
const a0 = list.data?.assignments?.[0] || list.data?.[0];
check('assignments list', list.status === 200 && !!a0, `count=${list.data?.assignments?.length ?? list.data?.length}`);
// deterministic write flow: teacher.cs creates an assignment in his own course,
// omar (enrolled) submits, teacher.cs grades it.
const tCourses = await req('GET', '/courses', { token: tTeacher });
const myCourse = tCourses.data?.courses?.[0] || tCourses.data?.[0];
let a0over = null;
if (myCourse) {
  const createdA = await req('POST', '/assignments', {
    token: tTeacher,
    body: { courseId: myCourse.id, titleAr: 'واجب اختبار Postgres', description: 'من سكربت الاختبار', dueAt: Date.now() + 7 * 24 * 3600 * 1000, maxScore: 20 },
  });
  a0over = createdA.data?.assignment || (createdA.data?.id ? createdA.data : null);
  check('teacher creates assignment', !!a0over, JSON.stringify(createdA.data).slice(0, 150));
}
if (a0over) a0.id = a0over.id;
if (a0) {
  const sub = await req('POST', `/assignments/${a0.id}/submissions`, {
    token: tStudent,
    body: { content: 'حل الواجب من اختبار Postgres المحلي', fileName: '' },
  });
  check('student submits assignment', sub.status === 200 || sub.status === 201, JSON.stringify(sub.data).slice(0, 120));
  const subId = sub.data?.submission?.id || sub.data?.id;
  if (subId) {
    const grade = await req('POST', `/assignments/${a0.id}/submissions/${subId}/grade`, {
      token: tTeacher,
      body: { score: 18, feedback: 'أحسنت' },
    });
    check('teacher grades submission', grade.status === 200, JSON.stringify(grade.data).slice(0, 120));
  } else check('teacher grades submission', false, 'no submission id returned: ' + JSON.stringify(sub.data).slice(0, 120));
}

// 5) library: books -> chapter -> highlight
const books = await req('GET', '/books', { token: tStudent });
const b0 = books.data?.books?.[0] || books.data?.[0];
check('books list', books.status === 200 && !!b0);
if (b0) {
  const det = await req('GET', `/books/${b0.id}`, { token: tStudent });
  const ch0 = det.data?.chapters?.[0];
  check('book detail with chapters', det.status === 200 && !!ch0, JSON.stringify(det.data).slice(0, 100));
  if (ch0) {
    const hl = await req('POST', '/highlights', {
      token: tStudent,
      body: { bookId: b0.id, chapterId: ch0.id, paragraphIndex: 0, startOffset: 0, endOffset: 5, text: 'بداية', color: '#fde047', note: 'ملاحظة اختبار' },
    });
    check('create highlight', hl.status === 200 || hl.status === 201, JSON.stringify(hl.data).slice(0, 120));
  }
}

// 6) transaction path: create book with chapters atomically
const nb = await req('POST', '/books', {
  token: tTeacher,
  body: {
    titleAr: 'كتاب اختبار Postgres',
    titleEn: '',
    author: 'فريق الاختبار',
    description: '',
    coverColor: '#7a1b3d',
    chapters: [{ titleAr: 'فصل تجريبي', paragraphs: ['فقرة أولى', 'فقرة ثانية'] }],
  },
});
check('create book with chapters (transaction)', nb.status === 200 || nb.status === 201, JSON.stringify(nb.data).slice(0, 150));
if (nb.data?.id) {
  const det2 = await req('GET', `/books/${nb.data.id}`, { token: tTeacher });
  check('transaction chapters persisted', det2.status === 200 && (det2.data?.chapters?.length || 0) === 1);
}

console.log(failures === 0 ? '\nALL PG SMOKE TESTS PASSED' : `\n${failures} FAILURE(S)`);
killApi();
await server.stop().catch(() => {});
await pg.close().catch(() => {});
process.exit(failures ? 1 : 0);
