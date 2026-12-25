import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./offline-network.mjs";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
});

function mockRequest({ method = "POST", body = {}, headers = {}, query = {} } = {}) {
  const res = {
    code: 200,
    headers: {},
    body: null,
    text: null,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.text = value; return this; },
  };
  return {
    req: {
      method,
      body,
      query,
      headers: { host: "www.arthic.tech", "x-forwarded-for": "203.0.113.30", ...headers },
    },
    res,
  };
}

const savedEnv = {
  resend: process.env.RESEND_API_KEY,
  studyFrom: process.env.STUDY_EMAIL_FROM,
  signinFrom: process.env.SIGNIN_EMAIL_FROM,
  cron: process.env.CRON_SECRET,
  db: process.env.POSTGRES_URL,
};

function setEnv(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

try {
  setEnv("RESEND_API_KEY", undefined);
  setEnv("STUDY_EMAIL_FROM", undefined);
  setEnv("SIGNIN_EMAIL_FROM", undefined);
  setEnv("CRON_SECRET", undefined);
  setEnv("POSTGRES_URL", undefined);

  const {
    parseStudyEmailBody,
    studyCountdownLine,
    formatStudyEmailDate,
    studyEmailResendConfig,
    studyEmailConfigured,
    studyEmailRedirect,
    buildStudyPlanEmail,
    buildStudyProgressEmail,
    buildProgressBackupEmail,
    buildDailyNudgeEmail,
    buildUnsubscribePage,
  } = await server.ssrLoadModule("/api/_study-email.ts");
  const { parseProgressBackupBody } = await server.ssrLoadModule("/api/_progress-backup.ts");
  const subscribe = (await server.ssrLoadModule("/api/subscribe.ts")).default;

  // Countdown and date wording.
  const now = Date.UTC(2026, 11, 24, 12);
  assert.equal(studyCountdownLine("2027-01-23", now), "30 days left");
  assert.equal(studyCountdownLine("2026-12-25", now), "1 day left");
  assert.equal(studyCountdownLine("2026-12-24", now), "Exam is today");
  assert.equal(studyCountdownLine("2026-12-20", now), "Exam date has passed");
  assert.equal(studyCountdownLine(null, now), "");
  assert.equal(formatStudyEmailDate("2027-01-23"), "23 Jan 2027");

  // Sender configuration: Resend key plus a from address, never partial.
  assert.equal(studyEmailResendConfig(), null);
  assert.equal(studyEmailConfigured(), false);
  process.env.RESEND_API_KEY = "re_test_key";
  assert.equal(studyEmailResendConfig(), null);
  process.env.STUDY_EMAIL_FROM = "Arthic <study@arthic.tech>";
  assert.deepEqual(studyEmailResendConfig(), { apiKey: "re_test_key", from: "Arthic <study@arthic.tech>" });
  delete process.env.STUDY_EMAIL_FROM;
  process.env.SIGNIN_EMAIL_FROM = "Arthic <no-reply@auth.arthic.tech>";
  assert.equal(studyEmailConfigured(), true);
  assert.equal(studyEmailResendConfig().from, "Arthic <no-reply@auth.arthic.tech>");
  assert.equal(studyEmailRedirect("www.arthic.tech"), "https://www.arthic.tech");
  assert.equal(studyEmailRedirect("localhost:4173"), "http://localhost:4173");
  assert.equal(studyEmailRedirect("bad host!"), "https://www.arthic.tech");

  // Plan request: cleaned fields, escaped text and an unsubscribe link.
  const parsedPlan = parseStudyEmailBody({
    action: "plan",
    email: "  Student@Example.COM ",
    exam: "net",
    examDate: "2027-01-23",
    dailyNudge: true,
    weakTopics: ["<b>Algebra</b>", "Physics", "Algebra"],
    dueCount: 2,
    seenCount: 40,
    wrongCount: 3,
  });
  assert.equal(parsedPlan.ok, true);
  assert.equal(parsedPlan.value.email, "student@example.com");
  assert.equal(parsedPlan.value.exam, "NET");
  assert.equal(parsedPlan.value.examDate, "2027-01-23");
  assert.equal(parsedPlan.value.dailyNudge, true);
  assert.deepEqual(parsedPlan.value.weakTopics, ["<b>Algebra</b>", "Physics", "Algebra"]);

  for (const bad of [
    { action: "other", email: "student@example.com", exam: "LCAT" },
    { action: "plan", email: "not-an-email", exam: "LCAT" },
    { action: "plan", email: "student@example.com", exam: "ECAT" },
    { action: "plan", email: "student@example.com", exam: "LCAT", examDate: "2027-02-30" },
  ]) {
    assert.equal(parseStudyEmailBody(bad).ok, false, JSON.stringify(bad));
  }

  const token = "11111111-2222-4333-8444-555555555555";
  const planEmail = buildStudyPlanEmail(parsedPlan.value, "https://www.arthic.tech", token, now);
  assert.match(planEmail.subject, /NUST NET study plan · 30 days left/);
  assert.match(planEmail.html, /NUST NET/);
  assert.match(planEmail.html, /&lt;b&gt;Algebra&lt;\/b&gt;/);
  assert.ok(!planEmail.html.includes("<b>Algebra</b>"), "user text is escaped");
  assert.match(planEmail.html, /plan\.html\?exam=NET/);
  assert.match(planEmail.html, /Review 2 questions due now/);
  assert.match(planEmail.html, /daily countdown until your exam/);
  assert.match(planEmail.text, /Unsubscribe from study emails: https:\/\/www\.arthic\.tech\/api\/subscribe\?action=unsubscribe&token=/);
  assert.ok(planEmail.text.includes(token));
  assert.equal(planEmail.tag, "study-plan");

  // Without an exam date the plan email asks for one and still links to the plan.
  const noDate = parseStudyEmailBody({ action: "plan", email: "student@example.com", exam: "LCAT", dailyNudge: false });
  const noDateEmail = buildStudyPlanEmail(noDate.value, "https://www.arthic.tech", token, now);
  assert.match(noDateEmail.subject, /^Your LCAT study plan$/);
  assert.match(noDateEmail.html, /Add your exam date/);
  assert.match(noDateEmail.html, /updates list/);

  // Progress summary: server works out accuracy and lists weak subjects.
  const parsedProgress = parseStudyEmailBody({
    action: "progress",
    email: "student@example.com",
    exam: "LCAT",
    examDate: "2027-01-23",
    dailyNudge: true,
    progress: {
      answered: 20,
      correct: 14,
      mocksFinished: 2,
      weakSubjects: [{ label: "Mathematics", accuracy: 50 }, { label: "Physics", accuracy: 70 }],
      latestMock: { correct: 7, total: 10, kind: "Timed mock" },
    },
  });
  assert.equal(parsedProgress.ok, true);
  assert.equal(parsedProgress.value.progress.correct, 14);
  const progressEmail = buildStudyProgressEmail(parsedProgress.value, "https://www.arthic.tech", token, now);
  assert.match(progressEmail.html, /70% accuracy/);
  assert.match(progressEmail.html, /Latest timed mock: 7 \/ 10/);
  assert.match(progressEmail.html, /Weakest subjects: Mathematics 50%, Physics 70%/);
  assert.match(progressEmail.html, /practice\.html\?exam=LCAT&amp;type=READINESS/);
  assert.match(progressEmail.text, /practice\.html\?exam=LCAT&type=READINESS/);
  assert.match(progressEmail.subject, /LCAT progress summary · 30 days left/);

  // Progress numbers cannot exceed what was answered.
  const oddProgress = parseStudyEmailBody({
    action: "progress",
    email: "student@example.com",
    exam: "CSS",
    progress: { answered: 5, correct: 99, mocksFinished: -4, latestMock: { correct: 50, total: 10, kind: "Other" } },
  });
  assert.equal(oddProgress.value.progress.correct, 5);
  assert.equal(oddProgress.value.progress.mocksFinished, 0);
  assert.equal(oddProgress.value.progress.latestMock.total, 10);
  assert.equal(oddProgress.value.progress.latestMock.correct, 10);
  assert.equal(oddProgress.value.progress.latestMock.kind, "Mock");

  // Progress backup email: restore link and code, with no list subscription.
  const backupPayload = {
    progress: JSON.stringify({ seen: { "lcat-math-1": "LCAT" }, wrong: {}, review: {}, examDates: {}, updatedAt: now }),
    history: JSON.stringify({ topics: { "LCAT::MATH::Percentages": { examCode: "LCAT", subjectCode: "MATH", topic: "Percentages", answered: 1, correct: 0, timeMs: 0, timedAnswers: 0 } }, mocks: [], updatedAt: now }),
  };
  const backupRawCode = "ARTHIC1." + Buffer.from(JSON.stringify(backupPayload)).toString("base64url");
  const parsedBackup = parseProgressBackupBody({ email: " Student@Example.com ", code: backupRawCode });
  assert.equal(parsedBackup.ok, true);
  assert.equal(parsedBackup.value.email, "student@example.com");
  assert.equal(parsedBackup.value.code.startsWith("ARTHIC1."), true);
  const backupEmail = buildProgressBackupEmail(parsedBackup.value.code, "https://www.arthic.tech");
  assert.match(backupEmail.subject, /progress backup/);
  assert.match(backupEmail.html, /progress\.html#restore=ARTHIC1\./);
  assert.match(backupEmail.html, /Backup code/);
  assert.match(backupEmail.text, /Restore my progress: https:\/\/www\.arthic\.tech\/progress\.html#restore=ARTHIC1\./);
  assert.ok(!backupEmail.html.includes("Unsubscribe from study emails"), "backup email does not carry a list unsubscribe");
  assert.equal(backupEmail.tag, "progress-backup");
  for (const bad of [
    { email: "not-an-email", code: backupRawCode },
    { email: "student@example.com" },
    { email: "student@example.com", code: "ARTHIC1.bm90LWpzb24=" },
    { email: "student@example.com", code: "ARTHIC1." + Buffer.from(JSON.stringify({ progress: "{}", history: null })).toString("base64url") },
    { email: "student@example.com", code: "ARTHIC1." + Buffer.from(JSON.stringify({ progress: backupPayload.progress, history: null })).toString("base64url") + "!" },
  ]) {
    assert.equal(parseProgressBackupBody(bad).ok, false, JSON.stringify(bad));
  }

  // Daily nudge: a short countdown with plan link and unsubscribe link.
  const nudgeNow = Date.UTC(2027, 8, 15, 12);
  const nudge = buildDailyNudgeEmail({
    exam: "MDCAT",
    examDate: "2027-09-20",
    baseUrl: "https://www.arthic.tech",
    token,
  }, nudgeNow);
  assert.match(nudge.subject, /^5 days left until MDCAT/);
  assert.match(nudge.html, /5 days left until your MDCAT exam on 20 Sep 2027/);
  assert.match(nudge.html, /plan\.html\?exam=MDCAT/);
  assert.match(nudge.html, /action=unsubscribe&amp;token=/);
  assert.match(nudge.text, /Unsubscribe from study emails:/);

  const examDayNudge = buildDailyNudgeEmail({
    exam: "NET",
    examDate: "2027-01-23",
    baseUrl: "https://www.arthic.tech",
    token,
  }, Date.UTC(2027, 0, 23, 6));
  assert.match(examDayNudge.subject, /^Exam is today until NUST NET/);
  assert.match(examDayNudge.html, /Keep today light/);

  assert.match(buildUnsubscribePage("https://www.arthic.tech"), /You are unsubscribed/);

  // Handler guards without a database: storage is reported plainly, bad
  // tokens are refused and the daily job needs the cron secret.
  const planAttempt = mockRequest({
    body: { action: "plan", email: "student@example.com", exam: "LCAT", dailyNudge: true },
  });
  await subscribe(planAttempt.req, planAttempt.res);
  assert.equal(planAttempt.res.code, 503);
  assert.match(String(planAttempt.res.body.error), /storage/i);

  setEnv("RESEND_API_KEY", undefined);
  setEnv("SIGNIN_EMAIL_FROM", undefined);
  const backupAttempt = mockRequest({
    body: { action: "backup", email: "student@example.com", code: backupRawCode },
  });
  await subscribe(backupAttempt.req, backupAttempt.res);
  assert.equal(backupAttempt.res.code, 503);
  assert.match(String(backupAttempt.res.body.error), /not set up/i);

  const badBackup = mockRequest({ body: { action: "backup", email: "student@example.com", code: "bad" } });
  await subscribe(badBackup.req, badBackup.res);
  assert.equal(badBackup.res.code, 400);

  const badToken = mockRequest({ method: "GET", query: { action: "unsubscribe", token: "not-a-token" } });
  await subscribe(badToken.req, badToken.res);
  assert.equal(badToken.res.code, 400);

  const goodToken = mockRequest({ method: "GET", query: { action: "unsubscribe", token } });
  await subscribe(goodToken.req, goodToken.res);
  assert.equal(goodToken.res.code, 503);

  const noSecret = mockRequest({ method: "GET", query: { action: "daily" } });
  await subscribe(noSecret.req, noSecret.res);
  assert.equal(noSecret.res.code, 503);
  assert.match(String(noSecret.res.body.error), /not configured/i);

  process.env.CRON_SECRET = "cron-test-secret";
  const wrongSecret = mockRequest({ method: "GET", query: { action: "daily" }, headers: { authorization: "Bearer wrong" } });
  await subscribe(wrongSecret.req, wrongSecret.res);
  assert.equal(wrongSecret.res.code, 401);

  const rightSecret = mockRequest({ method: "GET", query: { action: "daily" }, headers: { authorization: "Bearer cron-test-secret" } });
  await subscribe(rightSecret.req, rightSecret.res);
  assert.equal(rightSecret.res.code, 503);
  assert.match(String(rightSecret.res.body.error), /storage/i);

  const otherMethod = mockRequest({ method: "PUT" });
  await subscribe(otherMethod.req, otherMethod.res);
  assert.equal(otherMethod.res.code, 405);
  assert.equal(otherMethod.res.headers.Allow, "GET, POST");

  const unknownGet = mockRequest({ method: "GET" });
  await subscribe(unknownGet.req, unknownGet.res);
  assert.equal(unknownGet.res.code, 405);
  assert.equal(unknownGet.res.headers.Allow, "POST");

  console.log("Study email tests passed:");
  console.log("- plan, progress and daily emails include the countdown and an unsubscribe link");
  console.log("- progress backup emails include a restore link and code without a list subscription");
  console.log("- user-supplied text is escaped and progress numbers are cleaned");
  console.log("- email requests report missing storage and the daily job requires the cron secret");
} finally {
  setEnv("RESEND_API_KEY", savedEnv.resend);
  setEnv("STUDY_EMAIL_FROM", savedEnv.studyFrom);
  setEnv("SIGNIN_EMAIL_FROM", savedEnv.signinFrom);
  setEnv("CRON_SECRET", savedEnv.cron);
  setEnv("POSTGRES_URL", savedEnv.db);
  await server.close();
}
