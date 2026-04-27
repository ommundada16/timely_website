// ============================================================
//  Timely App — Core JavaScript (script.js)
//  Single source of truth for all shared functionality.
// ============================================================

// ── 1. Inline Error Utilities ────────────────────────────────

/**
 * Show a red inline validation message below an input.
 * Works with inputs wrapped in a <div> (the relative wrapper pattern).
 * @param {string} inputId
 * @param {string} message
 */
function showInlineError(inputId, message) {
  const input = document.getElementById(inputId);
  if (!input) return;

  // Red ring on the input
  input.style.outline = '2px solid #dc2626';
  input.style.outlineOffset = '0px';

  // Remove any previous error for this field
  const prev = document.getElementById(inputId + '-error');
  if (prev) prev.remove();

  const err = document.createElement('p');
  err.id = inputId + '-error';
  err.setAttribute('role', 'alert');
  err.style.cssText = 'display:flex;align-items:center;gap:4px;margin-top:6px;font-size:12px;font-weight:600;color:#dc2626;';
  err.innerHTML =
    '<span class="material-symbols-outlined" style="font-size:14px;line-height:1">error</span>' +
    message;

  // Insert after the input's immediate parent div
  const parent = input.parentElement;
  parent.insertAdjacentElement('afterend', err);
}

/**
 * Clear inline error for an input.
 * @param {string} inputId
 */
function clearInlineError(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.style.outline = '';
  const err = document.getElementById(inputId + '-error');
  if (err) err.remove();
}

// Auto-clear error when user starts typing / changing
document.addEventListener('input', function (e) {
  if (e.target && e.target.id) clearInlineError(e.target.id);
}, true);
document.addEventListener('change', function (e) {
  if (e.target && e.target.id) clearInlineError(e.target.id);
}, true);


// ── 2. Offline / Network Detection ──────────────────────────

const OfflineManager = {
  _banner: null,

  init() {
    this._render();
    window.addEventListener('online',  () => this._render());
    window.addEventListener('offline', () => this._render());
  },

  isOnline() { return navigator.onLine; },

  _render() {
    if (!navigator.onLine) {
      if (!this._banner) {
        this._banner = document.createElement('div');
        this._banner.id = 'offline-banner';
        this._banner.setAttribute('role', 'status');
        this._banner.style.cssText =
          'position:fixed;top:0;left:0;right:0;z-index:10000;display:flex;' +
          'align-items:center;justify-content:center;gap:8px;' +
          'background:#f59e0b;color:#fff;font-size:13px;font-weight:600;' +
          'padding:10px 16px;box-shadow:0 2px 8px rgba(0,0,0,0.15);';
        this._banner.innerHTML =
          '<span class="material-symbols-outlined" style="font-size:18px">wifi_off</span>' +
          'You are offline — some features may be unavailable';
        document.body.insertAdjacentElement('afterbegin', this._banner);
      }
    } else {
      if (this._banner) { this._banner.remove(); this._banner = null; }
    }
  },

  /** Returns false and shows a toast if offline. */
  guardAction(label) {
    if (!navigator.onLine) {
      NotificationManager.show(label + ' is unavailable while offline.', 'warning');
      return false;
    }
    return true;
  }
};


// ── 3. User Manager ──────────────────────────────────────────

class UserManager {
  constructor() {
    this._user = null;
    this._load();
  }

  get currentUser() { return this._user; }

  _load() {
    try {
      const raw = localStorage.getItem('timely_user');
      this._user = raw ? JSON.parse(raw) : null;
    } catch { this._user = null; }
  }

  _initials(name) {
    return (name || '')
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  login(name, email) {
    this._user = {
      name,
      email: email || '',
      initials: this._initials(name),
      loginTime: new Date().toISOString()
    };
    localStorage.setItem('timely_user', JSON.stringify(this._user));
    return this._user;
  }

  logout() {
    this._user = null;
    localStorage.removeItem('timely_user');
    window.location.href = 'index.html';
  }

  updateUI() {
    if (!this._user) return;
    document.querySelectorAll('.user-name').forEach(el => { el.textContent = this._user.name; });
    document.querySelectorAll('.user-initials').forEach(el => { el.textContent = this._user.initials; });
    const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    document.querySelectorAll('.welcome-message').forEach(el => {
      el.textContent = `${greet}, ${this._user.name.split(' ')[0]} 👋`;
    });
  }

  // Legacy alias used by old pages
  getInitials(name) { return this._initials(name); }
  loadUser() { return this._user; }
}


// ── 4. Task Manager ──────────────────────────────────────────

class TaskManager {
  constructor() {
    this.tasks = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem('timely_tasks');
      return raw ? JSON.parse(raw) : this._sample();
    } catch { return this._sample(); }
  }

  _sample() {
    const today = new Date();
    const d = (offset) => {
      const dt = new Date(today);
      dt.setDate(dt.getDate() + offset);
      return dt.toISOString().split('T')[0];
    };
    return [
      { id: 1, name: 'Manuscript Review: Chapter 4', status: 'in-progress', priority: 'high',     deadline: d(2),  category: 'Publishing', completed: false },
      { id: 2, name: 'Client Brief: Atelier Branding',  status: 'todo',        priority: 'normal',   deadline: d(5),  category: 'Design',     completed: false },
      { id: 3, name: 'Quarterly Financial Sync',         status: 'done',        priority: 'normal',   deadline: d(-3), category: 'Admin',      completed: true  },
      { id: 4, name: 'Curate Summer Collection',         status: 'in-progress', priority: 'high',     deadline: d(1),  category: 'Creative',   completed: false },
      { id: 5, name: 'Photography Session',              status: 'todo',        priority: 'critical', deadline: d(0),  category: 'Production', completed: false },
    ];
  }

  _save() { localStorage.setItem('timely_tasks', JSON.stringify(this.tasks)); }

  addTask(data) {
    const t = {
      id: Date.now(),
      name:     data.name     || 'Untitled Task',
      status:   data.status   || 'todo',
      priority: data.priority || 'normal',
      deadline: data.deadline || new Date().toISOString().split('T')[0],
      category: data.category || 'General',
      completed: false,
      createdAt: new Date().toISOString()
    };
    this.tasks.unshift(t);
    this._save();
    return t;
  }

  updateTask(id, updates) {
    const i = this.tasks.findIndex(t => t.id === id);
    if (i !== -1) { this.tasks[i] = { ...this.tasks[i], ...updates }; this._save(); return this.tasks[i]; }
    return null;
  }

  deleteTask(id) { this.tasks = this.tasks.filter(t => t.id !== id); this._save(); }

  toggleComplete(id) {
    const t = this.tasks.find(t => t.id === id);
    if (t) { t.completed = !t.completed; t.status = t.completed ? 'done' : 'todo'; this._save(); }
    return t || null;
  }

  getTasksByStatus(status) {
    if (status === 'all')  return this.tasks;
    if (status === 'done') return this.tasks.filter(t => t.completed);
    return this.tasks.filter(t => t.status === status && !t.completed);
  }

  getTasksByDate(date) {
    return this.tasks.filter(t => (t.deadline || '').split('T')[0] === date);
  }

  getStats() {
    const total = this.tasks.length;
    const completed = this.tasks.filter(t => t.completed).length;
    const overdue = this.tasks.filter(t => !t.completed && t.deadline && t.deadline < new Date().toISOString().split('T')[0]).length;
    return { total, completed, overdue, completionRate: total ? Math.round((completed / total) * 100) : 0 };
  }
}


// ── 5. Notification Manager (Toast) ──────────────────────────

class NotificationManager {
  static show(message, type = 'info') {
    const existing = document.getElementById('timely-toast');
    if (existing) existing.remove();

    const bg = { success: '#003533', error: '#dc2626', warning: '#f59e0b', info: '#1d4ed8' };
    const ic = { success: 'check_circle', error: 'error', warning: 'warning', info: 'info' };

    const toast = document.createElement('div');
    toast.id = 'timely-toast';
    toast.setAttribute('role', 'alert');
    toast.style.cssText =
      `position:fixed;bottom:24px;right:24px;z-index:9999;` +
      `display:flex;align-items:center;gap:10px;` +
      `padding:14px 20px;border-radius:16px;` +
      `background:${bg[type] || bg.info};color:#fff;` +
      `font-size:14px;font-weight:600;` +
      `box-shadow:0 8px 30px rgba(0,0,0,0.2);` +
      `opacity:0;transform:translateY(12px);transition:all 0.25s ease;`;
    toast.innerHTML =
      `<span class="material-symbols-outlined" style="font-size:20px">${ic[type] || ic.info}</span>` +
      `<span>${message}</span>`;

    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  }
}


// ── 6. Delete Confirm Modal ───────────────────────────────────

const DeleteModal = {
  _cb: null,

  confirm(taskName) {
    return new Promise((resolve) => {
      let modal = document.getElementById('delete-confirm-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'delete-confirm-modal';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.style.cssText =
          'display:none;position:fixed;inset:0;z-index:10001;' +
          'background:rgba(0,0,0,0.3);backdrop-filter:blur(4px);' +
          'align-items:center;justify-content:center;padding:16px;';
        modal.innerHTML = `
          <div style="background:#fff;width:100%;max-width:360px;border-radius:24px;padding:32px;box-shadow:0 20px 60px rgba(0,0,0,0.2);">
            <div style="display:flex;align-items:flex-start;gap:16px;margin-bottom:24px;">
              <div style="width:48px;height:48px;border-radius:16px;background:#fef2f2;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                <span class="material-symbols-outlined" style="color:#dc2626;font-size:24px">delete_forever</span>
              </div>
              <div>
                <p style="font-weight:700;font-size:16px;margin-bottom:4px;">Delete Task?</p>
                <p id="delete-modal-body" style="font-size:13px;color:#666;"></p>
              </div>
            </div>
            <div style="display:flex;gap:12px;">
              <button id="del-cancel" style="flex:1;padding:12px;border:1px solid #e5e7eb;border-radius:999px;font-weight:600;font-size:14px;cursor:pointer;background:transparent;">Cancel</button>
              <button id="del-confirm" style="flex:1;padding:12px;background:#dc2626;color:#fff;border:none;border-radius:999px;font-weight:600;font-size:14px;cursor:pointer;">Delete</button>
            </div>
          </div>`;
        document.body.appendChild(modal);
        document.getElementById('del-cancel').onclick  = () => this._close(false);
        document.getElementById('del-confirm').onclick = () => this._close(true);
        modal.addEventListener('click', e => { if (e.target === modal) this._close(false); });
      }

      document.getElementById('delete-modal-body').textContent =
        `"${taskName}" will be permanently removed.`;
      this._cb = resolve;
      modal.style.display = 'flex';
    });
  },

  _close(result) {
    const modal = document.getElementById('delete-confirm-modal');
    if (modal) modal.style.display = 'none';
    if (this._cb) { this._cb(result); this._cb = null; }
  }
};


// ── 7. Forgot Password Modal ─────────────────────────────────

const ForgotPasswordModal = {
  show() {
    let modal = document.getElementById('forgot-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'forgot-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.style.cssText =
        'display:none;position:fixed;inset:0;z-index:10001;' +
        'background:rgba(0,0,0,0.3);backdrop-filter:blur(4px);' +
        'align-items:center;justify-content:center;padding:16px;';
      modal.innerHTML = `
        <div style="background:#fff;width:100%;max-width:400px;border-radius:28px;padding:36px;box-shadow:0 20px 60px rgba(0,0,0,0.2);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <p style="font-weight:700;font-size:20px;font-family:serif;color:#003533">Reset Password</p>
            <button id="forgot-close" style="background:none;border:none;cursor:pointer;padding:4px;">
              <span class="material-symbols-outlined" style="font-size:22px;color:#666">close</span>
            </button>
          </div>
          <p style="font-size:13px;color:#666;margin-bottom:24px;">Enter your email and we'll send a reset link.</p>
          <div id="forgot-success-state" style="display:none;text-align:center;padding:16px 0;">
            <span class="material-symbols-outlined" style="font-size:48px;color:#003533">mark_email_read</span>
            <p style="font-weight:700;margin-top:8px;color:#003533">Check your inbox!</p>
            <p style="font-size:13px;color:#666;margin-top:4px;">A reset link has been sent to your email.</p>
          </div>
          <div id="forgot-form-state">
            <input id="forgot-email" type="email" placeholder="you@example.com"
              style="width:100%;background:#f6f3ee;border:none;border-radius:12px;padding:14px 18px;font-size:14px;margin-bottom:4px;box-sizing:border-box;">
            <div style="height:20px;"></div>
            <button id="forgot-submit"
              style="width:100%;background:linear-gradient(135deg,#003533,#0f4d4a);color:#fff;border:none;border-radius:999px;padding:14px;font-weight:700;font-size:15px;cursor:pointer;">
              Send Reset Link
            </button>
          </div>
        </div>`;
      document.body.appendChild(modal);

      document.getElementById('forgot-close').onclick = () => this.hide();
      modal.addEventListener('click', e => { if (e.target === modal) this.hide(); });

      document.getElementById('forgot-submit').onclick = () => {
        const emailInput = document.getElementById('forgot-email');
        const val = emailInput.value.trim();
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        clearInlineError('forgot-email');
        if (!val) {
          showInlineError('forgot-email', 'Email is required');
          return;
        }
        if (!re.test(val)) {
          showInlineError('forgot-email', 'Enter a valid email address');
          return;
        }
        // Simulate sending
        const btn = document.getElementById('forgot-submit');
        btn.textContent = 'Sending…';
        btn.disabled = true;
        setTimeout(() => {
          document.getElementById('forgot-form-state').style.display = 'none';
          document.getElementById('forgot-success-state').style.display = 'block';
          btn.textContent = 'Send Reset Link';
          btn.disabled = false;
        }, 1200);
      };
    }
    // Reset state
    document.getElementById('forgot-form-state').style.display = 'block';
    document.getElementById('forgot-success-state').style.display = 'none';
    if (document.getElementById('forgot-email')) document.getElementById('forgot-email').value = '';
    modal.style.display = 'flex';
  },

  hide() {
    const m = document.getElementById('forgot-modal');
    if (m) m.style.display = 'none';
  }
};


// ── 8. Bootstrap ─────────────────────────────────────────────

const userManager = new UserManager();
const taskManager = new TaskManager();

// Make global
window.userManager    = userManager;
window.taskManager    = taskManager;
window.NotificationManager  = NotificationManager;
window.OfflineManager       = OfflineManager;
window.DeleteModal          = DeleteModal;
window.ForgotPasswordModal  = ForgotPasswordModal;
window.showInlineError      = showInlineError;
window.clearInlineError     = clearInlineError;

document.addEventListener('DOMContentLoaded', () => {
  OfflineManager.init();

  if (userManager.currentUser) userManager.updateUI();

  document.querySelectorAll('.logout-btn').forEach(btn => {
    btn.addEventListener('click', e => { e.preventDefault(); userManager.logout(); });
  });
});