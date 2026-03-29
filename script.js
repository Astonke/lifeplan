// Data Management - Server-based (PHP API)
const API_URL = './api/storage.php';
let useLocalBackup = false;

async function isLoggedIn() {
    try {
        const response = await fetch(`${API_URL}?action=status`);
        if (!response.ok) return false;
        const result = await response.json();
        return result.authenticated === true;
    } catch (e) {
        return false;
    }
}

async function loginUser(username, password) {
    const response = await fetch(`${API_URL}?action=login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });
    if (!response.ok) return false;
    const result = await response.json();
    return result.success === true;
}

async function ensureAuth() {
    const stored = sessionStorage.getItem('lifeplan-authenticated');
    if (stored === 'true') return true;

    const status = await isLoggedIn();
    if (status) {
        sessionStorage.setItem('lifeplan-authenticated', 'true');
        return true;
    }

    let attempts = 0;
    while (attempts < 3) {
        const user = prompt('Login username:');
        const pass = prompt('Login password:');
        if (!user || !pass) { attempts++; continue; }

        const ok = await loginUser(user.trim(), pass.trim());
        if (ok) {
            sessionStorage.setItem('lifeplan-authenticated', 'true');
            alert('Login successful');
            return true;
        }

        attempts++;
        alert('Invalid credentials, try again');
    }

    alert('Access denied. Reload the page to try again.');
    throw new Error('Not authenticated');
}

const Storage = {
    get: async (key) => {
        try {
            const response = await fetch(`${API_URL}?action=get&key=${key}`);
            if (response.status === 401) {
                throw new Error('Unauthorized');
            }
            if (!response.ok) throw new Error('Server error');
            const result = await response.json();
            return result.data || null;
        } catch (error) {
            console.warn('Server unavailable, using localStorage:', error);
            useLocalBackup = true;
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        }
    },
    set: async (key, value) => {
        try {
            const response = await fetch(`${API_URL}?action=set&key=${key}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(value)
            });
            if (response.status === 401) {
                throw new Error('Unauthorized');
            }
            if (!response.ok) throw new Error('Server error');
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.warn('Server unavailable, using localStorage:', error);
            useLocalBackup = true;
            localStorage.setItem(key, JSON.stringify(value));
            return false;
        }
    }
};

// Initialize data
const initializeData = async () => {
    const defaults = {
        'countdowns': [],
        'notes': [],
        'transactions': [],
        'goals': [],
        'ideas': [],
        'propertyGoal': {},
        'vault': { passwordHash: null, notes: [] },
        'darkMode': false
    };
    
    for (const [key, defaultValue] of Object.entries(defaults)) {
        const existing = await Storage.get(key);
        if (!existing || (Array.isArray(existing) && existing.length === 0)) {
            await Storage.set(key, defaultValue);
        }
    }
};

// Encryption for Vault
const VaultCrypto = {
    hash: (str) => {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash;
        }
        return hash.toString();
    },
    encrypt: (text, password) => {
        let result = '';
        for (let i = 0; i < text.length; i++) {
            result += String.fromCharCode(text.charCodeAt(i) ^ password.charCodeAt(i % password.length));
        }
        return btoa(result);
    },
    decrypt: (encoded, password) => {
        try {
            const text = atob(encoded);
            let result = '';
            for (let i = 0; i < text.length; i++) {
                result += String.fromCharCode(text.charCodeAt(i) ^ password.charCodeAt(i % password.length));
            }
            return result;
        } catch (e) {
            return null;
        }
    }
};

// State
let currentVaultPassword = null;
let dashChart = null;
let savingsChart = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', async () => {
    try {
        await ensureAuth();
    } catch (err) {
        document.body.innerHTML = '<div class="h-screen flex items-center justify-center"><div class="text-center"><h1 class="text-2xl font-bold">Access denied</h1><p class="mt-2">You must login to view this page.</p></div></div>';
        return;
    }

    await initializeData();
    showSection('dashboard');
    
    const darkMode = await Storage.get('darkMode');
    if (darkMode) {
        document.documentElement.classList.add('dark');
    }
});

// Navigation
function showSection(sectionId) {
    document.querySelectorAll('.section-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(sectionId).classList.remove('hidden');
    
    document.querySelectorAll('.nav-btn').forEach(btn => {
        if (btn.dataset.section === sectionId) {
            btn.classList.add('bg-indigo-50', 'dark:bg-indigo-900/30', 'text-indigo-600', 'dark:text-indigo-400');
        } else {
            btn.classList.remove('bg-indigo-50', 'dark:bg-indigo-900/30', 'text-indigo-600', 'dark:text-indigo-400');
        }
    });

    if (sectionId === 'dashboard') updateDashboard();
    if (sectionId === 'countdown') renderCountdowns();
    if (sectionId === 'notebook') renderNotes();
    if (sectionId === 'finance') {
        renderTransactions();
        updatePropertyDisplay();
    }
    if (sectionId === 'goals') renderGoals();
    if (sectionId === 'ideas') renderIdeas();
    
    document.getElementById('mobile-menu').classList.add('hidden');
}

function toggleMobileMenu() {
    document.getElementById('mobile-menu').classList.toggle('hidden');
}

// Dark Mode
async function toggleDarkMode() {
    const isDark = document.documentElement.classList.toggle('dark');
    await Storage.set('darkMode', isDark);
}

// Modal Helpers
function openModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
    document.getElementById(modalId).classList.add('flex');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.add('hidden');
    document.getElementById(modalId).classList.remove('flex');
    document.querySelectorAll(`#${modalId} input, #${modalId} textarea`).forEach(el => {
        if (el.type !== 'hidden') el.value = '';
    });
}

// ==================== COUNTDOWN FUNCTIONS ====================
function openCountdownModal() {
    document.getElementById('cd-date').valueAsDate = new Date();
    openModal('countdown-modal');
}

async function saveCountdown() {
    const title = document.getElementById('cd-title').value;
    const date = document.getElementById('cd-date').value;
    const color = document.getElementById('cd-color').value;
    
    if (!title || !date) return alert('Please fill in all fields');
    
    let countdowns = await Storage.get('countdowns') || [];
    countdowns.push({
        id: Date.now(),
        title,
        date,
        color,
        created: new Date().toISOString()
    });
    
    await Storage.set('countdowns', countdowns);
    closeModal('countdown-modal');
    renderCountdowns();
    updateDashboard();
}

async function deleteCountdown(id) {
    if (!confirm('Delete this countdown?')) return;
    let countdowns = await Storage.get('countdowns');
    countdowns = countdowns.filter(c => c.id !== id);
    await Storage.set('countdowns', countdowns);
    renderCountdowns();
    updateDashboard();
}

async function renderCountdowns() {
    let countdowns = await Storage.get('countdowns') || [];
    const grid = document.getElementById('countdown-grid');
    
    if (countdowns.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-12 text-gray-500">No countdowns yet. Create one to track important dates!</div>';
        return;
    }
    
    const colors = {
        indigo: 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300',
        red: 'bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300',
        green: 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300',
        amber: 'bg-amber-50 dark:bg-amber-900/30 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300',
        purple: 'bg-purple-50 dark:bg-purple-900/30 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300'
    };
    
    grid.innerHTML = countdowns.map(cd => {
        const target = new Date(cd.date);
        const now = new Date();
        const diff = target - now;
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        const isPast = days < 0;
        
        return `
            <div class="countdown-card ${colors[cd.color]} border rounded-xl p-6 relative group">
                <button onclick="deleteCountdown(${cd.id})" class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition text-current hover:scale-110">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
                <h3 class="font-semibold text-lg mb-2 pr-6">${cd.title}</h3>
                <div class="flex items-end gap-2">
                    <span class="text-4xl font-bold">${isPast ? 'Done!' : days}</span>
                    <span class="text-sm mb-1">${isPast ? '' : 'days left'}</span>
                </div>
                <p class="text-sm mt-2 opacity-75">${new Date(cd.date).toLocaleDateString()}</p>
            </div>
        `;
    }).join('');
    
    lucide.createIcons();
}

// ==================== NOTEBOOK FUNCTIONS ====================
async function openNoteModal(noteId = null) {
    if (noteId) {
        const notes = await Storage.get('notes');
        const note = notes.find(n => n.id === noteId);
        if (note) {
            document.getElementById('note-id').value = note.id;
            document.getElementById('note-title').value = note.title;
            document.getElementById('note-category').value = note.category;
            document.getElementById('note-content').value = note.content;
            document.getElementById('note-modal-title').textContent = 'Edit Note';
        }
    } else {
        document.getElementById('note-id').value = '';
        document.getElementById('note-modal-title').textContent = 'New Note';
    }
    openModal('note-modal');
}

async function saveNote() {
    const id = document.getElementById('note-id').value;
    const title = document.getElementById('note-title').value;
    const category = document.getElementById('note-category').value;
    const content = document.getElementById('note-content').value;
    
    if (!title || !content) return alert('Please fill in title and content');
    
    let notes = await Storage.get('notes') || [];
    
    if (id) {
        const index = notes.findIndex(n => n.id == id);
        notes[index] = { ...notes[index], title, category, content, updated: new Date().toISOString() };
    } else {
        notes.push({
            id: Date.now(),
            title,
            category,
            content,
            created: new Date().toISOString()
        });
    }
    
    await Storage.set('notes', notes);
    closeModal('note-modal');
    renderNotes();
    updateDashboard();
}

async function deleteNote(id) {
    if (!confirm('Delete this note?')) return;
    let notes = await Storage.get('notes');
    notes = notes.filter(n => n.id !== id);
    await Storage.set('notes', notes);
    renderNotes();
    updateDashboard();
}

function searchNotes() {
    const query = document.getElementById('note-search').value.toLowerCase();
    renderNotes(query);
}

async function renderNotes(searchQuery = '') {
    let notes = await Storage.get('notes') || [];
    const grid = document.getElementById('notes-grid');
    
    if (searchQuery) {
        notes = notes.filter(n => 
            n.title.toLowerCase().includes(searchQuery) || 
            n.content.toLowerCase().includes(searchQuery)
        );
    }
    
    if (notes.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-12 text-gray-500">No notes found. Start writing your thoughts!</div>';
        return;
    }
    
    const categoryColors = {
        personal: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200',
        work: 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200',
        ideas: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200',
        journal: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200'
    };
    
    grid.innerHTML = notes.sort((a, b) => new Date(b.created) - new Date(a.created)).map(note => `
        <div class="note-card glass-panel rounded-xl p-6 cursor-pointer" onclick="openNoteModal(${note.id})">
            <div class="flex justify-between items-start mb-2">
                <span class="text-xs font-medium px-2 py-1 rounded ${categoryColors[note.category] || 'bg-gray-100'} capitalize">${note.category}</span>
                <button onclick="event.stopPropagation(); deleteNote(${note.id})" class="text-gray-400 hover:text-red-500">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </div>
            <h3 class="font-semibold text-lg mb-2">${note.title}</h3>
            <p class="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">${note.content}</p>
            <p class="text-xs text-gray-400 mt-3">${new Date(note.created).toLocaleDateString()}</p>
        </div>
    `).join('');
    
    lucide.createIcons();
}

// ==================== FINANCE FUNCTIONS ====================
function showFinanceTab(tab) {
    document.querySelectorAll('.finance-tab-content').forEach(el => el.classList.add('hidden'));
    document.getElementById(`finance-${tab}`).classList.remove('hidden');
    
    document.querySelectorAll('[id^="tab-"]').forEach(el => {
        el.classList.remove('bg-white', 'dark:bg-slate-700', 'shadow-sm');
        el.classList.add('hover:bg-white/50', 'dark:hover:bg-slate-700/50');
    });
    
    document.getElementById(`tab-${tab}`).classList.add('bg-white', 'dark:bg-slate-700', 'shadow-sm');
    document.getElementById(`tab-${tab}`).classList.remove('hover:bg-white/50', 'dark:hover:bg-slate-700/50');
}

async function addTransaction() {
    const desc = document.getElementById('trans-desc').value;
    const amount = parseFloat(document.getElementById('trans-amount').value);
    const type = document.getElementById('trans-type').value;
    
    if (!desc || !amount) return alert('Please fill in all fields');
    
    let transactions = await Storage.get('transactions') || [];
    transactions.push({
        id: Date.now(),
        desc,
        amount,
        type,
        date: new Date().toISOString()
    });
    
    await Storage.set('transactions', transactions);
    renderTransactions();
    updateDashboard();
    
    document.getElementById('trans-desc').value = '';
    document.getElementById('trans-amount').value = '';
}

async function deleteTransaction(id) {
    let transactions = await Storage.get('transactions');
    transactions = transactions.filter(t => t.id !== id);
    await Storage.set('transactions', transactions);
    renderTransactions();
    updateDashboard();
}

async function renderTransactions() {
    let transactions = await Storage.get('transactions') || [];
    const list = document.getElementById('transactions-list');
    
    let income = 0, expense = 0;
    
    if (transactions.length === 0) {
        list.innerHTML = '<p class="text-gray-500 text-center py-4">No transactions yet</p>';
    } else {
        list.innerHTML = transactions.sort((a, b) => new Date(b.date) - new Date(a.date)).map(t => {
            if (t.type === 'income') income += t.amount;
            else expense += t.amount;
            
            return `
                <div class="flex justify-between items-center p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                    <div>
                        <p class="font-medium">${t.desc}</p>
                        <p class="text-xs text-gray-500">${new Date(t.date).toLocaleDateString()}</p>
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="${t.type === 'income' ? 'text-green-600' : 'text-red-600'} font-semibold">
                            ${t.type === 'income' ? '+' : '-'}$${t.amount.toFixed(2)}
                        </span>
                        <button onclick="deleteTransaction(${t.id})" class="text-gray-400 hover:text-red-500">
                            <i data-lucide="x" class="w-4 h-4"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    document.getElementById('total-income').textContent = `$${income.toFixed(2)}`;
    document.getElementById('total-expense').textContent = `$${expense.toFixed(2)}`;
    document.getElementById('total-balance').textContent = `$${(income - expense).toFixed(2)}`;
    
    lucide.createIcons();
}

function calculateSavings() {
    const initial = parseFloat(document.getElementById('calc-initial').value) || 0;
    const monthly = parseFloat(document.getElementById('calc-monthly').value) || 0;
    const rate = parseFloat(document.getElementById('calc-rate').value) || 0;
    const years = parseFloat(document.getElementById('calc-years').value) || 0;
    
    const r = rate / 100 / 12;
    const n = years * 12;
    
    const futureValue = initial * Math.pow(1 + r, n) + monthly * (Math.pow(1 + r, n) - 1) / r;
    const contributed = initial + (monthly * n);
    const interest = futureValue - contributed;
    
    document.getElementById('calc-result').textContent = `$${futureValue.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
    document.getElementById('calc-contributed').textContent = `$${contributed.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
    document.getElementById('calc-interest').textContent = `$${interest.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
    
    const ctx = document.getElementById('savings-chart').getContext('2d');
    if (savingsChart) savingsChart.destroy();
    
    const labels = [];
    const data = [];
    for (let i = 0; i <= years; i++) {
        labels.push(`Year ${i}`);
        const months = i * 12;
        data.push(initial * Math.pow(1 + r, months) + monthly * (Math.pow(1 + r, months) - 1) / r);
    }
    
    savingsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Balance',
                data: data,
                borderColor: 'rgb(99, 102, 241)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: { ticks: { callback: val => '$' + val.toFixed(0) } }
            }
        }
    });
}

async function updatePropertyGoal() {
    const target = parseFloat(document.getElementById('property-target').value) || 0;
    const current = parseFloat(document.getElementById('property-current').value) || 0;
    const monthly = parseFloat(document.getElementById('property-monthly').value) || 0;
    const date = document.getElementById('property-date').value;
    
    const goal = { target, current, monthly, date };
    await Storage.set('propertyGoal', goal);
    updatePropertyDisplay();
}

async function updatePropertyDisplay() {
    let goal = await Storage.get('propertyGoal') || {};
    
    if (goal.target) document.getElementById('property-target').value = goal.target;
    if (goal.current) document.getElementById('property-current').value = goal.current;
    if (goal.monthly) document.getElementById('property-monthly').value = goal.monthly;
    if (goal.date) document.getElementById('property-date').value = goal.date;
    
    if (!goal.target || goal.target <= 0) return;
    
    const percent = Math.min(100, (goal.current / goal.target) * 100);
    const remaining = goal.target - goal.current;
    const monthsNeeded = goal.monthly > 0 ? Math.ceil(remaining / goal.monthly) : 0;
    
    document.getElementById('property-percent').textContent = `${percent.toFixed(1)}%`;
    document.getElementById('property-progress').style.width = `${percent}%`;
    
    let message = '';
    if (percent >= 100) {
        message = '🎉 Congratulations! You have reached your property goal!';
    } else if (goal.monthly > 0 && goal.date) {
        const targetDate = new Date(goal.date);
        const monthsToDate = Math.ceil((targetDate - new Date()) / (30 * 24 * 60 * 60 * 1000));
        if (monthsNeeded <= monthsToDate) {
            message = `✅ On track! You will reach your goal in ${monthsNeeded} months.`;
        } else {
            const needed = Math.ceil(remaining / monthsToDate);
            message = `⚠️ You need to save $${needed}/month to hit your target date.`;
        }
    } else if (goal.monthly > 0) {
        message = `📅 At $${goal.monthly}/month, you will reach your goal in ${monthsNeeded} months.`;
    } else {
        message = `💰 $${remaining.toFixed(2)} more needed to reach your goal.`;
    }
    
    document.getElementById('property-message').textContent = message;
}

// ==================== GOALS FUNCTIONS ====================
function openGoalModal() {
    document.getElementById('goal-date').valueAsDate = new Date();
    openModal('goal-modal');
}

async function saveGoal() {
    const id = document.getElementById('goal-id').value;
    const title = document.getElementById('goal-title').value;
    const category = document.getElementById('goal-category').value;
    const date = document.getElementById('goal-date').value;
    const desc = document.getElementById('goal-desc').value;
    
    if (!title) return alert('Please enter a goal title');
    
    let goals = await Storage.get('goals') || [];
    
    if (id) {
        const index = goals.findIndex(g => g.id == id);
        goals[index] = { ...goals[index], title, category, date, desc };
    } else {
        goals.push({
            id: Date.now(),
            title,
            category,
            date,
            desc,
            milestones: [],
            progress: 0,
            created: new Date().toISOString()
        });
    }
    
    await Storage.set('goals', goals);
    closeModal('goal-modal');
    renderGoals();
    updateDashboard();
}

async function deleteGoal(id) {
    if (!confirm('Delete this goal?')) return;
    let goals = await Storage.get('goals');
    goals = goals.filter(g => g.id !== id);
    await Storage.set('goals', goals);
    renderGoals();
    updateDashboard();
}

async function updateGoalProgress(id, change) {
    let goals = await Storage.get('goals');
    const goal = goals.find(g => g.id === id);
    goal.progress = Math.max(0, Math.min(100, goal.progress + change));
    await Storage.set('goals', goals);
    renderGoals();
    updateDashboard();
}

async function renderGoals() {
    let goals = await Storage.get('goals') || [];
    const grid = document.getElementById('goals-grid');
    
    if (goals.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-12 text-gray-500">No goals set yet. Start planning your future!</div>';
        return;
    }
    
    const categoryIcons = {
        financial: 'dollar-sign',
        health: 'heart',
        career: 'briefcase',
        personal: 'user',
        education: 'graduation-cap'
    };
    
    const categoryColors = {
        financial: 'text-green-600 bg-green-100 dark:bg-green-900/30',
        health: 'text-red-600 bg-red-100 dark:bg-red-900/30',
        career: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30',
        personal: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30',
        education: 'text-amber-600 bg-amber-100 dark:bg-amber-900/30'
    };
    
    grid.innerHTML = goals.map(goal => `
        <div class="glass-panel rounded-xl p-6">
            <div class="flex justify-between items-start mb-4">
                <div class="flex items-center gap-2">
                    <div class="p-2 rounded-lg ${categoryColors[goal.category]}">
                        <i data-lucide="${categoryIcons[goal.category] || 'target'}" class="w-5 h-5"></i>
                    </div>
                    <div>
                        <h3 class="font-semibold">${goal.title}</h3>
                        <p class="text-xs text-gray-500 capitalize">${goal.category} • ${goal.date ? new Date(goal.date).toLocaleDateString() : 'No deadline'}</p>
                    </div>
                </div>
                <button onclick="deleteGoal(${goal.id})" class="text-gray-400 hover:text-red-500">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </div>
            
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-4">${goal.desc || 'No description'}</p>
            
            <div class="mb-3">
                <div class="flex justify-between text-sm mb-1">
                    <span>Progress</span>
                    <span>${goal.progress}%</span>
                </div>
                <div class="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-2">
                    <div class="bg-indigo-600 h-2 rounded-full transition-all" style="width: ${goal.progress}%"></div>
                </div>
            </div>
            
            <div class="flex gap-2">
                <button onclick="updateGoalProgress(${goal.id}, -10)" class="flex-1 py-1 px-2 rounded border border-gray-300 dark:border-slate-600 hover:bg-gray-50 dark:hover:bg-slate-700 text-sm">-10%</button>
                <button onclick="updateGoalProgress(${goal.id}, 10)" class="flex-1 py-1 px-2 rounded bg-indigo-600 text-white hover:bg-indigo-700 text-sm">+10%</button>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

// ==================== IDEAS FUNCTIONS ====================
function openIdeaModal() {
    openModal('idea-modal');
}

async function saveIdea() {
    const title = document.getElementById('idea-title').value;
    const category = document.getElementById('idea-category').value;
    const desc = document.getElementById('idea-desc').value;
    
    if (!title) return alert('Please enter an idea title');
    
    let ideas = await Storage.get('ideas') || [];
    ideas.push({
        id: Date.now(),
        title,
        category,
        desc,
        created: new Date().toISOString()
    });
    
    await Storage.set('ideas', ideas);
    closeModal('idea-modal');
    renderIdeas();
    updateDashboard();
}

async function deleteIdea(id) {
    let ideas = await Storage.get('ideas');
    ideas = ideas.filter(i => i.id !== id);
    await Storage.set('ideas', ideas);
    renderIdeas();
    updateDashboard();
}

async function renderIdeas() {
    let ideas = await Storage.get('ideas') || [];
    const grid = document.getElementById('ideas-grid');
    
    if (ideas.length === 0) {
        grid.innerHTML = '<div class="col-span-full text-center py-12 text-gray-500">No ideas captured yet. Start brainstorming!</div>';
        return;
    }
    
    const categoryColors = {
        app: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200',
        business: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-200',
        creative: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-200',
        personal: 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200',
        other: 'bg-gray-100 dark:bg-slate-700/30 text-gray-800 dark:text-gray-200'
    };
    
    grid.innerHTML = ideas.sort((a, b) => new Date(b.created) - new Date(a.created)).map(idea => `
        <div class="idea-card glass-panel rounded-xl p-6">
            <div class="flex justify-between items-start mb-2">
                <span class="text-xs font-medium px-2 py-1 rounded ${categoryColors[idea.category] || 'bg-gray-100'} capitalize">${idea.category}</span>
                <button onclick="deleteIdea(${idea.id})" class="text-gray-400 hover:text-red-500">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </div>
            <h3 class="font-semibold text-lg mb-2">${idea.title}</h3>
            <p class="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">${idea.desc}</p>
            <p class="text-xs text-gray-400 mt-3">${new Date(idea.created).toLocaleDateString()}</p>
        </div>
    `).join('');
    
    lucide.createIcons();
}

// ==================== DASHBOARD FUNCTIONS ====================
async function updateDashboard() {
    const countdowns = await Storage.get('countdowns') || [];
    const notes = await Storage.get('notes') || [];
    const transactions = await Storage.get('transactions') || [];
    const goals = await Storage.get('goals') || [];
    const ideas = await Storage.get('ideas') || [];
    
    document.getElementById('dash-countdown-count').textContent = countdowns.length;
    // No direct note and transactions stat cards in current HTML layout
    if (document.getElementById('dash-notes')) {
        document.getElementById('dash-notes').textContent = notes.length;
    }
    if (document.getElementById('dash-transactions')) {
        document.getElementById('dash-transactions').textContent = transactions.length;
    }
    document.getElementById('dash-goals-count').textContent = goals.length;
    document.getElementById('dash-ideas-count').textContent = ideas.length;
    
    const upcoming = countdowns
        .map(cd => ({ ...cd, days: Math.ceil((new Date(cd.date) - new Date()) / (1000 * 60 * 60 * 24)) }))
        .filter(cd => cd.days >= 0)
        .sort((a, b) => a.days - b.days)
        .slice(0, 5);
    
    const list = document.getElementById('dash-upcoming-list');
    if (upcoming.length === 0) {
        list.innerHTML = '<p class="text-gray-500 text-sm">No upcoming events</p>';
    } else {
        list.innerHTML = upcoming.map(cd => `
            <div class="flex justify-between items-center py-2">
                <span>${cd.title}</span>
                <span class="text-sm text-gray-400">${cd.days} days</span>
            </div>
        `).join('');
    }
    
    const recentNotes = notes.sort((a, b) => new Date(b.created) - new Date(a.created)).slice(0, 5);
    const notesList = document.getElementById('recent-notes');
    if (recentNotes.length === 0) {
        notesList.innerHTML = '<p class="text-gray-500 text-sm">No notes yet</p>';
    } else {
        notesList.innerHTML = recentNotes.map(n => `
            <div class="flex justify-between items-center py-2">
                <span>${n.title}</span>
                <span class="text-sm text-gray-400">${new Date(n.created).toLocaleDateString()}</span>
            </div>
        `).join('');
    }
    
    let income = 0, expense = 0;
    transactions.forEach(t => {
        if (t.type === 'income') income += t.amount;
        else expense += t.amount;
    });
    document.getElementById('dash-income').textContent = `$${income.toFixed(2)}`;
    document.getElementById('dash-expense').textContent = `$${expense.toFixed(2)}`;
    document.getElementById('dash-balance').textContent = `$${(income - expense).toFixed(2)}`;
    
    const goalsProgress = goals.length > 0 ? (goals.reduce((sum, g) => sum + g.progress, 0) / goals.length).toFixed(1) : 0;
    document.getElementById('dash-goals-progress').textContent = `${goalsProgress}%`;
    
    updateDashboardCharts(transactions, goals);
}

async function updateDashboardCharts(transactions, goals) {
    const incomeData = {};
    const expenseData = {};
    
    transactions.forEach(t => {
        const month = new Date(t.date).toLocaleString('default', { month: 'short', year: 'numeric' });
        if (t.type === 'income') {
            incomeData[month] = (incomeData[month] || 0) + t.amount;
        } else {
            expenseData[month] = (expenseData[month] || 0) + t.amount;
        }
    });
    
    const labels = Object.keys(incomeData).sort((a, b) => new Date(a) - new Date(b));
    const incomeValues = labels.map(l => incomeData[l] || 0);
    const expenseValues = labels.map(l => expenseData[l] || 0);
    
    const ctx = document.getElementById('dash-chart').getContext('2d');
    if (dashChart) dashChart.destroy();
    dashChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Income',
                    data: incomeValues,
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    fill: true,
                    tension: 0.4
                },
                {
                    label: 'Expense',
                    data: expenseValues,
                    borderColor: 'rgb(239, 68, 68)',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: 'top' } },
            scales: {
                y: { ticks: { callback: val => '$' + val.toFixed(0) } }
            }
        }
    });

    // No separate goals-chart in this layout, so we only render the transactions chart.
}


// ==================== VAULT FUNCTIONS ====================
async function openVaultModal() {
    const vault = await Storage.get('vault') || {};
    if (!vault.passwordHash) {
        document.getElementById('vault-setup').classList.remove('hidden');
        document.getElementById('vault-login').classList.add('hidden');
    } else {
        document.getElementById('vault-setup').classList.add('hidden');
        document.getElementById('vault-login').classList.remove('hidden');
    }
    openModal('vault-modal');
}

async function setupVault() {
    const password = document.getElementById('vault-setup-password').value;
    const confirm = document.getElementById('vault-setup-confirm').value;
    
    if (!password) return alert('Please enter a password');
    if (password !== confirm) return alert('Passwords do not match');
    
    const hash = VaultCrypto.hash(password);
    await Storage.set('vault', { passwordHash: hash, entries: [] });
    currentVaultPassword = password;
    closeModal('vault-modal');
    renderVaultEntries();
}

async function loginVault() {
    const password = document.getElementById('vault-login-password').value;
    const vault = await Storage.get('vault');
    
    if (VaultCrypto.hash(password) === vault.passwordHash) {
        currentVaultPassword = password;
        closeModal('vault-modal');
        renderVaultEntries();
    } else {
        alert('Incorrect password');
    }
}

async function addVaultEntry() {
    const title = document.getElementById('vault-entry-title').value;
    const username = document.getElementById('vault-entry-username').value;
    const password = document.getElementById('vault-entry-password').value;
    
    if (!title || !username || !password) return alert('Please fill in all fields');
    
    let vault = await Storage.get('vault');
    vault.entries = vault.entries || [];
    vault.entries.push({
        id: Date.now(),
        title,
        username,
        password: VaultCrypto.encrypt(password, currentVaultPassword),
        created: new Date().toISOString()
    });
    
    await Storage.set('vault', vault);
    renderVaultEntries();
    
    document.getElementById('vault-entry-title').value = '';
    document.getElementById('vault-entry-username').value = '';
    document.getElementById('vault-entry-password').value = '';
}

async function deleteVaultEntry(id) {
    if (!confirm('Delete this entry?')) return;
    let vault = await Storage.get('vault');
    vault.entries = vault.entries.filter(e => e.id !== id);
    await Storage.set('vault', vault);
    renderVaultEntries();
}

async function renderVaultEntries() {
    const vault = await Storage.get('vault') || {};
    const list = document.getElementById('vault-entries-list');
    
    if (!vault.entries || vault.entries.length === 0) {
        list.innerHTML = '<p class="text-gray-500 text-center py-4">No entries in vault</p>';
        return;
    }
    
    list.innerHTML = vault.entries.sort((a, b) => new Date(b.created) - new Date(a.created)).map(entry => `
        <div class="flex justify-between items-center p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
            <div>
                <p class="font-medium">${entry.title}</p>
                <p class="text-sm text-gray-500">${entry.username}</p>
            </div>
            <div class="flex items-center gap-3">
                <button onclick="copyVaultPassword('${VaultCrypto.decrypt(entry.password, currentVaultPassword)}')" class="text-gray-400 hover:text-green-500">
                    <i data-lucide="copy" class="w-4 h-4"></i>
                </button>
                <button onclick="deleteVaultEntry(${entry.id})" class="text-gray-400 hover:text-red-500">
                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    lucide.createIcons();
}

function copyVaultPassword(password) {
    navigator.clipboard.writeText(password).then(() => {
        alert('Password copied to clipboard');
    });
}
