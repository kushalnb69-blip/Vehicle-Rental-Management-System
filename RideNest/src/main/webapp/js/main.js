/* =====================================================================
   RideNest Shared Frontend Utilities (Vanilla JS + Fetch API)
   ===================================================================== */

const RideNest = {
  /** Base path works when deployed as /RideNest.war or root context. */
  apiBase: 'api',

  async request(path, options = {}) {
    const config = {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options
    };
    const response = await fetch(`${this.apiBase}${path}`, config);
    let payload = {};
    try {
      payload = await response.json();
    } catch (_) {
      payload = { success: false, message: 'Unexpected server response.' };
    }
    if (!response.ok || payload.success === false) {
      throw new Error(payload.message || `Request failed (${response.status})`);
    }
    return payload;
  },

  escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  safeImage(url) {
    const cleaned = String(url || '').trim();
    if (cleaned.startsWith('images/') || cleaned.startsWith('https://') || cleaned.startsWith('http://')) {
      return cleaned;
    }
    return 'images/creta.jpg';
  },

  formatINR(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN', {
      maximumFractionDigits: 0
    });
  },

  showAlert(elementId, message, type = 'error') {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.textContent = message;
    el.className = `alert ${type === 'success' ? 'alert-success' : 'alert-error'}`;
    el.classList.remove('hidden');
  },

  hideAlert(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.classList.add('hidden');
  },

  statusClass(status) {
    return 'status-text status-' + String(status || '').toLowerCase();
  },

  async syncHeaderAuth() {
    const actionZone = document.getElementById('nav-auth-zone');
    if (!actionZone) return;
    try {
      const res = await this.request('/login', { method: 'GET' });
      if (res.data && res.data.authenticated) {
        if (res.data.role === 'ADMIN') {
          actionZone.innerHTML = `
            <a href="admin-dashboard.html" class="btn btn-navy btn-sm">Admin Console</a>
            <button type="button" class="btn btn-outline btn-sm" id="logout-btn">Logout</button>
          `;
        } else {
          actionZone.innerHTML = `
            <a href="profile.html" class="btn btn-outline btn-sm">${this.escapeHtml(res.data.fullName || 'Profile')}</a>
            <button type="button" class="btn btn-navy btn-sm" id="logout-btn">Logout</button>
          `;
        }
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
          logoutBtn.addEventListener('click', async () => {
            await this.request('/logout', { method: 'POST' });
            window.location.href = 'index.html';
          });
        }
      }
    } catch (_) {
      // Keep default Sign In / Register links
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  RideNest.syncHeaderAuth();

  // Handle Hero Quick Search form on index.html
  const heroForm = document.getElementById('hero-search-form');
  if (heroForm) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const params = new URLSearchParams();
      const loc = document.getElementById('hero-location')?.value?.trim();
      const pickup = document.getElementById('hero-pickup')?.value;
      const ret = document.getElementById('hero-return')?.value;
      if (loc) params.set('location', loc);
      if (pickup) params.set('pickupDate', pickup);
      if (ret) params.set('returnDate', ret);
      window.location.href = `vehicles.html?${params.toString()}`;
    });
  }
});
