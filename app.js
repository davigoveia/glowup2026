/**
 * PROJETO SEM FACE NO ESPELHO — app.js
 * Painel de evolução pessoal — Mobile-first PWA-like app
 */

'use strict';

/* ══════════════════════════════════════
   STATE & STORAGE
══════════════════════════════════════ */

const APP_KEY = 'semFaceApp_v1';

const defaultState = () => ({
  profile: { name: 'Minha Jornada', emoji: '🌟' },
  theme: 'light',
  waterGoal: 8,
  habits: [
    { id: 'h1', name: 'Melhor alimentação', icon: '🥗', category: 'saude', history: {} },
    { id: 'h2', name: 'Beber 2L de água', icon: '💧', category: 'saude', history: {} },
    { id: 'h3', name: 'Treinar', icon: '💪', category: 'saude', history: {} },
    { id: 'h4', name: 'Cuidar da postura', icon: '🧍', category: 'saude', history: {} },
    { id: 'h5', name: 'Cuidar da pele', icon: '✨', category: 'habito', history: {} },
    { id: 'h6', name: 'Mexer menos no celular', icon: '📵', category: 'mente', history: {} },
    { id: 'h7', name: 'Prestar atenção na escola', icon: '📖', category: 'estudo', history: {} },
  ],
  water: {},       // { 'YYYY-MM-DD': number }
  mood: {},        // { 'YYYY-MM-DD': { value: 1-5, emoji: '...' } }
  diary: {},       // { 'YYYY-MM-DD': { day, improved, toImprove, rating, mood } }
  photos: [],      // [ { id, month, dataUrl, note, timestamp } ]
  study: {
    sessions: {},   // { 'YYYY-MM-DD': minutes }
    subjects: [],   // [ { name, minutes, date } ]
    pomodoroSessions: 0,
  },
  lastReset: '',   // date string for daily reset detection
});

let state = {};

function loadState() {
  try {
    const raw = localStorage.getItem(APP_KEY);
    if (raw) {
      state = JSON.parse(raw);
      // Merge missing keys from default
      const def = defaultState();
      for (const k in def) {
        if (!(k in state)) state[k] = def[k];
      }
      // Merge missing habit fields
      state.habits.forEach(h => {
        if (!h.history) h.history = {};
      });
    } else {
      state = defaultState();
    }
  } catch(e) {
    state = defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(APP_KEY, JSON.stringify(state));
  } catch(e) {
    console.warn('Storage error:', e);
  }
}

/* ══════════════════════════════════════
   UTILITIES
══════════════════════════════════════ */

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDateLabel(key) {
  const [y,m,d] = key.split('-');
  const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  return `${d} ${months[parseInt(m)-1]} ${y}`;
}

function getLastNDays(n) {
  const days = [];
  for (let i = n-1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
  }
  return days;
}

function getWeekDays() {
  const days = [];
  const today = new Date();
  const dayOfWeek = today.getDay(); // 0=Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
  }
  return days;
}

function calcStreak() {
  if (!state.habits.length) return 0;
  let streak = 0;
  const today = todayKey();
  let cursor = new Date();
  // Don't count today if not yet completed
  // Walk backwards
  for (let i = 0; i < 365; i++) {
    const d = cursor;
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    if (key === today) {
      const pct = getHabitsCompletedPct(key);
      if (pct >= 50) streak++;
      else if (i > 0) break; // today not done yet, only break if past days failed
    } else {
      const pct = getHabitsCompletedPct(key);
      if (pct >= 50) streak++;
      else break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getHabitsCompletedPct(dateKey) {
  if (!state.habits.length) return 0;
  const done = state.habits.filter(h => h.history[dateKey]).length;
  return Math.round((done / state.habits.length) * 100);
}

function getHabitsCompleted(dateKey) {
  return state.habits.filter(h => h.history[dateKey]).length;
}

function getHabitConsistency(habit) {
  const days = getLastNDays(30);
  const done = days.filter(d => habit.history[d]).length;
  return Math.round((done / 30) * 100);
}

function minsToHM(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

/* ══════════════════════════════════════
   MOTIVATIONAL QUOTES
══════════════════════════════════════ */

const QUOTES = [
  "A disciplina é a ponte entre seus objetivos e suas realizações.",
  "Cada dia é uma nova chance de ser a melhor versão de você.",
  "Pequenas ações consistentes criam grandes transformações.",
  "Você não precisa ser perfeito — só precisa avançar.",
  "Seu futuro eu vai agradecer por tudo que você fez hoje.",
  "A jornada de mil milhas começa com um único passo.",
  "Progresso é progresso, não importa o tamanho.",
  "Você é mais forte do que pensa. Prove isso hoje.",
  "Mude seus hábitos. Mude sua vida. Mude tudo.",
  "O sucesso é a soma de pequenos esforços repetidos dia após dia.",
  "Acredite no processo. Os resultados virão.",
  "Seja a mudança que você quer ver em si mesmo.",
  "Sua melhor fase ainda está por vir. Construa ela agora.",
  "Consistência supera talento quando o talento não é consistente.",
  "Sem desculpas. Apenas resultados.",
];

function getDailyQuote() {
  const idx = new Date().getDate() % QUOTES.length;
  return QUOTES[idx];
}

/* ══════════════════════════════════════
   LOADING SCREEN
══════════════════════════════════════ */

function runLoadingScreen() {
  const screen = document.getElementById('loadingScreen');
  const fill = document.getElementById('loadingBarFill');
  const app = document.getElementById('app');
  let pct = 0;
  const interval = setInterval(() => {
    pct += Math.random() * 18 + 5;
    fill.style.width = Math.min(pct, 95) + '%';
  }, 120);

  setTimeout(() => {
    clearInterval(interval);
    fill.style.width = '100%';
    setTimeout(() => {
      screen.classList.add('fade-out');
      app.style.display = 'flex';
      setTimeout(() => {
        screen.style.display = 'none';
        initApp();
      }, 600);
    }, 300);
  }, 1800);
}

/* ══════════════════════════════════════
   NAVIGATION
══════════════════════════════════════ */

const PAGE_TITLES = {
  dashboard: 'Dashboard', habits: 'Hábitos', evolution: 'Evolução',
  photos: 'Fotos', diary: 'Diário', studies: 'Estudos',
  stats: 'Estatísticas', settings: 'Configurações'
};

let currentPage = 'dashboard';

function navigateTo(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const el = document.getElementById(`page-${page}`);
  if (el) el.classList.add('active');
  const link = document.querySelector(`[data-page="${page}"]`);
  if (link) link.classList.add('active');
  document.getElementById('topbarTitle').textContent = PAGE_TITLES[page] || page;
  currentPage = page;
  closeSidebar();
  // Lazy render pages
  renderPage(page);
}

function renderPage(page) {
  switch(page) {
    case 'dashboard': renderDashboard(); break;
    case 'habits': renderHabits(); break;
    case 'evolution': renderEvolution(); break;
    case 'photos': renderPhotos(); break;
    case 'diary': renderDiary(); break;
    case 'studies': renderStudies(); break;
    case 'stats': renderStats(); break;
    case 'settings': renderSettings(); break;
  }
}

/* ══════════════════════════════════════
   SIDEBAR
══════════════════════════════════════ */

function openSidebar() {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('overlay').classList.add('active');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
}

/* ══════════════════════════════════════
   DASHBOARD
══════════════════════════════════════ */

let weeklyChart = null;

function renderDashboard() {
  const today = todayKey();
  const now = new Date();
  const hour = now.getHours();

  // Greeting
  let greet = 'Boa noite', emoji = '🌙';
  if (hour >= 5 && hour < 12) { greet = 'Bom dia'; emoji = '🌅'; }
  else if (hour >= 12 && hour < 18) { greet = 'Boa tarde'; emoji = '☀️'; }
  else if (hour >= 18 && hour < 22) { greet = 'Boa noite'; emoji = '🌆'; }

  document.getElementById('greetingTime').textContent = greet;
  document.getElementById('greetingName').textContent = `${state.profile.name} ${state.profile.emoji}`;
  document.getElementById('greetingEmoji').textContent = emoji;
  document.getElementById('motivationalQuote').textContent = `"${getDailyQuote()}"`;

  // Stats
  const streak = calcStreak();
  document.getElementById('dashStreak').textContent = streak;
  const completed = getHabitsCompleted(today);
  document.getElementById('dashHabitsToday').textContent = `${completed}/${state.habits.length}`;

  const waterToday = state.water[today] || 0;
  document.getElementById('dashWater').textContent = `${(waterToday * 0.25).toFixed(1)}L`;

  const studyToday = state.study.sessions[today] || 0;
  document.getElementById('dashStudyTime').textContent = studyToday < 60 ? `${studyToday}min` : `${Math.floor(studyToday/60)}h`;

  // Progress bar
  const pct = state.habits.length ? Math.round((completed / state.habits.length) * 100) : 0;
  document.getElementById('dashProgressPct').textContent = `${pct}%`;
  document.getElementById('dashProgressBar').style.width = `${pct}%`;
  const labels = ['Vamos lá! Comece agora 💪', 'Aquecendo os motores 🔥', 'Na metade! Continue assim 🌟', 'Quase lá! Não para agora ⚡', 'Incrível! Dia perfeito 🏆'];
  document.getElementById('dashProgressLabel').textContent = labels[Math.min(Math.floor(pct/25), 4)];

  // Sidebar info
  document.getElementById('sidebarUsername').textContent = state.profile.name;
  document.getElementById('sidebarStreak').textContent = `🔥 ${streak} dias seguidos`;
  document.getElementById('sidebarAvatar').textContent = state.profile.emoji;

  // Mood
  renderMoodSelector();

  // Water glasses
  renderWaterGlasses();

  // Consistency grid
  renderConsistencyGrid('consistencyGrid');

  // Weekly chart
  renderWeeklyChart();
}

function renderMoodSelector() {
  const today = todayKey();
  const todayMood = state.mood[today];
  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.classList.toggle('selected', todayMood && todayMood.value == btn.dataset.mood);
  });
}

function renderWaterGlasses() {
  const today = todayKey();
  const goal = state.waterGoal || 8;
  const current = state.water[today] || 0;
  const container = document.getElementById('waterGlasses');
  container.innerHTML = '';
  for (let i = 0; i < goal; i++) {
    const g = document.createElement('div');
    g.className = `water-glass${i < current ? ' filled' : ''}`;
    g.dataset.idx = i;
    g.title = `Copo ${i+1}`;
    g.addEventListener('click', () => toggleWaterGlass(i));
    container.appendChild(g);
  }
  document.getElementById('waterAmount').textContent = `${current} / ${goal} copos`;
  document.getElementById('waterBarFill').style.width = `${(current/goal)*100}%`;
  document.getElementById('dashWater').textContent = `${(current * 0.25).toFixed(1)}L`;
}

function toggleWaterGlass(idx) {
  const today = todayKey();
  const current = state.water[today] || 0;
  const goal = state.waterGoal || 8;
  if (idx < current) {
    state.water[today] = idx;
  } else {
    state.water[today] = Math.min(idx + 1, goal);
  }
  saveState();
  renderWaterGlasses();
  if (state.water[today] >= goal) showToast('💧 Meta de água atingida! Excelente!', 'success');
}

function renderConsistencyGrid(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = '';
  const days = getLastNDays(30);
  days.forEach(key => {
    const cell = document.createElement('div');
    cell.className = 'day-cell';
    const pct = getHabitsCompletedPct(key);
    if (pct === 0) cell.classList.add('day-cell--0');
    else if (pct < 50) cell.classList.add('day-cell--low');
    else if (pct < 100) cell.classList.add('day-cell--mid');
    else cell.classList.add('day-cell--high');
    cell.title = `${formatDateLabel(key)}: ${pct}%`;
    container.appendChild(cell);
  });
}

function renderWeeklyChart() {
  const ctx = document.getElementById('weeklyChart');
  if (!ctx) return;
  if (weeklyChart) { weeklyChart.destroy(); weeklyChart = null; }
  const weekDays = getWeekDays();
  const labels = weekDays.map(k => {
    const d = new Date(k + 'T00:00:00');
    return ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d.getDay()];
  });
  const data = weekDays.map(k => getHabitsCompletedPct(k));
  weeklyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: '% hábitos',
        data,
        backgroundColor: data.map(v => v >= 80 ? '#6BC46A' : v >= 40 ? '#E07B39' : '#C0B8B0'),
        borderRadius: 8,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 100, ticks: { callback: v => v+'%', color: '#9C9186', font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
        x: { ticks: { color: '#9C9186', font: { size: 11 } }, grid: { display: false } }
      }
    }
  });
}

/* ══════════════════════════════════════
   HABITS
══════════════════════════════════════ */

function renderHabits() {
  const today = todayKey();
  const d = new Date();
  const months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const days = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
  document.getElementById('habitsDate').textContent = `${days[d.getDay()]}, ${d.getDate()} de ${months[d.getMonth()]}`;

  const list = document.getElementById('habitsList');
  list.innerHTML = '';

  state.habits.forEach(habit => {
    const done = !!habit.history[today];
    const consistency = getHabitConsistency(habit);
    const catLabels = { saude:'🏃 Saúde', mente:'🧠 Mente', estudo:'📚 Estudo', habito:'⭐ Hábito' };

    const item = document.createElement('div');
    item.className = `habit-item${done ? ' completed' : ''}`;
    item.dataset.id = habit.id;

    item.innerHTML = `
      <div class="habit-checkbox ${done ? 'checked' : ''}" data-habit="${habit.id}">
        ${done ? '✓' : ''}
      </div>
      <div class="habit-icon">${habit.icon}</div>
      <div class="habit-body">
        <div class="habit-name">${habit.name}</div>
        <div class="habit-meta">
          <span class="habit-category">${catLabels[habit.category] || habit.category}</span>
          <span class="habit-consistency">${consistency}% consistência</span>
        </div>
      </div>
      <div class="habit-actions">
        <button class="habit-action-btn" data-edit="${habit.id}" title="Editar">✏️</button>
        <button class="habit-action-btn" data-delete="${habit.id}" title="Remover">🗑️</button>
      </div>
    `;
    list.appendChild(item);
  });

  updateHabitsProgress();
}

function toggleHabit(id) {
  const today = todayKey();
  const habit = state.habits.find(h => h.id === id);
  if (!habit) return;
  habit.history[today] = !habit.history[today];
  if (!habit.history[today]) delete habit.history[today];
  saveState();
  renderHabits();
  updateDashboardStats();
  if (habit.history[today]) {
    celebrate();
    const done = getHabitsCompleted(today);
    if (done === state.habits.length) {
      showToast('🏆 Todos os hábitos concluídos! Dia perfeito!', 'success');
    } else {
      showToast(`✅ ${habit.name} concluído!`, 'success');
    }
  }
}

function updateHabitsProgress() {
  const today = todayKey();
  const completed = getHabitsCompleted(today);
  const total = state.habits.length;
  const pct = total ? Math.round((completed/total)*100) : 0;
  document.getElementById('habitsPct').textContent = `${pct}%`;
  document.getElementById('habitsProgressBarFill').style.width = `${pct}%`;
  document.getElementById('habitsCompletedLabel').textContent = `${completed} de ${total} concluídos`;
}

function updateDashboardStats() {
  if (currentPage === 'dashboard') renderDashboard();
}

function deleteHabit(id) {
  showConfirm('Remover hábito?', 'Este hábito e seu histórico serão removidos.', () => {
    state.habits = state.habits.filter(h => h.id !== id);
    saveState();
    renderHabits();
    showToast('Hábito removido.', 'error');
  });
}

let editingHabitId = null;

function editHabit(id) {
  const habit = state.habits.find(h => h.id === id);
  if (!habit) return;
  editingHabitId = id;
  document.getElementById('habitNameInput').value = habit.name;
  document.getElementById('habitCategoryInput').value = habit.category;
  document.getElementById('habitIconInput').value = habit.icon;
  openModal('addHabitModal');
}

/* ══════════════════════════════════════
   EVOLUTION
══════════════════════════════════════ */

let evoWeekChart = null, monthlyChart = null;

function renderEvolution() {
  const today = todayKey();
  const streak = calcStreak();
  const days30 = getLastNDays(30);
  const activeDays = days30.filter(k => getHabitsCompletedPct(k) >= 50).length;
  const avgPct = days30.length ? Math.round(days30.reduce((a,k) => a + getHabitsCompletedPct(k), 0) / days30.length) : 0;

  // Stats grid
  const grid = document.getElementById('evoStatsGrid');
  grid.innerHTML = `
    <div class="evo-stat"><div class="evo-stat-val">${streak}</div><div class="evo-stat-label">Streak atual 🔥</div></div>
    <div class="evo-stat"><div class="evo-stat-val">${activeDays}</div><div class="evo-stat-label">Dias ativos (30d)</div></div>
    <div class="evo-stat"><div class="evo-stat-val">${avgPct}%</div><div class="evo-stat-label">Média 30 dias</div></div>
  `;

  // Week chart
  const ctx1 = document.getElementById('evolutionWeekChart');
  if (ctx1) {
    if (evoWeekChart) { evoWeekChart.destroy(); evoWeekChart = null; }
    const weeks = [];
    const weekLabels = [];
    for (let w = 3; w >= 0; w--) {
      const start = new Date(); start.setDate(start.getDate() - (w * 7 + 6));
      const wDays = [];
      for (let d = 0; d < 7; d++) {
        const dd = new Date(start); dd.setDate(start.getDate() + d);
        const k = `${dd.getFullYear()}-${String(dd.getMonth()+1).padStart(2,'0')}-${String(dd.getDate()).padStart(2,'0')}`;
        wDays.push(k);
      }
      const avg = Math.round(wDays.reduce((a,k) => a + getHabitsCompletedPct(k), 0) / 7);
      weeks.push(avg);
      weekLabels.push(`Sem ${4-w}`);
    }
    evoWeekChart = new Chart(ctx1, {
      type: 'line',
      data: {
        labels: weekLabels,
        datasets: [{
          label: '% média', data: weeks,
          borderColor: '#E07B39', backgroundColor: 'rgba(224,123,57,0.12)',
          tension: 0.4, fill: true, pointBackgroundColor: '#E07B39',
          pointRadius: 5, pointHoverRadius: 7, borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: v => v+'%', color: '#9C9186', font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { ticks: { color: '#9C9186', font: { size: 11 } }, grid: { display: false } }
        }
      }
    });
  }

  // Top habits
  const sorted = [...state.habits].map(h => ({...h, cons: getHabitConsistency(h)})).sort((a,b) => b.cons - a.cons);
  const top = document.getElementById('topHabits');
  top.innerHTML = sorted.slice(0,5).map(h => `
    <div class="habit-rank-item">
      <div class="habit-rank-icon">${h.icon}</div>
      <div class="habit-rank-body">
        <div class="habit-rank-name">${h.name}</div>
        <div class="habit-rank-bar-track"><div class="habit-rank-bar-fill" style="width:${h.cons}%"></div></div>
      </div>
      <div class="habit-rank-pct">${h.cons}%</div>
    </div>
  `).join('') || '<p class="empty-state">Sem dados ainda.</p>';

  const worst = document.getElementById('worstHabits');
  worst.innerHTML = sorted.slice(-Math.min(3, sorted.length)).reverse().map(h => `
    <div class="habit-rank-item">
      <div class="habit-rank-icon">${h.icon}</div>
      <div class="habit-rank-body">
        <div class="habit-rank-name">${h.name}</div>
        <div class="habit-rank-bar-track"><div class="habit-rank-bar-fill" style="width:${h.cons}%; background: linear-gradient(90deg, #E07B39, #F5A470)"></div></div>
      </div>
      <div class="habit-rank-pct" style="color:var(--orange)">${h.cons}%</div>
    </div>
  `).join('') || '<p class="empty-state">Sem dados ainda.</p>';

  // Monthly chart
  const ctx2 = document.getElementById('monthlyChart');
  if (ctx2) {
    if (monthlyChart) { monthlyChart.destroy(); monthlyChart = null; }
    const days = getLastNDays(30);
    const monthData = days.map(k => getHabitsCompletedPct(k));
    const monthLabels = days.map((k,i) => i % 5 === 0 ? k.slice(8) : '');
    monthlyChart = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: days.map(k => k.slice(8)),
        datasets: [{
          label: '%', data: monthData,
          backgroundColor: monthData.map(v => v >= 80 ? '#6BC46A' : v >= 40 ? '#E07B39' : '#C0B8B0'),
          borderRadius: 4, borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: v => v+'%', color: '#9C9186', font: { size: 9 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { ticks: { color: '#9C9186', font: { size: 9 }, maxRotation: 0 }, grid: { display: false } }
        }
      }
    });
  }
}

/* ══════════════════════════════════════
   PHOTOS
══════════════════════════════════════ */

function renderPhotos() {
  const timeline = document.getElementById('photosTimeline');
  if (!state.photos.length) {
    timeline.innerHTML = '<p class="empty-state">Nenhuma foto ainda. Comece registrando seu ponto de partida! 💪</p>';
    document.getElementById('compareSection').style.display = 'none';
    return;
  }

  timeline.innerHTML = state.photos.map(p => `
    <div class="photo-entry">
      <div class="photo-month-label">
        📅 ${p.month}
        <button class="delete-photo-btn" data-photoid="${p.id}" title="Remover foto">🗑️</button>
      </div>
      <img class="photo-img" src="${p.dataUrl}" alt="Foto de ${p.month}" loading="lazy" />
      ${p.note ? `<p class="photo-note">"${p.note}"</p>` : ''}
    </div>
  `).join('');

  timeline.querySelectorAll('.delete-photo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      showConfirm('Remover foto?', 'Esta foto será removida permanentemente.', () => {
        state.photos = state.photos.filter(p => p.id !== btn.dataset.photoid);
        saveState();
        renderPhotos();
        showToast('Foto removida.', 'error');
      });
    });
  });

  // Compare section
  if (state.photos.length >= 2) {
    document.getElementById('compareSection').style.display = 'block';
    const fromSel = document.getElementById('compareFrom');
    const toSel = document.getElementById('compareTo');
    const opts = state.photos.map(p => `<option value="${p.id}">${p.month}</option>`).join('');
    fromSel.innerHTML = opts;
    toSel.innerHTML = opts;
    if (state.photos.length > 1) toSel.selectedIndex = state.photos.length - 1;
    renderCompare();
    fromSel.addEventListener('change', renderCompare);
    toSel.addEventListener('change', renderCompare);
  }
}

function renderCompare() {
  const fromId = document.getElementById('compareFrom').value;
  const toId = document.getElementById('compareTo').value;
  const fromPhoto = state.photos.find(p => p.id === fromId);
  const toPhoto = state.photos.find(p => p.id === toId);
  const display = document.getElementById('compareDisplay');
  if (fromPhoto && toPhoto) {
    display.innerHTML = `
      <div><p style="text-align:center;font-size:.8rem;font-weight:600;color:var(--text3);margin-bottom:6px">${fromPhoto.month}</p><img src="${fromPhoto.dataUrl}" style="width:100%;border-radius:12px" /></div>
      <div><p style="text-align:center;font-size:.8rem;font-weight:600;color:var(--text3);margin-bottom:6px">${toPhoto.month}</p><img src="${toPhoto.dataUrl}" style="width:100%;border-radius:12px" /></div>
    `;
  }
}

/* ══════════════════════════════════════
   DIARY
══════════════════════════════════════ */

let diaryRating = 0, diaryMoodSelected = '';

function renderDiary() {
  const today = todayKey();
  const d = new Date();
  const months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  document.getElementById('diaryDate').textContent = `${d.getDate()} de ${months[d.getMonth()]}`;

  // Load today's entry if exists
  const existing = state.diary[today];
  if (existing) {
    document.getElementById('diaryDay').value = existing.day || '';
    document.getElementById('diaryImproved').value = existing.improved || '';
    document.getElementById('diaryToImprove').value = existing.toImprove || '';
    diaryRating = existing.rating || 0;
    diaryMoodSelected = existing.mood || '';
  } else {
    document.getElementById('diaryDay').value = '';
    document.getElementById('diaryImproved').value = '';
    document.getElementById('diaryToImprove').value = '';
    diaryRating = 0;
    diaryMoodSelected = '';
  }
  updateRatingDisplay();
  updateMoodDisplay();

  // History
  const hist = document.getElementById('diaryHistoryList');
  const entries = Object.entries(state.diary).sort((a,b) => b[0].localeCompare(a[0])).slice(0,10);
  if (!entries.length) {
    hist.innerHTML = '<p class="empty-state">Nenhuma entrada ainda. Comece hoje!</p>';
    return;
  }
  hist.innerHTML = entries.map(([key, entry]) => `
    <div class="diary-entry">
      <div class="diary-entry-date">
        ${formatDateLabel(key)}
        <span class="diary-entry-rating">${'⭐'.repeat(Math.ceil(entry.rating/2))}</span>
        <span class="diary-entry-mood">${entry.mood || ''}</span>
        <span style="margin-left:auto;color:var(--orange);font-weight:700">${entry.rating}/10</span>
      </div>
      ${entry.day ? `<div class="diary-entry-section"><div class="diary-entry-label">Como foi o dia</div><div class="diary-entry-text">${entry.day}</div></div>` : ''}
      ${entry.improved ? `<div class="diary-entry-section"><div class="diary-entry-label">Melhorei</div><div class="diary-entry-text">${entry.improved}</div></div>` : ''}
      ${entry.toImprove ? `<div class="diary-entry-section"><div class="diary-entry-label">A melhorar</div><div class="diary-entry-text">${entry.toImprove}</div></div>` : ''}
    </div>
  `).join('');
}

function updateRatingDisplay() {
  const stars = document.querySelectorAll('#diaryRating span');
  stars.forEach(s => s.classList.toggle('active', parseInt(s.dataset.v) <= diaryRating));
  document.getElementById('ratingValue').textContent = `${diaryRating}/10`;
}

function updateMoodDisplay() {
  document.querySelectorAll('#diaryMood span').forEach(s => {
    s.classList.toggle('selected', s.dataset.m === diaryMoodSelected);
  });
}

/* ══════════════════════════════════════
   STUDIES — POMODORO
══════════════════════════════════════ */

let pomodoroInterval = null;
let pomodoroRunning = false;
let pomodoroSeconds = 25 * 60;
let pomodoroTotalSeconds = 25 * 60;
let pomodoroSessionCount = 1;
let studyChart = null;

function renderStudies() {
  updateStudyStats();
  renderStudyChart();
  renderSubjects();
}

function updateStudyStats() {
  const today = todayKey();
  const todayMins = state.study.sessions[today] || 0;
  const weekDays = getWeekDays();
  const weekMins = weekDays.reduce((a, k) => a + (state.study.sessions[k] || 0), 0);
  const allSessions = Object.values(state.study.sessions);
  const best = allSessions.length ? Math.max(...allSessions) : 0;

  document.getElementById('studyToday').textContent = minsToHM(todayMins);
  document.getElementById('studyWeek').textContent = minsToHM(weekMins);
  document.getElementById('studyBest').textContent = minsToHM(best);
  document.getElementById('dashStudyTime').textContent = todayMins < 60 ? `${todayMins}min` : `${Math.floor(todayMins/60)}h`;
}

function renderStudyChart() {
  const ctx = document.getElementById('studyChart');
  if (!ctx) return;
  if (studyChart) { studyChart.destroy(); studyChart = null; }
  const weekDays = getWeekDays();
  const labels = weekDays.map(k => {
    const d = new Date(k + 'T00:00:00');
    return ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'][d.getDay()];
  });
  const data = weekDays.map(k => state.study.sessions[k] || 0);
  studyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'minutos', data,
        backgroundColor: '#5BA4CF88',
        borderColor: '#5BA4CF',
        borderWidth: 2, borderRadius: 8, borderSkipped: false,
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, ticks: { callback: v => v+'m', color: '#9C9186', font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
        x: { ticks: { color: '#9C9186', font: { size: 11 } }, grid: { display: false } }
      }
    }
  });
}

function renderSubjects() {
  const today = todayKey();
  const todaySubjects = state.study.subjects.filter(s => s.date === today);
  const list = document.getElementById('subjectsList');
  list.innerHTML = todaySubjects.map(s => `
    <div class="subject-item">
      <span>📝 ${s.name}</span>
      <span class="subject-time">+${s.minutes}min</span>
    </div>
  `).join('') || '<p style="font-size:.8rem;color:var(--text3)">Nenhuma matéria registrada hoje.</p>';
}

function startPomodoro() {
  if (pomodoroRunning) {
    clearInterval(pomodoroInterval);
    pomodoroRunning = false;
    document.getElementById('pomodoroStart').textContent = '▶ Continuar';
    return;
  }
  pomodoroRunning = true;
  document.getElementById('pomodoroStart').textContent = '⏸ Pausar';
  pomodoroInterval = setInterval(() => {
    pomodoroSeconds--;
    updatePomodoroDisplay();
    if (pomodoroSeconds <= 0) {
      clearInterval(pomodoroInterval);
      pomodoroRunning = false;
      document.getElementById('pomodoroStart').textContent = '▶ Iniciar';
      // Add study time
      const today = todayKey();
      const mins = Math.round(pomodoroTotalSeconds / 60);
      state.study.sessions[today] = (state.study.sessions[today] || 0) + mins;
      state.study.pomodoroSessions++;
      pomodoroSessionCount++;
      document.getElementById('pomodoroSession').textContent = `Sessão #${pomodoroSessionCount}`;
      saveState();
      updateStudyStats();
      renderStudyChart();
      showToast(`🍅 Sessão completa! +${mins}min registrados!`, 'success');
      celebrate();
    }
  }, 1000);
}

function resetPomodoro() {
  clearInterval(pomodoroInterval);
  pomodoroRunning = false;
  document.getElementById('pomodoroStart').textContent = '▶ Iniciar';
  updatePomodoroDisplay();
}

function updatePomodoroDisplay() {
  const mins = Math.floor(pomodoroSeconds / 60);
  const secs = pomodoroSeconds % 60;
  document.getElementById('pomodoroTime').textContent = `${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}`;
  // Ring
  const circumference = 2 * Math.PI * 54; // 339.3
  const progress = pomodoroSeconds / pomodoroTotalSeconds;
  const offset = circumference * (1 - progress);
  document.getElementById('pomodoroRing').style.strokeDashoffset = offset;
}

/* ══════════════════════════════════════
   STATS
══════════════════════════════════════ */

let statsWeekChart = null, moodChart = null;

function renderStats() {
  const today = todayKey();
  const days30 = getLastNDays(30);
  const streak = calcStreak();
  const activeDays = days30.filter(k => getHabitsCompletedPct(k) >= 50).length;
  const avgPct = days30.length ? Math.round(days30.reduce((a,k) => a + getHabitsCompletedPct(k), 0) / days30.length) : 0;
  const totalStudy = Object.values(state.study.sessions).reduce((a,b) => a+b, 0);

  document.getElementById('statsOverview').innerHTML = `
    <div class="stats-card"><div class="stats-card-val" style="color:var(--orange)">${streak}</div><div class="stats-card-label">🔥 Streak atual</div></div>
    <div class="stats-card"><div class="stats-card-val" style="color:var(--green)">${avgPct}%</div><div class="stats-card-label">📊 Média 30 dias</div></div>
    <div class="stats-card"><div class="stats-card-val" style="color:var(--blue)">${activeDays}</div><div class="stats-card-label">✅ Dias ativos</div></div>
    <div class="stats-card"><div class="stats-card-val" style="color:var(--purple)">${minsToHM(totalStudy)}</div><div class="stats-card-label">📚 Total estudado</div></div>
  `;

  renderConsistencyGrid('statsConsistencyGrid');

  // Week chart
  const ctx1 = document.getElementById('statsWeekChart');
  if (ctx1) {
    if (statsWeekChart) { statsWeekChart.destroy(); statsWeekChart = null; }
    const weeks = [];
    const weekLabels = [];
    for (let w = 3; w >= 0; w--) {
      const start = new Date(); start.setDate(start.getDate() - (w * 7 + 6));
      const wDays = [];
      for (let d = 0; d < 7; d++) {
        const dd = new Date(start); dd.setDate(start.getDate() + d);
        const k = `${dd.getFullYear()}-${String(dd.getMonth()+1).padStart(2,'0')}-${String(dd.getDate()).padStart(2,'0')}`;
        wDays.push(k);
      }
      const avg = Math.round(wDays.reduce((a,k) => a + getHabitsCompletedPct(k), 0) / 7);
      weeks.push(avg);
      weekLabels.push(`Sem ${4-w}`);
    }
    statsWeekChart = new Chart(ctx1, {
      type: 'line',
      data: {
        labels: weekLabels,
        datasets: [{
          label: '% média', data: weeks,
          borderColor: '#6BC46A', backgroundColor: 'rgba(107,196,106,0.12)',
          tension: 0.4, fill: true, pointBackgroundColor: '#6BC46A',
          pointRadius: 5, borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { callback: v => v+'%', color: '#9C9186', font: { size: 10 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { ticks: { color: '#9C9186', font: { size: 11 } }, grid: { display: false } }
        }
      }
    });
  }

  // Habits ranking
  const ranked = [...state.habits].map(h => ({...h, cons: getHabitConsistency(h)})).sort((a,b) => b.cons - a.cons);
  document.getElementById('habitsRanking').innerHTML = ranked.map((h,i) => `
    <div class="habit-rank-item">
      <div style="width:24px;text-align:center;font-weight:700;font-size:.85rem;color:var(--text3)">${i+1}</div>
      <div class="habit-rank-icon">${h.icon}</div>
      <div class="habit-rank-body">
        <div class="habit-rank-name">${h.name}</div>
        <div class="habit-rank-bar-track"><div class="habit-rank-bar-fill" style="width:${h.cons}%;background:${h.cons>=70?'linear-gradient(90deg,#6BC46A,#90EE90)':'linear-gradient(90deg,#E07B39,#F5A470)'}"></div></div>
      </div>
      <div class="habit-rank-pct" style="color:${h.cons>=70?'var(--green)':'var(--orange)'}">${h.cons}%</div>
    </div>
  `).join('') || '<p class="empty-state">Sem dados ainda.</p>';

  // Mood chart
  const ctx2 = document.getElementById('moodChart');
  if (ctx2) {
    if (moodChart) { moodChart.destroy(); moodChart = null; }
    const last14 = getLastNDays(14);
    const moodData = last14.map(k => state.mood[k] ? state.mood[k].value : null);
    moodChart = new Chart(ctx2, {
      type: 'line',
      data: {
        labels: last14.map(k => k.slice(8)),
        datasets: [{
          label: 'Humor', data: moodData,
          borderColor: '#9F7AEA', backgroundColor: 'rgba(159,122,234,0.12)',
          tension: 0.4, fill: true, pointBackgroundColor: '#9F7AEA',
          pointRadius: 4, borderWidth: 2, spanGaps: true
        }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 1, max: 5, ticks: { stepSize: 1, callback: v => ['','😩','😔','😐','😊','🤩'][v], color: '#9C9186', font: { size: 11 } }, grid: { color: 'rgba(0,0,0,0.05)' } },
          x: { ticks: { color: '#9C9186', font: { size: 9 }, maxRotation: 0 }, grid: { display: false } }
        }
      }
    });
  }
}

/* ══════════════════════════════════════
   SETTINGS
══════════════════════════════════════ */

function renderSettings() {
  document.getElementById('settingsName').value = state.profile.name || '';
  document.getElementById('settingsEmoji').value = state.profile.emoji || '🌟';
  document.getElementById('settingsWaterGoal').value = state.waterGoal || 8;
  document.getElementById('darkModeToggle').checked = state.theme === 'dark';
}

/* ══════════════════════════════════════
   MODALS
══════════════════════════════════════ */

function openModal(id) {
  document.getElementById(id).classList.add('open');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

let confirmCallback = null;

function showConfirm(title, text, cb) {
  document.getElementById('confirmTitle').textContent = title;
  document.getElementById('confirmText').textContent = text;
  confirmCallback = cb;
  openModal('confirmModal');
}

/* ══════════════════════════════════════
   TOAST & CELEBRATE
══════════════════════════════════════ */

function showToast(msg, type = 'info') {
  const container = document.getElementById('toastContainer');
  // Remove qualquer toast existente imediatamente antes de adicionar novo
  container.querySelectorAll('.toast').forEach(t => t.remove());
  const toast = document.createElement('div');
  toast.className = `toast${type !== 'info' ? ' '+type : ''}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2800);
}

function celebrate() {
  const colors = ['#E07B39','#6BC46A','#5BA4CF','#9F7AEA','#FFD700'];
  for (let i = 0; i < 16; i++) {
    setTimeout(() => {
      const p = document.createElement('div');
      p.className = 'celebrate-particle';
      const size = Math.random() * 12 + 6;
      p.style.cssText = `
        width:${size}px; height:${size}px;
        background:${colors[Math.floor(Math.random()*colors.length)]};
        left:${20 + Math.random()*60}vw;
        top:${60 + Math.random()*20}vh;
      `;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1000);
    }, i * 50);
  }
}

/* ══════════════════════════════════════
   THEME
══════════════════════════════════════ */

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  state.theme = theme;
  document.getElementById('darkToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
  document.getElementById('darkModeToggle').checked = theme === 'dark';
  // Update chart defaults
  Chart.defaults.color = theme === 'dark' ? '#9C9186' : '#9C9186';
}

/* ══════════════════════════════════════
   SIDEBAR QUOTE ROTATION
══════════════════════════════════════ */

function updateSidebarQuote() {
  document.getElementById('sidebarQuote').textContent = `"${getDailyQuote()}"`;
}

/* ══════════════════════════════════════
   INIT & EVENT LISTENERS
══════════════════════════════════════ */

function initApp() {
  loadState();
  applyTheme(state.theme);
  updateSidebarQuote();

  // Navigation
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      navigateTo(link.dataset.page);
    });
  });

  // Sidebar
  document.getElementById('menuBtn').addEventListener('click', openSidebar);
  document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
  document.getElementById('overlay').addEventListener('click', closeSidebar);

  // Dark mode
  document.getElementById('darkToggle').addEventListener('click', () => {
    const newTheme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
    saveState();
    showToast(newTheme === 'dark' ? '🌙 Modo escuro ativado' : '☀️ Modo claro ativado');
  });

  // Mood buttons
  document.getElementById('moodOptions').addEventListener('click', e => {
    const btn = e.target.closest('.mood-btn');
    if (!btn) return;
    const today = todayKey();
    state.mood[today] = { value: parseInt(btn.dataset.mood), emoji: btn.dataset.emoji };
    saveState();
    renderMoodSelector();
    showToast(`Humor registrado: ${btn.dataset.emoji}`, 'success');
  });

  // HABITS LIST — listener único, registrado uma só vez aqui
  document.getElementById('habitsList').addEventListener('click', e => {
    const chk = e.target.closest('[data-habit]');
    if (chk) { toggleHabit(chk.dataset.habit); return; }
    const del = e.target.closest('[data-delete]');
    if (del) { deleteHabit(del.dataset.delete); return; }
    const edit = e.target.closest('[data-edit]');
    if (edit) { editHabit(edit.dataset.edit); return; }
  });

  // ADD HABIT MODAL
  document.getElementById('addHabitBtn').addEventListener('click', () => {
    editingHabitId = null;
    document.getElementById('habitNameInput').value = '';
    document.getElementById('habitCategoryInput').value = 'saude';
    document.getElementById('habitIconInput').value = '';
    openModal('addHabitModal');
  });

  document.getElementById('cancelHabit').addEventListener('click', () => closeModal('addHabitModal'));

  document.getElementById('confirmHabit').addEventListener('click', () => {
    const name = document.getElementById('habitNameInput').value.trim();
    const category = document.getElementById('habitCategoryInput').value;
    const icon = document.getElementById('habitIconInput').value.trim() || '⭐';
    if (!name) { showToast('Digite o nome do hábito.', 'error'); return; }

    if (editingHabitId) {
      const habit = state.habits.find(h => h.id === editingHabitId);
      if (habit) { habit.name = name; habit.category = category; habit.icon = icon; }
      showToast('✏️ Hábito atualizado!', 'success');
    } else {
      state.habits.push({
        id: 'h' + Date.now(),
        name, icon, category, history: {}
      });
      showToast('✅ Hábito adicionado!', 'success');
    }
    saveState();
    closeModal('addHabitModal');
    renderHabits();
    editingHabitId = null;
  });

  // Close modal on overlay click
  document.getElementById('addHabitModal').addEventListener('click', e => {
    if (e.target === document.getElementById('addHabitModal')) closeModal('addHabitModal');
  });

  // PHOTOS
  document.getElementById('addPhotoBtn').addEventListener('click', () => openModal('addPhotoModal'));
  document.getElementById('cancelPhoto').addEventListener('click', () => closeModal('addPhotoModal'));
  document.getElementById('confirmPhoto').addEventListener('click', () => {
    const month = document.getElementById('photoMonthInput').value;
    const file = document.getElementById('photoFileInput').files[0];
    const note = document.getElementById('photoNoteInput').value.trim();
    if (!file) { showToast('Selecione uma foto.', 'error'); return; }
    const reader = new FileReader();
    reader.onload = e => {
      state.photos.push({ id: 'p' + Date.now(), month, dataUrl: e.target.result, note, timestamp: Date.now() });
      state.photos.sort((a,b) => {
        const months = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
        return months.indexOf(a.month) - months.indexOf(b.month);
      });
      saveState();
      closeModal('addPhotoModal');
      renderPhotos();
      showToast('📸 Foto salva com sucesso!', 'success');
      document.getElementById('photoFileInput').value = '';
      document.getElementById('photoNoteInput').value = '';
    };
    reader.readAsDataURL(file);
  });
  document.getElementById('addPhotoModal').addEventListener('click', e => {
    if (e.target === document.getElementById('addPhotoModal')) closeModal('addPhotoModal');
  });

  // DIARY
  document.querySelectorAll('#diaryRating span').forEach(s => {
    s.addEventListener('click', () => {
      diaryRating = parseInt(s.dataset.v);
      updateRatingDisplay();
    });
  });

  document.querySelectorAll('#diaryMood span').forEach(s => {
    s.addEventListener('click', () => {
      diaryMoodSelected = s.dataset.m;
      updateMoodDisplay();
    });
  });

  document.getElementById('saveDiaryBtn').addEventListener('click', () => {
    const today = todayKey();
    const day = document.getElementById('diaryDay').value.trim();
    const improved = document.getElementById('diaryImproved').value.trim();
    const toImprove = document.getElementById('diaryToImprove').value.trim();
    state.diary[today] = { day, improved, toImprove, rating: diaryRating, mood: diaryMoodSelected };
    // Also update mood from diary
    if (diaryMoodSelected) {
      const moodMap = { '🤩':5,'😊':4,'😐':3,'😔':2,'😩':1 };
      if (moodMap[diaryMoodSelected]) {
        state.mood[today] = { value: moodMap[diaryMoodSelected], emoji: diaryMoodSelected };
      }
    }
    saveState();
    renderDiary();
    showToast('📖 Entrada do diário salva!', 'success');
    celebrate();
  });

  // POMODORO
  document.getElementById('pomodoroStart').addEventListener('click', startPomodoro);
  document.getElementById('pomodoroReset').addEventListener('click', () => {
    resetPomodoro();
    pomodoroSeconds = pomodoroTotalSeconds;
    updatePomodoroDisplay();
  });

  document.querySelectorAll('.pomo-mode').forEach(btn => {
    btn.addEventListener('click', () => {
      if (pomodoroRunning) return;
      document.querySelectorAll('.pomo-mode').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const mins = parseInt(btn.dataset.mins);
      pomodoroTotalSeconds = mins * 60;
      pomodoroSeconds = pomodoroTotalSeconds;
      updatePomodoroDisplay();
    });
  });

  // Log subject
  document.getElementById('logSubjectBtn').addEventListener('click', () => {
    const name = document.getElementById('subjectName').value.trim();
    const mins = parseInt(document.getElementById('subjectMinutes').value) || 0;
    if (!name || mins <= 0) { showToast('Preencha a matéria e os minutos.', 'error'); return; }
    const today = todayKey();
    state.study.subjects.push({ name, minutes: mins, date: today });
    state.study.sessions[today] = (state.study.sessions[today] || 0) + mins;
    saveState();
    document.getElementById('subjectName').value = '';
    document.getElementById('subjectMinutes').value = '';
    renderSubjects();
    updateStudyStats();
    renderStudyChart();
    showToast(`📚 +${mins}min de ${name} registrado!`, 'success');
  });

  // SETTINGS
  document.getElementById('saveProfileBtn').addEventListener('click', () => {
    const name = document.getElementById('settingsName').value.trim() || 'Minha Jornada';
    const emoji = document.getElementById('settingsEmoji').value.trim() || '🌟';
    state.profile = { name, emoji };
    saveState();
    // Update sidebar
    document.getElementById('sidebarUsername').textContent = name;
    document.getElementById('sidebarAvatar').textContent = emoji;
    document.getElementById('greetingName').textContent = `${name} ${emoji}`;
    showToast('✅ Perfil salvo!', 'success');
  });

  document.getElementById('saveWaterGoalBtn').addEventListener('click', () => {
    const goal = parseInt(document.getElementById('settingsWaterGoal').value) || 8;
    state.waterGoal = goal;
    saveState();
    showToast('💧 Meta de água atualizada!', 'success');
  });

  document.getElementById('darkModeToggle').addEventListener('change', function() {
    const newTheme = this.checked ? 'dark' : 'light';
    applyTheme(newTheme);
    saveState();
  });

  document.getElementById('clearDataBtn').addEventListener('click', () => {
    showConfirm('Limpar todos os dados?', 'Todo o seu histórico será apagado. Esta ação é irreversível.', () => {
      localStorage.removeItem(APP_KEY);
      location.reload();
    });
  });

  // Confirm modal
  document.getElementById('confirmCancel').addEventListener('click', () => closeModal('confirmModal'));
  document.getElementById('confirmOk').addEventListener('click', () => {
    if (confirmCallback) { confirmCallback(); confirmCallback = null; }
    closeModal('confirmModal');
  });
  document.getElementById('confirmModal').addEventListener('click', e => {
    if (e.target === document.getElementById('confirmModal')) closeModal('confirmModal');
  });

  // Init display
  updatePomodoroDisplay();

  // Render initial page
  renderDashboard();
  navigateTo('dashboard');
}

/* ── START ── */
runLoadingScreen();
