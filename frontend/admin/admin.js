(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  // Kept in memory only: the page is served behind HTTP Basic auth, so the
  // browser already holds the credentials for this origin. A copy in
  // sessionStorage would outlive the tab's need for it and be readable by
  // any injected script.
  let auth = "";
  let questions = [], students = [], selected = null, busy = false, dirty = false;

  async function api(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...(auth ? { Authorization: auth } : {}), ...(options.headers || {}) },
    });
    if (response.status === 401) throw new Error("UNAUTHORIZED");
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `request failed (${response.status})`);
    return data;
  }

  function login(message = "") {
    auth = "";
    $("loginView").hidden = false; $("appView").hidden = true; $("loginError").textContent = message;
  }
  function showApp() {
    $("loginView").hidden = true; $("appView").hidden = false;
    loadSubscribers(); loadQuestions(); loadReports(); loadStudents(); loadStatus();
  }
  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    auth = "Basic " + btoa(`${$("loginUser").value.trim()}:${$("loginPass").value}`);
    try {
      await api("/api/subscribers");
      $("loginPass").value = ""; showApp();
    } catch { login("Could not sign in. Check the credentials and database configuration."); }
  });
  $("signOutBtn").addEventListener("click", () => login());

  let emails = [];
  async function loadSubscribers() {
    try {
      const items = await api("/api/subscribers");
      emails = items.map((item) => item.email);
      $("subCount").textContent = String(items.length);
      $("subList").replaceChildren();
      items.forEach((item) => {
        const li = document.createElement("li"), email = document.createElement("span"), date = document.createElement("span");
        const details = [item.exam, item.exam_date].filter(Boolean).join(" · ");
        email.textContent = item.email + (details ? " (" + details + ")" : "");
        date.textContent = item.created_at; li.append(email, date); $("subList").append(li);
      });
    } catch (error) { if (error.message === "UNAUTHORIZED") login("Session expired. Sign in again."); else $("subList").textContent = error.message; }
  }
  $("exportBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(emails.join(", ")); $("exportStatus").textContent = `copied ${emails.length} emails.`; }
    catch { $("exportStatus").textContent = "clipboard unavailable."; }
  });

  const fields = { examCode:"qExam", subjectCode:"qSubject", topic:"qTopic", prompt:"qPrompt", instruction:"qInstruction", sourceKind:"qSource", sourceNote:"qSourceNote", difficulty:"qDifficulty", examYear:"qExamYear", examMonth:"qExamMonth", examSession:"qExamSession", explanation:"qExplanation", takeaway:"qTakeaway" };
  const list = $("questionList");
  const message = (text, error = false) => { $("questionStatus").textContent = text; $("questionStatus").dataset.error = String(error); };
  const options = () => $("qOptions").value.split("\n").map((line) => {
    const m = /^\s*([A-F])\s*[|:]\s*(.+?)\s*$/.exec(line);
    return m ? { key:m[1], text:m[2] } : null;
  }).filter(Boolean);
  const payload = () => {
    const data = Object.fromEntries(Object.entries(fields).map(([key,id]) => [key, $(id).value]));
    return {
      ...data,
      examYear: data.examYear ? Number(data.examYear) : null,
      examMonth: data.examMonth ? Number(data.examMonth) : null,
      examSession: data.examSession || null,
      options: options(),
      answerKey: $("qAnswer").value,
    };
  };

  function renderList() {
    $("questionCount").textContent = String(questions.length); list.replaceChildren();
    const filter = $("questionFilter").value;
    const shown = questions.filter((q) => filter === "draft" ? !q.is_published && !q.is_archived :
      filter === "published" ? q.is_published && !q.is_archived :
      filter === "archived" ? q.is_archived : true);
    if (!shown.length) { const p=document.createElement("p"); p.className="empty-state"; p.textContent="No questions in this view yet."; list.append(p); return; }
    shown.forEach((q) => {
      const button=document.createElement("button"), title=document.createElement("strong"), prompt=document.createElement("span"), meta=document.createElement("small");
      button.type="button"; button.className="question-list__item"+(selected?.id===q.id?" is-selected":"");
      title.textContent=q.topic; prompt.textContent=q.prompt;
      const monthNames = ["January","February","March","April","May","June","July","August","September","October","November","December"];
      const provenance = q.source_kind === "past-paper" && q.exam_year && q.exam_month
        ? `${monthNames[q.exam_month - 1]} ${q.exam_year}`
        : "original / licensed";
      meta.textContent=`${q.exam_code} · ${q.subject_code} · ${q.difficulty || "STANDARD"} · ${provenance} · ${q.is_archived?"archived":q.is_published?"published":"draft"}`;
      button.append(title,prompt,meta); button.addEventListener("click",()=>edit(q)); list.append(button);
    });
  }

  function edit(q) {
    selected=q; dirty=false; $("questionForm").reset();
    if(q) {
      Object.entries(fields).forEach(([key,id]) => {
        const snake=key.replace(/[A-Z]/g,(letter)=>"_"+letter.toLowerCase());
        $(id).value=q[key]??q[snake]??"";
      });
      $("qAnswer").value=q.answer_key||"A";
      $("qOptions").value=(q.options||[]).map((o)=>`${o.key} | ${o.text}`).join("\n");
      $("editorMode").textContent=q.is_archived?"ARCHIVED":q.is_published?"PUBLISHED":"DRAFT";
      $("editorTitle").textContent=q.topic; $("editorVersion").textContent="v"+q.version;
    } else {
      $("qSubject").value="BIO"; $("qInstruction").value="Choose one answer.";
      $("editorMode").textContent="NEW DRAFT"; $("editorTitle").textContent="Create a question"; $("editorVersion").textContent="";
    }
    $("questionPreview").hidden=true; message("");
    updatePaperDateVisibility();
    $("saveQuestionBtn").disabled=Boolean(q?.is_archived);
    $("publishQuestionBtn").disabled=!q||q.is_archived;
    $("unpublishQuestionBtn").disabled=!q||!q.is_published;
    $("archiveQuestionBtn").disabled=!q||q.is_archived;
    renderList();
  }

  async function loadQuestions() {
    try {
      const result=await api("/api/admin/questions"); questions=result.questions||[];
      if(selected) selected=questions.find((q)=>q.id===selected.id)||null;
      renderList();
      if(selected) edit(selected); else if(questions.length) edit(questions[0]);
    } catch(error) {
      if(error.message==="UNAUTHORIZED") login("Session expired. Sign in again.");
      else list.textContent=error.message;
    }
  }

  function updatePaperDateVisibility() {
    const isPastPaper = $("qSource").value === "past-paper";
    $("paperDateFields").hidden = !isPastPaper;
    $("qExamYear").required = isPastPaper;
    $("qExamMonth").required = isPastPaper;
  }

  $("qSource").addEventListener("change", updatePaperDateVisibility);

  function setBusy(value) {
    busy = value;
    $("saveQuestionBtn").disabled = value || Boolean(selected?.is_archived);
    $("publishQuestionBtn").disabled = value || !selected || Boolean(selected.is_archived) || dirty;
    $("unpublishQuestionBtn").disabled = value || !selected || !selected.is_published || dirty;
    $("archiveQuestionBtn").disabled = value || !selected || Boolean(selected.is_archived) || dirty;
    $("newQuestionBtn").disabled = value;
  }
  async function save(event) {
    event?.preventDefault(); if(busy) return;
    setBusy(true);
    try {
      const data=payload();
      const result=selected
        ? await api("/api/admin/questions",{method:"PATCH",body:JSON.stringify({...data,id:selected.id,action:"save",expectedVersion:selected.version})})
        : await api("/api/admin/questions",{method:"POST",body:JSON.stringify(data)});
      selected=result.question; dirty=false; await loadQuestions();
      if(selected) edit(selected);
      message("Saved as a draft. Publish when ready.");
    } catch(error) {
      if(error.message==="UNAUTHORIZED") login("Session expired. Sign in again.");
      else message(error.message,true);
    } finally { setBusy(false); }
  }
  async function action(type) {
    if(!selected||busy) return;
    if(dirty) return message("Save or discard your edits before changing publication status.",true);
    if(type==="archive"&&!window.confirm("Archive this question? It will disappear from the published feed.")) return;
    setBusy(true);
    try {
      await api("/api/admin/questions",{method:"PATCH",body:JSON.stringify({id:selected.id,action:type})});
      selected=null; await loadQuestions();
      message(type==="publish"?"Question published.":type==="unpublish"?"Question returned to drafts.":"Question archived.");
    } catch(error) {
      if(error.message==="UNAUTHORIZED") login("Session expired. Sign in again.");
      else message(error.message,true);
    } finally { setBusy(false); }
  }
  function preview() {
    const q=payload();
    const level = q.difficulty === "CHALLENGING" ? "Challenging" : q.difficulty === "EASY" ? "Easy" : "Standard";
    const source = q.sourceKind === "past-paper" && q.examYear && q.examMonth
      ? `${q.examYear}-${String(q.examMonth).padStart(2,"0")} · ${q.sourceNote}`
      : q.sourceNote || "Original Arthic practice · not an official past paper";
    $("previewTopic").textContent=`${q.examCode} · ${q.subjectCode} · ${level} · ${source}`;
    $("previewPrompt").textContent=q.prompt; $("previewInstruction").textContent=q.instruction;
    $("previewOptions").replaceChildren();
    q.options.forEach((o)=>{const li=document.createElement("li");li.textContent=o.text;if(o.key===q.answerKey)li.dataset.correct="true";$("previewOptions").append(li);});
    $("previewAnswer").textContent="Correct option: "+q.answerKey;
    $("previewExplanation").textContent=q.explanation; $("previewTakeaway").textContent=q.takeaway;
    $("questionPreview").hidden=false;
  }

  let reports = [];
  const REPORT_REASONS = { "wrong-answer": "Wrong answer", "unclear-explanation": "Unclear explanation" };
  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const formatReportDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value || "") : date.toLocaleString();
  };
  function renderReports() {
    const list = $("reportList");
    list.replaceChildren();
    if (!reports.length) { list.append(make("p", "empty-state", "No reports in this view yet.")); return; }
    reports.forEach((report) => {
      const card = make("article", "report-card");
      const head = make("div", "report-card__head");
      head.append(make("strong", "report-card__reason", REPORT_REASONS[report.reason] || report.reason));
      head.append(make("span", "report-card__status" + (report.status === "open" ? " is-open" : ""), report.status));
      if (report.sameQuestionReports > 1) {
        head.append(make("span", "report-card__count", report.sameQuestionReports + " reports for this question"));
      }
      card.append(head);
      card.append(make("p", "report-card__meta",
        [report.examCode, report.subjectCode, report.topic, report.questionId].filter(Boolean).join(" · ")));
      card.append(make("p", "report-card__prompt", report.question.prompt));
      if (report.question.options.length) {
        const options = make("ul", "report-card__options");
        report.question.options.forEach((option) => {
          const correct = option.key === report.question.answer;
          options.append(make("li", correct ? "is-correct" : "", option.key + ". " + option.text + (correct ? "  ✓ correct" : "")));
        });
        card.append(options);
      }
      if (report.question.explanation) {
        card.append(make("p", "report-card__explanation", "Explanation: " + report.question.explanation));
      }
      if (report.question.takeaway) {
        card.append(make("p", "report-card__explanation", "Takeaway: " + report.question.takeaway));
      }
      if (report.note) card.append(make("p", "report-card__note", "Student note: " + report.note));
      const foot = make("div", "report-card__foot");
      foot.append(make("span", "report-card__date", "Reported " + formatReportDate(report.createdAt)));
      const toggle = make("button", "report-card__action", report.status === "open" ? "mark reviewed" : "reopen");
      toggle.type = "button";
      toggle.addEventListener("click", () => { void updateReportStatus(report, report.status === "open" ? "resolved" : "open"); });
      foot.append(toggle);
      card.append(foot);
      list.append(card);
    });
  }
  async function updateReportStatus(report, status) {
    try {
      await api("/api/admin/reports", { method: "PATCH", body: JSON.stringify({ id: report.id, status }) });
      await loadReports();
      $("reportStatus").textContent = status === "resolved" ? "Report marked reviewed." : "Report reopened.";
    } catch (error) {
      if (error.message === "UNAUTHORIZED") login("Session expired. Sign in again.");
      else $("reportStatus").textContent = error.message;
    }
  }
  async function loadReports() {
    try {
      const status = $("reportFilter") ? $("reportFilter").value : "open";
      const result = await api("/api/admin/reports?status=" + encodeURIComponent(status));
      reports = result.reports || [];
      const open = Number(result.counts && result.counts.open || 0);
      $("reportOpenCount").textContent = String(open);
      $("reportTabCount").textContent = open ? "(" + open + ")" : "";
      $("reportStatus").textContent = "";
      renderReports();
    } catch (error) {
      if (error.message === "UNAUTHORIZED") login("Session expired. Sign in again.");
      else if ($("reportStatus")) $("reportStatus").textContent = error.message;
    }
  }
  $("reportFilter").addEventListener("change", loadReports);
  $("refreshReportsBtn").addEventListener("click", loadReports);

  const SENDER_LABELS = { resend: "Resend", "supabase-default": "Supabase default mailer", none: "Not configured" };
  async function loadStatus() {
    const message = $("statusMessage"), box = $("statusBox");
    if (!message || !box) return;
    message.textContent = "Checking sign-in email settings…";
    message.dataset.error = "false";
    try {
      const result = await api("/api/admin/page?view=signin-email");
      const status = result.signinEmail || {};
      $("activeSender").textContent = SENDER_LABELS[status.activeSender] || "Unknown";
      const settings = status.resend?.settingsPresent || {};
      const list = $("resendSettings");
      list.replaceChildren();
      [
        ["RESEND_API_KEY", "Resend API key"],
        ["SUPABASE_SECRET_KEY", "Supabase secret key"],
        ["SIGNIN_EMAIL_FROM", "Sign-in sender address"],
      ].forEach(([key, label]) => {
        const present = Boolean(settings[key]);
        const item = make("li");
        item.append(make("span", "", label), make("span", "", present ? "present" : "missing"));
        list.append(item);
      });
      const ready = Boolean(status.resend?.allPresent);
      message.textContent = ready
        ? (status.activeSender === "resend"
            ? "Resend is active."
            : "All Resend settings are present, but the active sender is " + (SENDER_LABELS[status.activeSender] || "unknown") + ".")
        : "Resend is not ready. Missing settings are marked below.";
      box.hidden = false;
    } catch (error) {
      box.hidden = true;
      if (error.message === "UNAUTHORIZED") login("Session expired. Sign in again.");
      else { message.textContent = error.message; message.dataset.error = "true"; }
    }
  }
  $("refreshStatusBtn").addEventListener("click", loadStatus);

  const formatStudentDay = (value) => {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  };
  function renderStudents() {
    const list = $("studentList");
    if (!list) return;
    list.replaceChildren();
    if (!students.length) { list.append(make("p", "empty-state", "No student accounts yet. An account appears after a signed-in student saves progress.")); return; }
    students.forEach((student) => {
      const row = make("li", "student-row");
      const info = make("div", "student-row__info");
      info.append(make("strong", "", student.email));
      const meta = [
        student.displayName,
        "joined " + formatStudentDay(student.createdAt),
        student.paidUntil ? "paid until " + formatStudentDay(student.paidUntil) : "no plan",
      ].filter(Boolean).join(" · ");
      info.append(make("span", "student-row__meta", meta));
      const state = student.disabledAt ? "disabled" : student.active ? "active" : student.paidUntil ? "expired" : "no plan";
      const badge = make("span", "student-row__status" + (student.active ? " is-active" : ""), state);
      const actions = make("div", "student-row__actions");
      const add = make("button", "button--accent", "add 30 days");
      add.type = "button";
      add.addEventListener("click", () => { void updateStudent(student.id, "activate"); });
      const clear = make("button", "button--danger", "clear access");
      clear.type = "button";
      clear.disabled = !student.paidUntil;
      clear.addEventListener("click", () => {
        if (window.confirm("Clear plan access for " + student.email + "?")) void updateStudent(student.id, "deactivate");
      });
      actions.append(add, clear);
      row.append(info, badge, actions);
      list.append(row);
    });
  }
  async function updateStudent(id, action) {
    const status = $("studentsStatus");
    try {
      await api("/api/admin/student-schema", { method: "PATCH", body: JSON.stringify({ id, action }) });
      await loadStudents();
      if (status) { status.textContent = action === "activate" ? "30 days added." : "Access cleared."; status.dataset.error = "false"; }
    } catch (error) {
      if (error.message === "UNAUTHORIZED") login("Session expired. Sign in again.");
      else if (status) { status.textContent = error.message; status.dataset.error = "true"; }
    }
  }
  async function loadStudents() {
    const status = $("studentsStatus"), list = $("studentList");
    if (!status || !list) return;
    status.textContent = "Loading students…"; status.dataset.error = "false";
    try {
      const result = await api("/api/admin/student-schema");
      students = result.students || [];
      $("studentCount").textContent = String(students.length);
      renderStudents();
      status.textContent = "";
    } catch (error) {
      if (error.message === "UNAUTHORIZED") login("Session expired. Sign in again.");
      else { status.textContent = error.message; status.dataset.error = "true"; }
    }
  }
  $("refreshStudentsBtn").addEventListener("click", loadStudents);

  document.querySelectorAll("[data-tab]").forEach((button)=>button.addEventListener("click",()=>{
    document.querySelectorAll("[data-tab]").forEach((item)=>item.classList.toggle("is-active",item===button));
    ["subscribers", "questions", "reports", "students", "status"].forEach((tab)=>$(tab+"Panel").classList.toggle("is-active", button.dataset.tab===tab));
    if(button.dataset.tab==="questions")loadQuestions();
    if(button.dataset.tab==="reports")loadReports();
    if(button.dataset.tab==="students")loadStudents();
    if(button.dataset.tab==="status")loadStatus();
  }));
  $("questionFilter").addEventListener("change",renderList);
  $("newQuestionBtn").addEventListener("click",()=>edit(null));
  $("questionForm").addEventListener("input",()=>{dirty=true;$("publishQuestionBtn").disabled=true;$("unpublishQuestionBtn").disabled=true;$("archiveQuestionBtn").disabled=true;});
  $("questionForm").addEventListener("submit",save);
  $("previewQuestionBtn").addEventListener("click",preview);
  $("closePreviewBtn").addEventListener("click",()=>{$("questionPreview").hidden=true;});
  $("publishQuestionBtn").addEventListener("click",()=>action("publish"));
  $("unpublishQuestionBtn").addEventListener("click",()=>action("unpublish"));
  $("archiveQuestionBtn").addEventListener("click",()=>action("archive"));
  showApp();
})();
