(() => {
  const LETTERS = ["A", "B", "C", "D", "E", "F"];
  const STORAGE_KEY = "onthi_hub_state_v1";

  // Global Subject Registry
  const subjects = [];
  window.registerQuizSubject = function (subjectObj) {
    if (!subjectObj || !subjectObj.id || !Array.isArray(subjectObj.questions)) return;
    if (!subjects.some((s) => s.id === subjectObj.id)) {
      subjects.push(subjectObj);
    }
  };

  // Persistent user stats (mistakes, best scores, theme, sound)
  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
        theme: "light",
        sound: true,
        mistakes: {},
        bestScores: {},
      };
    } catch {
      return { theme: "light", sound: true, mistakes: {}, bestScores: {} };
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {}
  }

  const prefs = loadPrefs();

  // Web Audio API subtle feedback sounds (100% offline)
  let audioCtx = null;
  function playTone(type) {
    if (!prefs.sound) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const now = audioCtx.currentTime;
      if (type === "correct") {
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.setValueAtTime(180, now + 0.09);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch {}
  }

  // Utilities
  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function arraysEqualSorted(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    const sa = [...a].sort((x, y) => x - y);
    const sb = [...b].sort((x, y) => x - y);
    return sa.every((v, i) => v === sb[i]);
  }

  // App State
  let currentSubject = null;
  let session = null;
  let timerInterval = null;

  const appEl = document.getElementById("app");

  // Load all subject scripts listed in data/subjects-index.js
  function loadSubjectScripts() {
    const files = Array.isArray(window.QUIZ_SUBJECT_FILES) ? window.QUIZ_SUBJECT_FILES : [];
    const promises = files.map(
      (src) =>
        new Promise((resolve) => {
          const s = document.createElement("script");
          s.src = src;
          s.onload = () => resolve(true);
          s.onerror = () => {
            console.warn("Không thể tải file môn học:", src);
            resolve(false);
          };
          document.body.appendChild(s);
        })
    );
    return Promise.all(promises);
  }

  function stopTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function recordMistake(subjectId, qId, isCorrect) {
    if (!prefs.mistakes[subjectId]) prefs.mistakes[subjectId] = [];
    const list = prefs.mistakes[subjectId];
    const idx = list.indexOf(qId);
    if (!isCorrect && idx === -1) {
      list.push(qId);
      savePrefs();
    } else if (isCorrect && idx !== -1) {
      list.splice(idx, 1);
      savePrefs();
    }
  }

  // =====================================================
  // VIEW 1: HOME (MULTI-SUBJECT HUB)
  // =====================================================
  function renderHome() {
    stopTimer();
    currentSubject = null;
    session = null;

    const totalQ = subjects.reduce((acc, s) => acc + s.questions.length, 0);

    const cardsHtml = subjects
      .map((s) => {
        const chapters = [...new Set(s.questions.map((q) => q.chapter))];
        const wrongCount = (prefs.mistakes[s.id] || []).length;
        const best = prefs.bestScores[s.id];
        return `
          <div class="subject-card" style="--card-accent: ${esc(s.color || "#4f46e5")}" data-subject-id="${esc(s.id)}">
            <div class="subject-card-top">
              <div class="subject-icon">${esc(s.icon || "📘")}</div>
              <span class="badge">${esc(s.code || s.id.toUpperCase())}</span>
            </div>
            <div class="subject-title">${esc(s.title)}</div>
            <div class="subject-sub">${esc(s.subtitle || "")}</div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <span class="badge badge-success">📝 ${s.questions.length} câu</span>
              <span class="badge">📚 ${chapters.length} bài/chương</span>
              ${wrongCount > 0 ? `<span class="badge badge-danger">⚠️ ${wrongCount} câu hay sai</span>` : ""}
            </div>
            <div class="subject-meta">
              <span>${best !== undefined ? `🏆 Cao nhất: <b>${best}/10</b>` : "Chưa thi thử"}</span>
              <span>Cập nhật: ${esc(s.updatedAt || "")}</span>
            </div>
          </div>
        `;
      })
      .join("");

    appEl.innerHTML = `
      <section class="hero">
        <h1>Ôn Thi Kết Thúc Học Phần 🚀</h1>
        <p>Hệ thống trắc nghiệm ôn tập chuẩn giáo trình. Chọn môn học bên dưới để luyện tập tức thì, thi thử bấm giờ hoặc tra cứu đáp án nhanh.</p>
        <div style="margin-top:14px; display:flex; gap:10px; flex-wrap:wrap;">
          <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">📚 ${subjects.length} môn học</span>
          <span class="badge" style="background:rgba(255,255,255,0.2); color:#fff;">🧠 ${totalQ} câu hỏi đã kiểm chứng</span>
        </div>
      </section>

      <div class="section-header">
        <h2 class="section-title">Danh sách môn học</h2>
        <button class="btn btn-outline btn-sm" id="btn-how-add">➕ Cách thêm môn mới</button>
      </div>

      ${
        subjects.length === 0
          ? `<div class="card"><p>Chưa có môn học nào trong <code>data/subjects-index.js</code>.</p></div>`
          : `<div class="subject-grid">${cardsHtml}</div>`
      }
    `;

    document.querySelectorAll(".subject-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-subject-id");
        const found = subjects.find((s) => s.id === id);
        if (found) renderSubjectDashboard(found);
      });
    });

    document.getElementById("btn-how-add")?.addEventListener("click", openAddSubjectGuide);
  }

  // =====================================================
  // VIEW 2: SUBJECT DASHBOARD
  // =====================================================
  function renderSubjectDashboard(subject) {
    stopTimer();
    currentSubject = subject;
    const chapters = [...new Set(subject.questions.map((q) => q.chapter))];
    const wrongIds = prefs.mistakes[subject.id] || [];
    const best = prefs.bestScores[subject.id];

    appEl.innerHTML = `
      <button class="back-link" id="btn-back-home">← Quay lại danh sách môn học</button>

      <div class="card">
        <div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap;">
          <div class="subject-icon" style="width:56px;height:56px;font-size:30px;">${esc(subject.icon || "📘")}</div>
          <div style="flex:1;">
            <span class="badge">${esc(subject.code || "")}</span>
            <h1 style="font-size:23px; font-weight:800; margin-top:4px;">${esc(subject.title)}</h1>
            <p style="color:var(--muted); font-size:14px;">${esc(subject.subtitle || "")}</p>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-box">
            <div class="stat-val">${subject.questions.length}</div>
            <div class="stat-lbl">Tổng số câu hỏi</div>
          </div>
          <div class="stat-box">
            <div class="stat-val">${chapters.length}</div>
            <div class="stat-lbl">Số bài / chương</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="color:var(--danger);">${wrongIds.length}</div>
            <div class="stat-lbl">Câu cần ôn lại</div>
          </div>
          <div class="stat-box">
            <div class="stat-val" style="color:var(--success);">${best !== undefined ? best + "/10" : "--"}</div>
            <div class="stat-lbl">Điểm thi cao nhất</div>
          </div>
        </div>

        <div class="form-grid">
          <div class="field">
            <label for="sel-chapter">Phạm vi ôn tập</label>
            <select id="sel-chapter" class="select">
              <option value="ALL">Tất cả các bài (${subject.questions.length} câu)</option>
              ${chapters
                .map((ch) => {
                  const cnt = subject.questions.filter((q) => q.chapter === ch).length;
                  return `<option value="${esc(ch)}">${esc(ch)} (${cnt} câu)</option>`;
                })
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="sel-count">Số lượng câu hỏi</label>
            <select id="sel-count" class="select">
              <option value="ALL">Toàn bộ câu trong phạm vi</option>
              <option value="10">10 câu (Kiểm tra tuần)</option>
              <option value="20">20 câu (Luyện nhanh)</option>
              <option value="40" selected>40 câu (Đề thi kết thúc học phần)</option>
            </select>
          </div>
          <div class="field">
            <label for="sel-time">Thời gian (Chế độ Thi thử)</label>
            <select id="sel-time" class="select">
              <option value="15">15 phút</option>
              <option value="30">30 phút</option>
              <option value="45" selected>45 phút</option>
              <option value="60">60 phút</option>
            </select>
          </div>
        </div>

        <div class="toggle-row">
          <label class="checkbox-label">
            <input type="checkbox" id="chk-shuffle-q" checked />
            Trộn thứ tự câu hỏi
          </label>
          <label class="checkbox-label">
            <input type="checkbox" id="chk-shuffle-opt" checked />
            Trộn thứ tự đáp án A, B, C, D
          </label>
        </div>

        <div class="mode-buttons">
          <button class="btn btn-primary" id="btn-start-practice">⚡ Luyện tập (Hiện đáp án ngay)</button>
          <button class="btn btn-success" id="btn-start-exam">⏱️ Thi thử bấm giờ</button>
          <button class="btn btn-outline" id="btn-start-mistakes" ${wrongIds.length === 0 ? "disabled" : ""}>
            🔥 Ôn lại câu đã sai (${wrongIds.length})
          </button>
          <button class="btn btn-outline" id="btn-study-sheet">🔍 Tra cứu & Đọc nhanh</button>
        </div>
      </div>
    `;

    document.getElementById("btn-back-home").addEventListener("click", renderHome);
    document.getElementById("btn-start-practice").addEventListener("click", () => startQuiz("practice"));
    document.getElementById("btn-start-exam").addEventListener("click", () => startQuiz("exam"));
    document.getElementById("btn-start-mistakes").addEventListener("click", () => startQuiz("mistakes"));
    document.getElementById("btn-study-sheet").addEventListener("click", () => renderStudySheet(subject));
  }

  // Prepare questions for a session
  function buildSessionQuestions(rawList, shuffleQ, shuffleOpt, limitVal) {
    let list = shuffleQ ? shuffle(rawList) : [...rawList];
    if (limitVal !== "ALL") {
      const n = parseInt(limitVal, 10);
      if (!isNaN(n) && n > 0) list = list.slice(0, n);
    }
    return list.map((q) => {
      const indexedOpts = q.options.map((text, idx) => ({
        text,
        isCorrect: q.answer.includes(idx),
      }));
      const finalOpts = shuffleOpt ? shuffle(indexedOpts) : indexedOpts;
      const newAnswer = [];
      finalOpts.forEach((o, i) => {
        if (o.isCorrect) newAnswer.push(i);
      });
      return {
        ...q,
        options: finalOpts.map((o) => o.text),
        answer: newAnswer,
      };
    });
  }

  function startQuiz(mode) {
    const ch = document.getElementById("sel-chapter").value;
    const limitVal = document.getElementById("sel-count").value;
    const mins = parseInt(document.getElementById("sel-time").value, 10) || 45;
    const shuffleQ = document.getElementById("chk-shuffle-q").checked;
    const shuffleOpt = document.getElementById("chk-shuffle-opt").checked;

    let pool = currentSubject.questions;
    if (mode === "mistakes") {
      const wrongIds = prefs.mistakes[currentSubject.id] || [];
      pool = pool.filter((q) => wrongIds.includes(q.id));
      if (pool.length === 0) {
        showToast("Bạn không còn câu sai nào trong môn này!");
        return;
      }
    } else if (ch !== "ALL") {
      pool = pool.filter((q) => q.chapter === ch);
    }

    const questions = buildSessionQuestions(
      pool,
      shuffleQ,
      shuffleOpt,
      mode === "mistakes" ? "ALL" : limitVal
    );

    session = {
      mode, // "practice" | "exam" | "mistakes"
      questions,
      index: 0,
      userAnswers: questions.map(() => []),
      checked: questions.map(() => false),
      flagged: questions.map(() => false),
      streak: 0,
      maxStreak: 0,
      remainingSec: mode === "exam" ? mins * 60 : 0,
      finished: false,
    };

    if (mode === "exam") {
      stopTimer();
      timerInterval = setInterval(() => {
        if (!session || session.finished) return stopTimer();
        session.remainingSec--;
        const timerEl = document.getElementById("exam-timer");
        if (timerEl) {
          timerEl.textContent = formatTime(session.remainingSec);
          if (session.remainingSec <= 120) timerEl.classList.add("urgent");
        }
        if (session.remainingSec <= 0) {
          stopTimer();
          showToast("Hết giờ làm bài! Hệ thống tự động nộp bài.");
          finishQuiz();
        }
      }, 1000);
    }

    renderQuizQuestion();
  }

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  // =====================================================
  // VIEW 3: QUIZ RUNNER
  // =====================================================
  function renderQuizQuestion() {
    const q = session.questions[session.index];
    const total = session.questions.length;
    const isPractice = session.mode !== "exam";
    const isChecked = session.checked[session.index];
    const selected = session.userAnswers[session.index];
    const isMulti = q.type === "multi" || q.answer.length > 1;
    const pct = Math.round(((session.index + 1) / total) * 100);

    const optionsHtml = q.options
      .map((opt, idx) => {
        let cls = "option-btn";
        if (isPractice && isChecked) {
          if (q.answer.includes(idx)) cls += " correct";
          else if (selected.includes(idx)) cls += " wrong";
        } else if (selected.includes(idx)) {
          cls += " selected";
        }
        return `
          <button class="${cls}" data-opt-idx="${idx}" ${isPractice && isChecked ? "disabled" : ""}>
            <span class="option-letter">${LETTERS[idx] || idx + 1}</span>
            <span>${esc(opt)}</span>
          </button>
        `;
      })
      .join("");

    let feedbackHtml = "";
    if (isPractice && isChecked) {
      const ok = arraysEqualSorted(selected, q.answer);
      const correctLetters = q.answer.map((i) => LETTERS[i]).join(", ");
      feedbackHtml = `
        <div class="explanation-box ${ok ? "is-correct" : "is-wrong"}">
          <div class="explanation-title">
            ${ok ? "✅ Chính xác!" : `❌ Chưa đúng! Đáp án đúng là: ${correctLetters}`}
          </div>
          <div>${esc(q.explanation || "Đối chiếu giáo trình bài giảng.")}</div>
        </div>
      `;
    }

    const navHtml =
      session.mode === "exam"
        ? `
        <div class="card nav-panel">
          <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
            <b>Danh sách câu hỏi (${session.userAnswers.filter((a) => a.length > 0).length}/${total} đã làm)</b>
            <button class="btn btn-success btn-sm" id="btn-submit-exam">✅ Nộp bài</button>
          </div>
          <div class="nav-grid">
            ${session.questions
              .map((_, i) => {
                let c = "nav-dot";
                if (i === session.index) c += " current";
                if (session.flagged[i]) c += " flagged";
                else if (session.userAnswers[i].length > 0) c += " answered";
                return `<button class="${c}" data-jump="${i}">${i + 1}</button>`;
              })
              .join("")}
          </div>
        </div>
      `
        : "";

    appEl.innerHTML = `
      <div class="quiz-header">
        <button class="back-link" style="margin:0;" id="btn-exit-quiz">← Thoát (${esc(currentSubject.code)})</button>
        <div class="quiz-pills">
          <span class="badge">Câu ${session.index + 1} / ${total}</span>
          ${isPractice ? `<span class="badge badge-warning">🔥 Chuỗi đúng: ${session.streak}</span>` : ""}
          ${session.mode === "exam" ? `<span id="exam-timer" class="timer-pill ${session.remainingSec <= 120 ? "urgent" : ""}">${formatTime(session.remainingSec)}</span>` : ""}
          <button class="btn btn-outline btn-sm" id="btn-flag">${session.flagged[session.index] ? "🚩 Đã đánh dấu" : "🏳️ Xem lại sau"}</button>
        </div>
      </div>

      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>

      <div class="card">
        <div class="question-chapter">${esc(q.chapter)}</div>
        <div class="question-text">${esc(q.question)}</div>
        ${isMulti ? `<div class="multi-hint">⚠️ Câu hỏi chọn nhiều đáp án (chọn ${q.answer.length} phương án đúng)</div>` : ""}

        <div class="options-list">${optionsHtml}</div>

        ${
          isPractice && isMulti && !isChecked
            ? `<div style="margin-top:16px;"><button class="btn btn-primary" id="btn-confirm-multi" ${selected.length === 0 ? "disabled" : ""}>Kiểm tra đáp án</button></div>`
            : ""
        }

        ${feedbackHtml}

        <div class="quiz-footer">
          <button class="btn btn-outline" id="btn-prev" ${session.index === 0 ? "disabled" : ""}>← Câu trước</button>
          ${
            session.index < total - 1
              ? `<button class="btn btn-primary" id="btn-next">Câu tiếp theo →</button>`
              : `<button class="btn btn-success" id="btn-finish">🏁 Xem kết quả</button>`
          }
        </div>
      </div>

      ${navHtml}
    `;

    // Bind option clicks
    document.querySelectorAll(".option-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.getAttribute("data-opt-idx"), 10);
        if (isMulti) {
          const cur = session.userAnswers[session.index];
          const pos = cur.indexOf(idx);
          if (pos === -1) cur.push(idx);
          else cur.splice(pos, 1);
          renderQuizQuestion();
        } else {
          session.userAnswers[session.index] = [idx];
          if (isPractice) {
            evaluateCurrentPractice();
          } else {
            renderQuizQuestion();
          }
        }
      });
    });

    document.getElementById("btn-confirm-multi")?.addEventListener("click", evaluateCurrentPractice);

    document.getElementById("btn-prev")?.addEventListener("click", () => {
      if (session.index > 0) {
        session.index--;
        renderQuizQuestion();
      }
    });

    document.getElementById("btn-next")?.addEventListener("click", () => {
      if (session.index < total - 1) {
        session.index++;
        renderQuizQuestion();
      }
    });

    document.getElementById("btn-finish")?.addEventListener("click", () => {
      if (session.mode === "exam") confirmSubmitExam();
      else finishQuiz();
    });

    document.getElementById("btn-submit-exam")?.addEventListener("click", confirmSubmitExam);

    document.getElementById("btn-flag")?.addEventListener("click", () => {
      session.flagged[session.index] = !session.flagged[session.index];
      renderQuizQuestion();
    });

    document.querySelectorAll("[data-jump]").forEach((el) => {
      el.addEventListener("click", () => {
        session.index = parseInt(el.getAttribute("data-jump"), 10);
        renderQuizQuestion();
      });
    });

    document.getElementById("btn-exit-quiz").addEventListener("click", () => {
      if (confirm("Bạn muốn thoát phiên làm bài hiện tại?")) {
        renderSubjectDashboard(currentSubject);
      }
    });
  }

  function evaluateCurrentPractice() {
    const q = session.questions[session.index];
    const selected = session.userAnswers[session.index];
    if (selected.length === 0) return;
    session.checked[session.index] = true;
    const ok = arraysEqualSorted(selected, q.answer);
    if (ok) {
      session.streak++;
      if (session.streak > session.maxStreak) session.maxStreak = session.streak;
      playTone("correct");
    } else {
      session.streak = 0;
      playTone("wrong");
    }
    recordMistake(currentSubject.id, q.id, ok);
    renderQuizQuestion();
  }

  function confirmSubmitExam() {
    const unanswered = session.userAnswers.filter((a) => a.length === 0).length;
    const msg =
      unanswered > 0
        ? `Bạn còn ${unanswered} câu chưa chọn đáp án. Bạn vẫn muốn nộp bài?`
        : "Xác nhận nộp bài thi?";
    if (confirm(msg)) finishQuiz();
  }

  // =====================================================
  // VIEW 4: RESULT & REVIEW
  // =====================================================
  function finishQuiz() {
    stopTimer();
    session.finished = true;

    let correctCount = 0;
    const details = session.questions.map((q, i) => {
      const userAns = session.userAnswers[i];
      const isCorrect = arraysEqualSorted(userAns, q.answer);
      if (isCorrect) correctCount++;
      recordMistake(currentSubject.id, q.id, isCorrect);
      return { q, userAns, isCorrect, num: i + 1 };
    });

    const total = session.questions.length;
    const score10 = Number(((correctCount / total) * 10).toFixed(2));
    if (
      session.mode === "exam" &&
      (prefs.bestScores[currentSubject.id] === undefined || score10 > prefs.bestScores[currentSubject.id])
    ) {
      prefs.bestScores[currentSubject.id] = score10;
      savePrefs();
    }

    const wrongItems = details.filter((d) => !d.isCorrect);

    function renderReviewList(items) {
      if (items.length === 0) {
        return `<div class="card" style="text-align:center;">🎉 Quá đỉnh! Không có câu nào sai!</div>`;
      }
      return items
        .map(({ q, userAns, isCorrect, num }) => {
          const userStr =
            userAns.length > 0
              ? userAns.map((i) => `${LETTERS[i]}. ${q.options[i]}`).join(" | ")
              : "(Chưa trả lời)";
          const rightStr = q.answer.map((i) => `${LETTERS[i]}. ${q.options[i]}`).join(" | ");
          return `
            <div class="study-item" style="border-left:4px solid ${isCorrect ? "var(--success)" : "var(--danger)"}">
              <div class="question-chapter">Câu ${num} • ${esc(q.chapter)}</div>
              <div style="font-weight:700; margin-bottom:8px;">${esc(q.question)}</div>
              <div style="font-size:14px; margin-bottom:4px;">
                <b>Bạn chọn:</b> <span style="color:${isCorrect ? "var(--success)" : "var(--danger)"}">${esc(userStr)}</span>
              </div>
              ${
                !isCorrect
                  ? `<div style="font-size:14px; margin-bottom:4px;"><b>Đáp án đúng:</b> <span style="color:var(--success); font-weight:700;">${esc(rightStr)}</span></div>`
                  : ""
              }
              <div class="study-exp">💡 ${esc(q.explanation || "")}</div>
            </div>
          `;
        })
        .join("");
    }

    appEl.innerHTML = `
      <div class="card" style="text-align:center;">
        <div class="score-circle">
          <div class="score-big">${score10}</div>
          <div style="font-size:12px; color:var(--muted); font-weight:700;">THANG ĐIỂM 10</div>
        </div>
        <h2 style="font-size:22px; margin-bottom:6px;">
          ${score10 >= 8.5 ? "Xuất sắc! Sẵn sàng đi thi! 🏆" : score10 >= 6.5 ? "Khá tốt! Ôn thêm các câu sai nhé 💪" : "Cần ôn kỹ lại giáo trình thêm chút nữa 📚"}
        </h2>
        <p style="color:var(--muted); margin-bottom:18px;">
          Đúng <b>${correctCount}/${total}</b> câu (${Math.round((correctCount / total) * 100)}%) • Sai <b>${wrongItems.length}</b> câu
        </p>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary" id="btn-retry-dash">🔄 Làm đề khác</button>
          <button class="btn btn-outline" id="btn-toggle-review">📋 Xem tất cả (${total})</button>
          <button class="btn btn-outline" id="btn-go-home">🏠 Trang chủ</button>
        </div>
      </div>

      <div class="section-header">
        <h3 class="section-title" id="review-heading">Các câu làm sai (${wrongItems.length})</h3>
      </div>
      <div id="review-container">${renderReviewList(wrongItems)}</div>
    `;

    let showingAll = false;
    document.getElementById("btn-toggle-review").addEventListener("click", (e) => {
      showingAll = !showingAll;
      document.getElementById("review-container").innerHTML = renderReviewList(showingAll ? details : wrongItems);
      document.getElementById("review-heading").textContent = showingAll
        ? `Tất cả câu hỏi (${total})`
        : `Các câu làm sai (${wrongItems.length})`;
      e.target.textContent = showingAll ? `❌ Chỉ xem câu sai (${wrongItems.length})` : `📋 Xem tất cả (${total})`;
    });

    document.getElementById("btn-retry-dash").addEventListener("click", () => renderSubjectDashboard(currentSubject));
    document.getElementById("btn-go-home").addEventListener("click", renderHome);
  }

  // =====================================================
  // VIEW 5: STUDY SHEET / QUICK SEARCH
  // =====================================================
  function renderStudySheet(subject) {
    const chapters = [...new Set(subject.questions.map((q) => q.chapter))];
    appEl.innerHTML = `
      <button class="back-link" id="btn-back-dash">← Quay lại ${esc(subject.title)}</button>
      <div class="card">
        <h2 style="margin-bottom:12px;">🔍 Tra cứu & Đọc nhanh (${subject.questions.length} câu)</h2>
        <div class="form-grid" style="margin-bottom:0;">
          <div class="field">
            <label for="search-input">Tìm theo từ khóa</label>
            <input type="text" id="search-input" class="input" placeholder="Ví dụ: giai cấp công nhân, quá độ, dân chủ..." />
          </div>
          <div class="field">
            <label for="filter-ch">Lọc theo chương/bài</label>
            <select id="filter-ch" class="select">
              <option value="ALL">Tất cả</option>
              ${chapters.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
            </select>
          </div>
        </div>
      </div>
      <div id="study-list"></div>
    `;

    const listEl = document.getElementById("study-list");
    const searchEl = document.getElementById("search-input");
    const chEl = document.getElementById("filter-ch");

    function updateList() {
      const kw = searchEl.value.trim().toLowerCase();
      const ch = chEl.value;
      const filtered = subject.questions.filter((q) => {
        if (ch !== "ALL" && q.chapter !== ch) return false;
        if (!kw) return true;
        return (
          q.question.toLowerCase().includes(kw) ||
          q.options.some((o) => o.toLowerCase().includes(kw)) ||
          (q.explanation || "").toLowerCase().includes(kw)
        );
      });

      if (filtered.length === 0) {
        listEl.innerHTML = `<div class="card">Không tìm thấy câu hỏi nào khớp từ khóa.</div>`;
        return;
      }

      listEl.innerHTML = filtered
        .map((q, idx) => {
          const rightStr = q.answer.map((i) => `${LETTERS[i]}. ${q.options[i]}`).join(" ; ");
          return `
            <div class="study-item">
              <div class="question-chapter">#${idx + 1} • ${esc(q.chapter)}</div>
              <div style="font-weight:700;">${esc(q.question)}</div>
              <div class="study-answer">✅ <b>Đáp án đúng:</b> ${esc(rightStr)}</div>
              <div class="study-exp">💡 ${esc(q.explanation || "")}</div>
            </div>
          `;
        })
        .join("");
    }

    searchEl.addEventListener("input", updateList);
    chEl.addEventListener("change", updateList);
    document.getElementById("btn-back-dash").addEventListener("click", () => renderSubjectDashboard(subject));
    updateList();
  }

  // =====================================================
  // MODAL HELPERS (SHARE & ADD SUBJECT GUIDE)
  // =====================================================
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");

  function openModal(title, html) {
    modalTitle.textContent = title;
    modalBody.innerHTML = html;
    modalBackdrop.classList.remove("hidden");
  }

  function closeModal() {
    modalBackdrop.classList.add("hidden");
  }

  document.getElementById("modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  function openAddSubjectGuide() {
    openModal(
      "➕ Cách ghép thêm môn học từ đoạn chat khác",
      `
        <p style="font-size:14px; margin-bottom:10px;">Repo được thiết kế dạng <b>module độc lập</b>. Để thêm môn mới (VD: Kinh tế du lịch, Pháp luật đại cương...):</p>
        <ol style="padding-left:20px; font-size:14px; display:flex; flex-direction:column; gap:8px;">
          <li>Mở file <code>PROMPT_THEM_MON.md</code> trong repo và copy đoạn prompt mẫu dán vào đoạn chat của môn học kia.</li>
          <li>Lưu file JS mà AI tạo ra vào thư mục <code>data/</code> (ví dụ: <code>data/kinh-te-du-lich.js</code>).</li>
          <li>Mở file <code>data/subjects-index.js</code> và thêm 1 dòng:
            <div class="code-block">"data/kinh-te-du-lich.js",</div>
          </li>
          <li>Push lên GitHub → Web tự động hiện thêm thẻ môn học mới!</li>
        </ol>
      `
    );
  }

  document.getElementById("btn-share").addEventListener("click", () => {
    const isLocal = location.protocol === "file:";
    const url = location.href;
    openModal(
      "🔗 Chia sẻ web ôn thi cho bạn bè",
      isLocal
        ? `
          <p style="font-size:14px; margin-bottom:10px;">Bạn đang mở web trực tiếp trên máy (<code>file://</code>). Để có link gửi vào nhóm lớp:</p>
          <ol style="padding-left:20px; font-size:14px; display:flex; flex-direction:column; gap:8px;">
            <li>Đẩy thư mục repo này lên <b>GitHub</b>.</li>
            <li>Vào <b>Settings → Pages → Branch: main → Save</b>.</li>
            <li>Đợi 1 phút là có link dạng <code>https://username.github.io/ten-repo/</code> để share cho cả lớp!</li>
          </ol>
        `
        : `
          <p style="font-size:14px; margin-bottom:8px;">Copy đường link dưới đây để gửi cho bạn bè cùng ôn thi:</p>
          <div class="code-block">${esc(url)}</div>
          <button class="btn btn-primary" id="btn-copy-url" style="width:100%;">📋 Copy đường link</button>
        `
    );
    document.getElementById("btn-copy-url")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(url);
      showToast("Đã copy link web!");
      closeModal();
    });
  });

  // Theme & Sound & Keyboard Shortcuts
  function applyPrefsUI() {
    document.body.classList.toggle("dark", prefs.theme === "dark");
    document.getElementById("btn-theme").textContent = prefs.theme === "dark" ? "☀️" : "🌙";
    document.getElementById("btn-sound").textContent = prefs.sound ? "🔊" : "🔇";
  }

  document.getElementById("btn-theme").addEventListener("click", () => {
    prefs.theme = prefs.theme === "dark" ? "light" : "dark";
    savePrefs();
    applyPrefsUI();
  });

  document.getElementById("btn-sound").addEventListener("click", () => {
    prefs.sound = !prefs.sound;
    savePrefs();
    applyPrefsUI();
    showToast(prefs.sound ? "Đã bật âm thanh" : "Đã tắt âm thanh");
  });

  document.getElementById("btn-home").addEventListener("click", () => {
    if (session && !session.finished) {
      if (!confirm("Bạn đang làm bài, quay về trang chủ sẽ hủy phiên hiện tại?")) return;
    }
    renderHome();
  });

  // Keyboard shortcuts during quiz (1-4 select option, Enter/ArrowRight next)
  document.addEventListener("keydown", (e) => {
    if (!session || session.finished) return;
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    const keyNum = parseInt(e.key, 10);
    if (keyNum >= 1 && keyNum <= 6) {
      const btn = document.querySelector(`.option-btn[data-opt-idx="${keyNum - 1}"]`);
      if (btn && !btn.disabled) btn.click();
    } else if (e.key === "ArrowRight" || e.key === "Enter") {
      const nextBtn = document.getElementById("btn-next");
      if (nextBtn) nextBtn.click();
    } else if (e.key === "ArrowLeft") {
      const prevBtn = document.getElementById("btn-prev");
      if (prevBtn && !prevBtn.disabled) prevBtn.click();
    }
  });

  // Boot
  applyPrefsUI();
  loadSubjectScripts().then(() => {
    renderHome();
  });
})();
