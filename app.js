// ==============================
// QUIZ APP — ข้อสอบปกครองชุดพิเศษ 7
// Audio: Manual play only (no autoplay)
// Modes: 'normal' (sequential 1→10) | 'spaced' (Spaced Repetition ×2)
// ==============================

let questions = [];
let currentQuestion = null;
let masteryCount = {};
let remainingIds = [];
let totalAttempts = 0;
let wrongAttempts = 0;
let attemptNumber = 1;
let audioSpeed = 1;
let audioPlaying = false;
let audioReady = false;
let quizMode = 'normal';
let normalIndex = 0;

const LABELS = ['ก', 'ข', 'ค', 'ง', 'จ'];

function startQuiz(mode) {
    quizMode = mode || 'normal';
    questions = [...quizData];
    remainingIds = questions.map(q => q.id);
    masteryCount = {};
    questions.forEach(q => masteryCount[q.id] = 0);
    totalAttempts = 0;
    wrongAttempts = 0;
    attemptNumber = 1;
    normalIndex = 0;

    const badge = document.getElementById('mode-badge');
    if (badge) badge.textContent = quizMode === 'normal' ? '📋 โหมดปกติ' : '🎯 Spaced Rep';

    showScreen('quiz-screen');
    updateHeader();
    loadNextQuestion();
}

function restartQuiz() { showScreen('start-screen'); }

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    window.scrollTo(0, 0);
}

function loadNextQuestion() {
    if (quizMode === 'normal') {
        if (normalIndex >= questions.length) { showResults(); return; }
        currentQuestion = questions[normalIndex];
    } else {
        if (remainingIds.length === 0) { showResults(); return; }
        const shuffled = [...remainingIds].sort(() => Math.random() - 0.5);
        currentQuestion = questions.find(q => q.id === shuffled[0]);
    }
    resetAudio();
    renderQuestion(currentQuestion);
    updateHeader();
    updateProgress();
}

function renderQuestion(q) {
    document.getElementById('question-number').textContent =
        quizMode === 'normal' ? `ข้อที่ ${normalIndex + 1} / ${questions.length}` : `ข้อที่ ${q.id + 1}`;

    const dotsEl = document.getElementById('mastery-dots');
    if (quizMode === 'spaced') {
        dotsEl.style.display = 'flex';
        const m = masteryCount[q.id] || 0;
        document.getElementById('dot-1').className = 'dot' + (m >= 1 ? ' filled' : '');
        document.getElementById('dot-2').className = 'dot' + (m >= 2 ? ' filled' : '');
    } else {
        dotsEl.style.display = 'none';
    }

    document.getElementById('question-text').textContent = q.question;

    const container = document.getElementById('choices-container');
    container.innerHTML = '';
    q.choices.forEach((choiceText, idx) => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.id = `choice-${idx}`;
        btn.dataset.origIdx = idx;
        btn.innerHTML = `<span class="choice-label">${LABELS[idx]}</span><span class="choice-text">${choiceText}</span>`;
        btn.addEventListener('click', () => handleAnswer(idx, btn));
        container.appendChild(btn);
    });

    document.getElementById('explanation-card').style.display = 'none';
    const card = document.getElementById('question-card');
    card.style.animation = 'none';
    void card.offsetWidth;
    card.style.animation = 'fadeInUp 0.4s ease';
}

function handleAnswer(selectedIdx, selectedBtn) {
    const q = currentQuestion;
    const correct = q.correctAnswer;
    const isCorrect = (selectedIdx === correct);
    totalAttempts++;

    document.querySelectorAll('.choice-btn').forEach(btn => {
        btn.disabled = true;
        if (parseInt(btn.dataset.origIdx) === correct) btn.classList.add('correct');
    });

    if (!isCorrect) {
        selectedBtn.classList.add('wrong');
        selectedBtn.classList.add('shake');
        wrongAttempts++;
        if (quizMode === 'spaced') masteryCount[q.id] = 0;
    } else {
        if (quizMode === 'spaced') {
            masteryCount[q.id] = (masteryCount[q.id] || 0) + 1;
            if (masteryCount[q.id] >= 2) remainingIds = remainingIds.filter(id => id !== q.id);
        }
    }

    if (quizMode === 'spaced') {
        const m = masteryCount[q.id];
        document.getElementById('dot-1').className = 'dot' + (m >= 1 ? ' filled' : '');
        document.getElementById('dot-2').className = 'dot' + (m >= 2 ? ' filled' : '');
    }

    showExplanation(q, isCorrect);
    updateProgress();
}

function showExplanation(q, isCorrect) {
    const card = document.getElementById('explanation-card');
    document.getElementById('explanation-icon').textContent = isCorrect ? '✅' : '❌';

    let titleText = '';
    if (quizMode === 'normal') {
        titleText = isCorrect ? '✅ ตอบถูก!' : '❌ ตอบผิด — ดูเฉลยด้านล่างได้เลย';
        card.style.borderColor = isCorrect ? 'rgba(107, 144, 128, 0.35)' : 'rgba(224, 122, 95, 0.35)';
    } else {
        const m = masteryCount[q.id];
        if (!isCorrect) { titleText = '❌ ตอบผิด — จะวนกลับมาใหม่'; card.style.borderColor = 'rgba(224, 122, 95, 0.35)'; }
        else if (m >= 2) { titleText = '🎉 ผ่านแล้ว! ตอบถูก 2/2 ครั้ง'; card.style.borderColor = 'rgba(107, 144, 128, 0.35)'; }
        else { titleText = `✅ ตอบถูก ${m}/2 ครั้ง — ต้องถูกอีกครั้ง!`; card.style.borderColor = 'rgba(59, 130, 246, 0.25)'; }
    }

    document.getElementById('explanation-title').textContent = titleText;
    document.getElementById('explanation-text').textContent = q.explanation;
    setupAudio(q.audioFile);

    const isLast = quizMode === 'normal' ? normalIndex >= questions.length - 1 : remainingIds.length === 0;
    document.getElementById('btn-next-text').textContent = isLast ? 'ดูผลสรุป' : 'ข้อถัดไป';

    card.style.display = 'block';
    setTimeout(() => card.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
}

function setupAudio(filename) {
    const audio = document.getElementById('audio-player');
    audio.src = filename;
    audio.playbackRate = audioSpeed;
    audioPlaying = false;
    audioReady = true;
    document.getElementById('audio-btn-icon').textContent = '▶';
    document.getElementById('audio-btn-text').textContent = 'กดฟังเสียงอธิบาย';
    document.getElementById('btn-play-audio').classList.remove('playing');
    document.getElementById('audio-progress-wrap').style.display = 'none';
    document.getElementById('audio-progress-fill').style.width = '0%';
    document.getElementById('audio-time').textContent = '0:00 / 0:00';
    audio.ontimeupdate = updateAudioProgress;
    audio.onended = () => {
        audioPlaying = false;
        document.getElementById('audio-btn-icon').textContent = '▶';
        document.getElementById('audio-btn-text').textContent = 'เล่นอีกครั้ง';
        document.getElementById('btn-play-audio').classList.remove('playing');
    };
    audio.onloadedmetadata = () => updateAudioProgress();
}

function resetAudio() {
    const audio = document.getElementById('audio-player');
    audio.pause(); audio.src = '';
    audioPlaying = false; audioReady = false;
    document.getElementById('audio-progress-wrap').style.display = 'none';
    document.getElementById('btn-play-audio').classList.remove('playing');
    document.getElementById('audio-btn-icon').textContent = '▶';
    document.getElementById('audio-btn-text').textContent = 'กดฟังเสียงอธิบาย';
}

function toggleAudio() {
    if (!audioReady) return;
    const audio = document.getElementById('audio-player');
    if (audioPlaying) {
        audio.pause(); audioPlaying = false;
        document.getElementById('audio-btn-icon').textContent = '▶';
        document.getElementById('audio-btn-text').textContent = 'กดฟังต่อ';
        document.getElementById('btn-play-audio').classList.remove('playing');
    } else {
        audio.play().then(() => {
            audioPlaying = true;
            document.getElementById('audio-btn-icon').textContent = '⏸';
            document.getElementById('audio-btn-text').textContent = 'กำลังเล่น... (กดเพื่อหยุด)';
            document.getElementById('btn-play-audio').classList.add('playing');
            document.getElementById('audio-progress-wrap').style.display = 'block';
        }).catch(e => console.warn('Audio play failed:', e));
    }
}

function setSpeed(speed) {
    audioSpeed = speed;
    const audio = document.getElementById('audio-player');
    if (audio) audio.playbackRate = speed;
    document.querySelectorAll('.speed-btn').forEach(btn => {
        btn.classList.toggle('active', parseFloat(btn.dataset.speed) === speed);
    });
    localStorage.setItem('quizAudioSpeed_set7', speed);
}

function updateAudioProgress() {
    const audio = document.getElementById('audio-player');
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById('audio-progress-fill').style.width = pct + '%';
    document.getElementById('audio-time').textContent =
        `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
}

function seekAudio(e) {
    const audio = document.getElementById('audio-player');
    const bar = e.currentTarget;
    const rect = bar.getBoundingClientRect();
    audio.currentTime = ((e.clientX - rect.left) / rect.width) * audio.duration;
}

function formatTime(secs) {
    if (isNaN(secs)) return '0:00';
    return `${Math.floor(secs / 60)}:${Math.floor(secs % 60).toString().padStart(2, '0')}`;
}

function nextQuestion() {
    attemptNumber++;
    if (quizMode === 'normal') normalIndex++;
    updateHeader();
    loadNextQuestion();
}

function updateHeader() {
    document.getElementById('mastered-count').textContent =
        quizMode === 'normal' ? normalIndex + 1 : questions.length - remainingIds.length;
    document.getElementById('total-count').textContent = questions.length;
    document.getElementById('attempt-count').textContent = attemptNumber;
}

function updateProgress() {
    const pct = quizMode === 'normal'
        ? (normalIndex / questions.length) * 100
        : ((questions.length - remainingIds.length) / questions.length) * 100;
    document.getElementById('progress-bar').style.width = pct + '%';
}

function showResults() {
    const accuracy = totalAttempts > 0
        ? Math.round(((totalAttempts - wrongAttempts) / totalAttempts) * 100) : 100;
    document.getElementById('result-total-attempts').textContent = totalAttempts;
    document.getElementById('result-wrong').textContent = wrongAttempts;
    document.getElementById('result-accuracy').textContent = accuracy + '%';
    showScreen('result-screen');
}

window.addEventListener('DOMContentLoaded', () => {
    const saved = parseFloat(localStorage.getItem('quizAudioSpeed_set7'));
    if (saved) setSpeed(saved);
});
