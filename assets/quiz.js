// Logic dùng chung cho mọi trang quiz.
// Mỗi trang khai báo trước: rawQuestions và QUIZ_CONFIG { key, subject, chapters }.
const $ = id => document.getElementById(id);
const PREFIXES = ['A', 'B', 'C', 'D'];
const SECONDS_PER_QUESTION = 75;
const MAX_EXAM_SECONDS = 45 * 60;

// ---------- Lưu trữ trên trình duyệt ----------
const store = {
  get(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v === null ? fallback : v;
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
};
const KEY_ANSWERS = `quiz-${QUIZ_CONFIG.key}-answers`;
const KEY_MISTAKES = `quiz-${QUIZ_CONFIG.key}-mistakes`;

// ---------- Trạng thái ----------
let currentMode = 'practice'; // 'practice' | 'exam' | 'study'
let currentChapter = 'all';   // 'all' | 'mistakes' | số chương
let filteredQuestions = [];
let currentIndex = 0;
let practiceAnswers = store.get(KEY_ANSWERS, {}); // { questionId: optionIndex }
let userAnswers = practiceAnswers;
let mistakes = new Set(store.get(KEY_MISTAKES, []));
let examSubmitted = false;
let reviewing = false;
let timerInterval = null;
let deadline = 0;
let soundEnabled = store.get('quiz-sound', true);
let audioCtx = null;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const isAnswered = q => userAnswers[q.id] !== undefined;
const isCorrect = q => userAnswers[q.id] === q.answer;
const savePractice = () => store.set(KEY_ANSWERS, practiceAnswers);

function recordMistake(q, correct) {
  if (correct) mistakes.delete(q.id);
  else mistakes.add(q.id);
  store.set(KEY_MISTAKES, [...mistakes]);
  updateMistakeButton();
}

// ---------- Âm thanh ----------
function playBeep(correct) {
  if (!soundEnabled) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    if (!correct) osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(correct ? 587.33 : 220, t);
    osc.frequency.setValueAtTime(correct ? 880 : 160, t + 0.08);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.start();
    osc.stop(t + 0.3);
  } catch (e) {}
}

// ---------- Bộ lọc ----------
function renderFilterBar() {
  const count = n => rawQuestions.filter(q => q.chapter === n).length;
  const btn = (value, label) => `<button class="filter-btn" data-chapter="${value}">${label}</button>`;
  $('filterBar').innerHTML =
    btn('all', `Tất cả (${rawQuestions.length} câu)`) +
    Object.entries(QUIZ_CONFIG.chapters)
      .map(([n, label]) => btn(n, `${esc(label)} (${count(Number(n))})`)).join('') +
    btn('mistakes', '');
  $('filterBar').addEventListener('click', e => {
    const b = e.target.closest('.filter-btn');
    if (!b || b.disabled || !canLeaveExam()) return;
    currentChapter = b.dataset.chapter;
    startSession();
  });
  updateMistakeButton();
}

function updateMistakeButton() {
  const b = document.querySelector('[data-chapter="mistakes"]');
  b.textContent = `❗ Câu từng sai (${mistakes.size})`;
  b.disabled = mistakes.size === 0;
}

function questionsForChapter() {
  if (currentChapter === 'mistakes') {
    const wrong = rawQuestions.filter(q => mistakes.has(q.id));
    if (wrong.length) return wrong;
    currentChapter = 'all';
  }
  return currentChapter === 'all'
    ? [...rawQuestions]
    : rawQuestions.filter(q => q.chapter === Number(currentChapter));
}

// ---------- Phiên làm bài ----------
function canLeaveExam() {
  const running = currentMode === 'exam' && !examSubmitted && filteredQuestions.some(isAnswered);
  return !running || confirm('Bài thi đang làm dở sẽ bị huỷ. Bạn vẫn muốn tiếp tục?');
}

function goToFirstUnanswered() {
  currentIndex = Math.max(0, filteredQuestions.findIndex(q => !isAnswered(q)));
}

// restart = true: xoá câu trả lời luyện tập của phần đang chọn
function startSession(restart = false) {
  clearInterval(timerInterval);
  filteredQuestions = questionsForChapter();
  examSubmitted = false;
  reviewing = false;
  document.querySelectorAll('.filter-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.chapter === currentChapter));

  if (currentMode === 'study') {
    renderStudyList();
    return;
  }
  if (currentMode === 'exam') {
    userAnswers = {};
    startExamTimer();
  } else {
    userAnswers = practiceAnswers;
    if (restart || currentChapter === 'mistakes') {
      filteredQuestions.forEach(q => delete practiceAnswers[q.id]);
      savePractice();
    }
  }
  goToFirstUnanswered();
  showQuestionCard();
}

function switchMode(mode) {
  if (!canLeaveExam()) return false;
  currentMode = mode;
  document.querySelectorAll('.mode-tab').forEach(t =>
    t.classList.toggle('active', t.dataset.mode === mode));
  $('interactiveQuizView').style.display = mode === 'study' ? 'none' : 'grid';
  $('studyListView').style.display = mode === 'study' ? 'flex' : 'none';
  $('timerBadge').style.display = mode === 'exam' ? 'flex' : 'none';
  startSession();
  return true;
}

// ---------- Đồng hồ (tính theo giờ thật nên không chậm khi đổi tab) ----------
function startExamTimer() {
  deadline = Date.now() + Math.min(filteredQuestions.length * SECONDS_PER_QUESTION, MAX_EXAM_SECONDS) * 1000;
  tick();
  timerInterval = setInterval(tick, 500);
}

function tick() {
  const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
  const pad = n => String(n).padStart(2, '0');
  $('timerText').textContent = `${pad(Math.floor(left / 60))}:${pad(left % 60)}`;
  if (left === 0) {
    clearInterval(timerInterval);
    alert('Đã hết thời gian làm bài! Hệ thống tự động nộp bài.');
    finish();
  }
}

// ---------- Hiển thị câu hỏi ----------
function showQuestionCard() {
  $('resultCard').style.display = 'none';
  $('questionCard').style.display = 'block';
  render();
}

function render() {
  const q = filteredQuestions[currentIndex];
  const last = currentIndex === filteredQuestions.length - 1;
  const chosen = userAnswers[q.id];
  const reveal = currentMode === 'exam' ? examSubmitted : (isAnswered(q) || reviewing);

  $('qChapterTag').textContent = q.chapterTitle;
  $('qCounter').textContent = `Câu ${currentIndex + 1} / ${filteredQuestions.length}`;
  $('qTitle').innerHTML = esc(q.question) + (q.table || '');

  $('qOptions').innerHTML = q.options.map((opt, i) => {
    let cls = 'option-item';
    if (reveal) {
      cls += ' disabled';
      if (i === q.answer) cls += ' correct';
      else if (i === chosen) cls += ' wrong';
    } else if (i === chosen) cls += ' selected';
    return `<div class="${cls}" data-index="${i}" role="button" tabindex="${reveal ? -1 : 0}">
      <div class="option-prefix">${PREFIXES[i]}</div><div>${esc(opt)}</div></div>`;
  }).join('');

  $('qExplanation').style.display = reveal ? 'block' : 'none';
  $('qExplanationText').textContent = reveal ? q.explanation : '';

  $('prevBtn').disabled = currentIndex === 0;
  $('nextBtn').textContent = !last ? 'Câu tiếp theo →'
    : reviewing || examSubmitted ? '📊 Xem kết quả'
    : currentMode === 'exam' ? '📝 Nộp bài' : '🏁 Hoàn thành';
  $('submitExamBtn').style.display = currentMode === 'exam' && !examSubmitted ? 'block' : 'none';
  renderSidebar();
}

function renderSidebar() {
  const reveal = currentMode === 'practice' || examSubmitted;
  const answered = filteredQuestions.filter(isAnswered);
  const correct = answered.filter(isCorrect).length;

  $('questionGrid').innerHTML = filteredQuestions.map((q, i) => {
    let cls = 'q-btn';
    if (i === currentIndex) cls += ' current';
    if (isAnswered(q)) cls += !reveal ? ' answered' : isCorrect(q) ? ' q-correct' : ' q-wrong';
    return `<button class="${cls}" data-index="${i}">${i + 1}</button>`;
  }).join('');

  // Khi đang thi chỉ hiện số câu đã làm, không để lộ đúng/sai
  $('statCorrect').textContent = reveal ? correct : answered.length;
  $('statCorrect').nextElementSibling.textContent = reveal ? 'Đúng' : 'Đã làm';
  $('statWrong').textContent = answered.length - correct;
  $('statWrong').parentElement.style.display = reveal ? '' : 'none';
  $('statUnanswered').textContent = filteredQuestions.length - answered.length;
  $('progressBar').style.width = `${(answered.length / filteredQuestions.length) * 100}%`;
}

function selectOption(index) {
  const q = filteredQuestions[currentIndex];
  if (reviewing || examSubmitted || index >= q.options.length) return;
  if (currentMode === 'practice') {
    if (isAnswered(q)) return;
    userAnswers[q.id] = index;
    savePractice();
    recordMistake(q, isCorrect(q));
    playBeep(isCorrect(q));
  } else {
    userAnswers[q.id] = index;
  }
  render();
}

function goTo(index) {
  if (index < 0 || index >= filteredQuestions.length) return;
  currentIndex = index;
  showQuestionCard();
}

// ---------- Nộp bài & kết quả ----------
function requestFinish() {
  if (reviewing || examSubmitted) {
    showResultCard();
    return;
  }
  const left = filteredQuestions.filter(q => !isAnswered(q)).length;
  if (currentMode === 'exam' || left > 0) {
    const msg = left > 0
      ? `Bạn còn ${left} câu chưa trả lời. Bạn vẫn muốn ${currentMode === 'exam' ? 'nộp bài' : 'xem kết quả'} chứ?`
      : 'Bạn có chắc chắn muốn nộp bài thi?';
    if (!confirm(msg)) return;
  }
  finish();
}

function finish() {
  clearInterval(timerInterval);
  if (currentMode === 'exam') {
    examSubmitted = true;
    filteredQuestions.filter(isAnswered).forEach(q => recordMistake(q, isCorrect(q)));
  }

  const total = filteredQuestions.length;
  const correct = filteredQuestions.filter(isCorrect).length;
  const pct = Math.round((correct / total) * 100);
  $('scoreCircle').style.setProperty('--score-pct', pct);
  $('scorePct').textContent = `${((correct / total) * 10).toFixed(1)}/10`;
  $('scoreFraction').textContent = `Đúng ${correct}/${total} câu (${pct}%)`;
  $('resultFeedback').textContent =
    pct >= 90 ? `Xuất sắc! Bạn nắm rất vững kiến thức ${QUIZ_CONFIG.subject}.`
    : pct >= 75 ? 'Rất tốt! Xem lại vài câu sai là ổn.'
    : pct >= 50 ? 'Khá ổn! Hãy xem lại các câu sai để củng cố thêm nhé.'
    : 'Cần ôn thêm! Hãy đọc kỹ lời giải các câu sai rồi làm lại.';

  $('resultBreakdown').innerHTML = Object.entries(QUIZ_CONFIG.chapters).map(([n, label]) => {
    const qs = filteredQuestions.filter(q => q.chapter === Number(n));
    if (!qs.length) return '';
    const ok = qs.filter(isCorrect).length;
    return `<div class="breakdown-row"><span>${esc(label)}</span>
      <div class="progress-bar-container"><div class="progress-fill" style="width:${(ok / qs.length) * 100}%"></div></div>
      <strong>${ok}/${qs.length}</strong></div>`;
  }).join('');

  renderSidebar();
  $('submitExamBtn').style.display = 'none';
  showResultCard();
}

function showResultCard() {
  $('questionCard').style.display = 'none';
  $('resultCard').style.display = 'block';
}

function reviewMistakes() {
  const wrong = filteredQuestions.filter(q => !isCorrect(q));
  if (!wrong.length) {
    alert('Tuyệt vời! Bạn không làm sai câu nào!');
    return;
  }
  filteredQuestions = wrong;
  reviewing = true;
  goTo(0);
}

// ---------- Toàn bộ đáp án ----------
function renderStudyList() {
  $('studyListView').innerHTML = filteredQuestions.map(q => `
    <div class="study-item">
      <div class="study-q-num">Câu ${q.id} (${esc(q.chapterTitle)})</div>
      <div style="font-weight: 600; font-size: 1.05rem; margin-bottom: 0.75rem;">${esc(q.question)}${q.table || ''}</div>
      <div class="study-options">
        ${q.options.map((opt, i) => `<div class="study-opt ${i === q.answer ? 'is-correct' : ''}">
          <strong>${PREFIXES[i]}.</strong> ${esc(opt)} ${i === q.answer ? '✅ (Đáp án đúng)' : ''}</div>`).join('')}
      </div>
      <div class="explanation-box" style="display: block; margin-top: 0.75rem;">
        <div class="explanation-header">💡 Giải thích chi tiết:</div>
        <div class="explanation-content">${esc(q.explanation)}</div>
      </div>
    </div>`).join('');
}

// ---------- Sự kiện ----------
function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  $('themeToggleBtn').textContent = theme === 'dark' ? '☀️' : '🌓';
}

function setupEvents() {
  $('themeToggleBtn').addEventListener('click', () => {
    const theme = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(theme);
    store.set('quiz-theme', theme);
  });
  $('soundToggleBtn').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    $('soundToggleBtn').textContent = soundEnabled ? '🔊' : '🔇';
    store.set('quiz-sound', soundEnabled);
  });
  $('printBtn').addEventListener('click', () => {
    if (switchMode('study')) setTimeout(() => window.print(), 200);
  });
  document.querySelectorAll('.mode-tab').forEach(t =>
    t.addEventListener('click', () => switchMode(t.dataset.mode)));

  $('qOptions').addEventListener('click', e => {
    const el = e.target.closest('.option-item');
    if (el) selectOption(Number(el.dataset.index));
  });
  $('questionGrid').addEventListener('click', e => {
    const el = e.target.closest('.q-btn');
    if (el) goTo(Number(el.dataset.index));
  });
  $('prevBtn').addEventListener('click', () => goTo(currentIndex - 1));
  $('nextBtn').addEventListener('click', () => {
    if (currentIndex < filteredQuestions.length - 1) goTo(currentIndex + 1);
    else requestFinish();
  });
  $('submitExamBtn').addEventListener('click', requestFinish);
  $('restartFilterBtn').addEventListener('click', () => {
    if (confirm('Bạn có chắc muốn làm lại phần này từ đầu?')) startSession(true);
  });
  $('retryExamBtn').addEventListener('click', () => startSession(true));
  $('reviewMistakesBtn').addEventListener('click', reviewMistakes);
  $('viewAllExplanationsBtn').addEventListener('click', () => switchMode('study'));
  $('shuffleBtn').addEventListener('click', () => {
    if (examSubmitted) startSession();
    for (let i = filteredQuestions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [filteredQuestions[i], filteredQuestions[j]] = [filteredQuestions[j], filteredQuestions[i]];
    }
    goToFirstUnanswered();
    showQuestionCard();
  });

  // Phím tắt: 1-4 hoặc A-D chọn đáp án, ←/→ chuyển câu
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || currentMode === 'study') return;
    if ($('questionCard').style.display === 'none') return;
    const option = e.target.closest && e.target.closest('.option-item');
    if (option && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      selectOption(Number(option.dataset.index));
      return;
    }
    if (e.key === 'ArrowLeft') goTo(currentIndex - 1);
    else if (e.key === 'ArrowRight') goTo(currentIndex + 1);
    else {
      const i = Math.max('1234'.indexOf(e.key), 'abcd'.indexOf(e.key.toLowerCase()));
      if (i >= 0 && e.key.length === 1) selectOption(i);
    }
  });
}

applyTheme(store.get('quiz-theme', 'light'));
$('soundToggleBtn').textContent = soundEnabled ? '🔊' : '🔇';
renderFilterBar();
setupEvents();
startSession();
