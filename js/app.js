import { words } from './data/words.js';
import { verbs } from './data/verbs.js';
import { stories } from './data/stories.js';

// --- GLOBAL APP DATA ---
export const APP_DATA = {
    categories: [
        { id: 'space', name: '🚀 Uzay', color: 'indigo' },
        { id: 'nature', name: '🌿 Doğa', color: 'green' },
        { id: 'routine', name: '⏰ Günlük Rutin', color: 'orange' },
        { id: 'animals', name: '🦁 Hayvanlar', color: 'red' },
        { id: 'food', name: '🍕 Yemekler', color: 'yellow' },
        { id: 'ocean', name: '🌊 Okyanus', color: 'blue' }
    ],
    words,
    verbs,
    stories
};

// --- STATE ---
const state = {
    currentSection: 'home',
    activeWordFilter: 'all',
    selectedVerb: 0,
    quizMode: 'en-tr' // 'en-tr' or 'tr-en'
};

// --- BRIDGE SETUP (IMMEDIATE) ---
// We attach functions to window immediately so HTML onclicks find them
window.showSection = showSection;
window.setWordFilter = setWordFilter;
window.selectVerb = selectVerb;
window.loadGrammar = loadGrammar;
window.startQuizGame = startQuizGame;
window.playAudio = playAudio;
window.fireConfetti = fireConfetti;
window.APP_DATA = APP_DATA;

// --- UTILS ---
export function playAudio(text) {
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US'; u.rate = 0.8;
        window.speechSynthesis.speak(u);
    }
}

export function fireConfetti() {
    if (typeof confetti === 'function') {
        confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    }
}

// --- NAVIGATION ---
export function showSection(id) {
    document.querySelectorAll('main > section').forEach(s => s.classList.add('hidden-section'));
    const section = document.getElementById(`section-${id}`);
    if (section) section.classList.remove('hidden-section');

    document.querySelectorAll('nav button').forEach(b => b.classList.remove('nav-active'));
    const activeNav = document.getElementById(`nav-${id}`);
    if (activeNav) activeNav.classList.add('nav-active');

    if (id === 'words') renderWords();
    if (id === 'verbs') renderVerbs();
    if (id === 'grammar') loadGrammar('be');
    if (id === 'stories') renderStories();
    if (id === 'quiz') initQuiz();

    const mainEl = document.querySelector('main');
    if (mainEl) mainEl.scrollTo(0, 0);
}

// --- WORDS ENGINE ---
export function renderWords() {
    const filterContainer = document.getElementById('word-filters');
    if (!filterContainer) return;
    
    filterContainer.innerHTML = `<button onclick="setWordFilter('all')" class="px-4 py-2 rounded-xl font-bold bg-white shadow-sm border-2 ${state.activeWordFilter === 'all' ? 'border-indigo-500 text-indigo-600' : 'border-slate-100'}">Hepsi</button>`;

    APP_DATA.categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = `px-4 py-2 rounded-xl font-bold bg-white shadow-sm border-2 ${state.activeWordFilter === cat.id ? 'border-indigo-500 text-indigo-600' : 'border-slate-100'}`;
        btn.innerText = cat.name;
        btn.onclick = () => setWordFilter(cat.id);
        filterContainer.appendChild(btn);
    });

    const grid = document.getElementById('words-grid');
    if (!grid) return;
    grid.innerHTML = '';
    const filtered = state.activeWordFilter === 'all' ? APP_DATA.words : APP_DATA.words.filter(w => w.cat === state.activeWordFilter);

    filtered.forEach(w => {
        const div = document.createElement('div');
        div.className = `glass-card p-4 text-center cursor-pointer active:scale-95 transition-all level-${w.difficulty}`;
        div.onclick = () => { playAudio(w.en); fireConfetti(); };
        div.innerHTML = `
            <div class="text-5xl mb-3">${w.emoji}</div>
            <div class="text-xl font-black text-slate-800">${w.en}</div>
            <div class="text-sm font-bold text-slate-400">${w.tr}</div>
        `;
        grid.appendChild(div);
    });
}

export function setWordFilter(f) {
    state.activeWordFilter = f;
    renderWords();
}

// --- VERB ENGINE ---
export function renderVerbs() {
    const list = document.getElementById('verbs-list');
    if (!list) return;
    list.innerHTML = '';

    APP_DATA.verbs.forEach((v, idx) => {
        const item = document.createElement('div');
        item.className = `p-4 rounded-2xl cursor-pointer transition-all flex items-center gap-4 ${state.selectedVerb === idx ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white hover:bg-indigo-50 border-2 border-slate-100'}`;
        item.onclick = () => selectVerb(idx);
        item.innerHTML = `
            <div class="text-3xl">${v.emoji}</div>
            <div>
                <div class="font-black text-lg">${v.en}</div>
                <div class="text-sm opacity-70">${v.tr}</div>
            </div>
        `;
        list.appendChild(item);
    });
    if (APP_DATA.verbs.length > 0) selectVerb(state.selectedVerb);
}

export function selectVerb(idx) {
    state.selectedVerb = idx;
    const v = APP_DATA.verbs[idx];
    const detail = document.getElementById('verb-detail');
    if (!detail) return;

    detail.innerHTML = `
        <div class="space-y-8 animate-in fade-in duration-300">
            <div class="flex items-center gap-6 pb-6 border-b-2 border-slate-100">
                <div class="text-8xl">${v.emoji}</div>
                <div>
                    <h3 class="text-5xl font-black text-slate-900">${v.en}</h3>
                    <p class="text-2xl font-bold text-slate-400">${v.tr}</p>
                </div>
                <button onclick="playAudio('${v.en}')" class="ml-auto bg-indigo-100 p-6 rounded-full text-4xl">📢</button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 bg-green-50 rounded-2xl border-2 border-green-100">
                    <span class="tense-badge bg-green-500 text-white">Continuous</span>
                    <div class="text-xl font-black mt-2">${v.continuous.base}</div>
                    <div class="text-sm font-bold text-green-700">${v.continuous.tr}</div>
                </div>
                <div class="p-4 bg-blue-50 rounded-2xl border-2 border-blue-100">
                    <span class="tense-badge bg-blue-500 text-white">Present</span>
                    <div class="text-xl font-black mt-2">${v.present.base} / ${v.present.s}</div>
                    <div class="text-sm font-bold text-blue-700">${v.present.tr}</div>
                </div>
                <div class="p-4 bg-purple-50 rounded-2xl border-2 border-purple-100">
                    <span class="tense-badge bg-purple-500 text-white">Past</span>
                    <div class="text-xl font-black mt-2">${v.past.base}</div>
                    <div class="text-sm font-bold text-purple-700">${v.past.tr}</div>
                </div>
            </div>

            <div class="space-y-4">
                <h4 class="text-xl font-black text-slate-700">Örnek Cümleler:</h4>
                <div class="space-y-2">
                    ${v.examples.map(ex => `
                        <div class="bg-white p-4 rounded-xl border-2 border-slate-50 flex justify-between items-center group cursor-pointer hover:border-indigo-200" onclick="playAudio('${ex.en.replace(/'/g, "\\'")}')">
                            <div>
                                <div class="text-lg font-bold text-slate-800">${ex.en}</div>
                                <div class="text-slate-500 font-medium">${ex.tr}</div>
                            </div>
                            <span class="opacity-0 group-hover:opacity-100 transition-opacity">📢</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
    // Update active state in list
    document.querySelectorAll('#verbs-list > div').forEach((el, i) => {
        if (i === idx) {
            el.classList.add('bg-indigo-600', 'text-white', 'shadow-lg');
            el.classList.remove('bg-white', 'border-slate-100');
        } else {
            el.classList.remove('bg-indigo-600', 'text-white', 'shadow-lg');
            el.classList.add('bg-white', 'border-slate-100');
        }
    });
}

// --- GRAMMAR ENGINE ---
export function loadGrammar(topic) {
    document.querySelectorAll('.grammar-nav-btn').forEach(b => {
        b.classList.remove('bg-indigo-600', 'text-white');
        b.classList.add('bg-white', 'text-slate-700');
    });
    const activeBtn = document.querySelector(`[data-topic="${topic}"]`);
    if (activeBtn) {
        activeBtn.classList.remove('bg-white', 'text-slate-700');
        activeBtn.classList.add('bg-indigo-600', 'text-white');
    }

    const viewer = document.getElementById('grammar-viewer');
    if (!viewer) return;

    const topics = {
        'be': { title: "Am / Is / Are (Olmak)", content: `<p class="text-xl font-bold text-slate-600">Durum belirtirken kullanılır.</p>` },
        'going-to': { title: "Future: Going to", content: `<p class="text-xl font-bold text-slate-600">Planlı gelecek zaman.</p>` },
        'will': { title: "Future: Will", content: `<p class="text-xl font-bold text-slate-600">Anlık kararlar ve tahminler.</p>` },
        'modals': { title: "Can / Could", content: `<p class="text-xl font-bold text-slate-600">Yetenek belirtirken kullanılır.</p>` },
        'would-like': { title: "Would Like", content: `<p class="text-xl font-bold text-slate-600">Kibarca istemek.</p>` },
        'if-else': { title: "If - Else (Eğer)", content: `<p class="text-xl font-bold text-slate-600">Koşul cümleleri.</p>` }
    };

    const data = topics[topic];
    viewer.innerHTML = `
        <div class="animate-in fade-in slide-in-from-right-4 duration-500">
            <h3 class="text-4xl font-black text-slate-900 mb-8">${data.title}</h3>
            ${data.content}
            <p class="mt-4 text-slate-400 italic">(İçerik yakında genişletilecek...)</p>
        </div>
    `;
}

// --- STORIES ENGINE ---
export function renderStories() {
    const grid = document.getElementById('stories-grid');
    if (!grid) return;
    grid.innerHTML = '';
    APP_DATA.stories.forEach(story => {
        const card = document.createElement('div');
        card.className = `glass-card p-8 level-${story.difficulty}`;
        card.innerHTML = `
            <div class="flex justify-between items-center mb-6">
                <h3 class="text-3xl font-black text-slate-900">${story.title}</h3>
                <span class="text-6xl">${story.emoji}</span>
            </div>
            <div class="space-y-4">
                ${story.lines.map(line => `
                    <div class="p-4 rounded-2xl hover:bg-indigo-50 transition-all cursor-pointer group flex gap-4 items-center border-2 border-transparent hover:border-indigo-100" onclick="playAudio('${line.en.replace(/'/g, "\\'")}')">
                        <span class="text-2xl">📢</span>
                        <div>
                            <div class="text-xl font-bold text-slate-800">${line.en}</div>
                            <div class="text-lg text-slate-400 font-medium group-hover:text-indigo-600 transition-colors">${line.tr}</div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
        grid.appendChild(card);
    });
}

// --- QUIZ ENGINE ---
export function initQuiz() {
    const container = document.getElementById('quiz-container');
    if (!container) return;
    container.innerHTML = `
        <div class="glass-card p-12 text-center space-y-8 border-b-8 border-yellow-400">
            <div class="text-9xl">🎓</div>
            <h2 class="text-5xl font-black">Büyük Bilgi Maratonu</h2>
            <div class="flex justify-center gap-4">
                <button onclick="startQuizGame('en-tr')" class="bg-indigo-600 text-white text-2xl font-black py-4 px-8 rounded-2xl shadow-lg hover:bg-indigo-700 transition-all">English ➔ Türkçe</button>
                <button onclick="startQuizGame('tr-en')" class="bg-purple-600 text-white text-2xl font-black py-4 px-8 rounded-2xl shadow-lg hover:bg-purple-700 transition-all">Türkçe ➔ English</button>
            </div>
        </div>
    `;
}

export function startQuizGame(mode) {
    state.quizMode = mode;
    const container = document.getElementById('quiz-container');
    if (!container) return;
    let score = 0;
    let currentIdx = 0;
    const questions = [];

    const pool = [...APP_DATA.words].sort(() => 0.5 - Math.random());
    const limit = Math.min(pool.length, 10);

    for (let i = 0; i < limit; i++) {
        const correct = pool[i];
        let opts = [...correct.options];
        if (mode === 'tr-en') {
            opts = [correct.en];
            while (opts.length < 3) {
                const rand = APP_DATA.words[Math.floor(Math.random() * APP_DATA.words.length)].en;
                if (!opts.includes(rand)) opts.push(rand);
            }
        }
        questions.push({
            item: correct,
            qText: mode === 'en-tr' ? correct.en : correct.tr,
            correctAns: mode === 'en-tr' ? correct.tr : correct.en,
            options: opts.sort(() => 0.5 - Math.random())
        });
    }

    const renderQ = () => {
        const q = questions[currentIdx];
        if (mode === 'en-tr') playAudio(q.qText);
        container.innerHTML = `
            <div class="space-y-8 animate-in fade-in duration-500">
                <div class="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border-2 border-indigo-50">
                    <span class="text-2xl font-black text-indigo-600">Soru ${currentIdx + 1}/${limit}</span>
                    <span class="text-2xl font-black text-yellow-500">⭐ ${score}</span>
                </div>
                <div class="glass-card p-10 text-center space-y-10">
                    <h3 class="text-7xl font-black text-slate-900">${q.qText}</h3>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4" id="quiz-opts">
                        ${q.options.map(opt => `
                            <button onclick="checkAns(this, '${opt}')" class="p-6 text-2xl font-black bg-white border-4 border-slate-100 rounded-3xl hover:border-indigo-400 transition-all active:scale-95 shadow-sm">${opt}</button>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;
    };

    window.checkAns = (btn, selected) => {
        const q = questions[currentIdx];
        const btns = document.querySelectorAll('#quiz-opts button');
        btns.forEach(b => b.disabled = true);

        if (selected === q.correctAns) {
            btn.classList.add('bg-green-100', 'border-green-500', 'text-green-700');
            score += 10;
            fireConfetti();
            if (mode === 'tr-en') playAudio(q.correctAns);
        } else {
            btn.classList.add('bg-red-100', 'border-red-500', 'text-red-700');
            btns.forEach(b => {
                if (b.innerText === q.correctAns) b.classList.add('bg-green-100', 'border-green-500', 'text-green-700');
            });
        }

        setTimeout(() => {
            currentIdx++;
            if (currentIdx < limit) renderQ();
            else finishQuiz(score, limit * 10);
        }, 2000);
    };

    const finishQuiz = (finalScore, max) => {
        container.innerHTML = `
            <div class="glass-card p-12 text-center space-y-8 border-b-8 border-green-500">
                <div class="text-9xl">${finalScore >= (max * 0.8) ? '👑' : '🌟'}</div>
                <h2 class="text-5xl font-black">Harika İş Çıkardın!</h2>
                <p class="text-3xl font-bold text-slate-500">Puanın: ${finalScore} / ${max}</p>
                <button onclick="showSection('home')" class="bg-indigo-600 text-white text-2xl font-black py-4 px-12 rounded-full shadow-lg">Girişe Dön 🏠</button>
            </div>
        `;
    };

    renderQ();
}

// --- INIT ---
window.addEventListener('DOMContentLoaded', () => {
    showSection('home');
});
