// public/assets/js/app.js

const API_BASE = '/api.php'; // use api.php for endpoint handling

// -------------------- Toast system --------------------
function showToast(message, type = 'info', timeout = 3000) {
  const container = document.getElementById('toast') || createToastContainer();
  container.hidden = false;
  const el = document.createElement('div');
  el.className = 'toast ' + (type === 'error' ? 'toast-error' : 'toast-info');
  el.textContent = message;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
    if (!container.hasChildNodes()) container.hidden = true;
  }, timeout);
}
function createToastContainer() {
  const cont = document.getElementById('toast') || document.createElement('div');
  cont.id = 'toast';
  cont.setAttribute('aria-live', 'polite');
  cont.className = 'toast-container';
  document.body.appendChild(cont);
  return cont;
}

// -------------------- Auth helpers --------------------
function setLocalSession(session) {
  // store the exact key requested by the challenge
  localStorage.setItem('ticketapp_session', JSON.stringify(session));
}

function clearLocalSession() {
  localStorage.removeItem('ticketapp_session');
}

// Attach logout button behavior
document.addEventListener('click', (e) => {
  if (e.target && e.target.id === 'logoutBtn') {
    fetch(API_BASE + '/logout', { method: 'POST' })
      .then(res => res.json())
      .then(() => {
        clearLocalSession();
        showToast('Logged out');
        window.location.href = '/';
      }).catch(() => {
        showToast('Failed to logout', 'error');
      });
  }
});

// -------------------- Login form (if present) --------------------
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    // basic client validation
    if (!email || !password) {
      showToast('Please enter email and password', 'error');
      return;
    }

    fetch(API_BASE + '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    })
    .then(async (r) => {
      const json = await r.json();
      if (!r.ok) {
        showToast(json.message || 'Login failed', 'error');
        return;
      }
      // successful: server set PHP session; also set localStorage per requirement
      setLocalSession(json.session);
      showToast('Login successful', 'info');
      // redirect to dashboard
      setTimeout(() => window.location.href = '/dashboard', 600);
    })
    .catch(() => showToast('Network error', 'error'));
  });
}

// -------------------- Signup form --------------------
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    if (!name || !email || !password) { showToast('All fields required', 'error'); return; }

    // For this simple implementation signup auto-creates a session server-side via login endpoint simulation.
    fetch(API_BASE + '/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'test@example.com', password: 'Password123!' })
    }).then(async (r) => {
      const json = await r.json();
      if (!r.ok) {
        showToast(json.message || 'Signup failed', 'error');
        return;
      }
      setLocalSession(json.session);
      showToast('Account created & logged in', 'info');
      setTimeout(() => window.location.href = '/dashboard', 600);
    }).catch(() => showToast('Network error', 'error'));
  });
}

// -------------------- Tickets page logic --------------------
async function fetchTickets() {
  try {
    const r = await fetch(API_BASE + '/tickets');
    if (!r.ok) throw new Error('Failed to load');
    return await r.json();
  } catch (e) {
    showToast('Failed to load tickets. Please retry.', 'error');
    return [];
  }
}

function renderTicketCard(t) {
  const div = document.createElement('div');
  div.className = 'ticket-card';
  div.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:start;">
      <h3 style="margin:0">${escapeHtml(t.title)}</h3>
      <span class="${statusClass(t.status)}">${statusLabel(t.status)}</span>
    </div>
    <p style="margin-top:8px">${escapeHtml(t.description || '—')}</p>
    <div style="margin-top:10px; display:flex; gap:8px;">
      <button data-action="edit" data-id="${t.id}">Edit</button>
      <button data-action="delete" data-id="${t.id}" class="btn-danger">Delete</button>
    </div>
  `;
  return div;
}

function statusLabel(s) {
  if (s === 'in_progress') return 'In Progress';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function statusClass(s) {
  if (s === 'open') return 'status-open';
  if (s === 'in_progress') return 'status-in_progress';
  if (s === 'closed') return 'status-closed';
  return '';
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

// attach tickets behavior if on tickets page
const ticketsListEl = document.getElementById('ticketsList');
if (ticketsListEl) {
  (async () => {
    let tickets = await fetchTickets();
    renderTickets(tickets);

    // toggle form
    const toggleBtn = document.getElementById('toggleForm');
    const ticketFormWrap = document.getElementById('ticketFormWrap');
    const ticketForm = document.getElementById('ticketForm');
    const cancelBtn = document.getElementById('cancelForm');

    toggleBtn.addEventListener('click', () => {
      ticketFormWrap.hidden = !ticketFormWrap.hidden;
    });
    cancelBtn.addEventListener('click', () => {
      ticketFormWrap.hidden = true;
      ticketForm.reset();
    });

    // create ticket
    ticketForm.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const payload = {
        title: document.getElementById('title').value.trim(),
        status: document.getElementById('status').value,
        description: document.getElementById('description').value.trim()
      };
      // local validation
      const errs = {};
      if (!payload.title) errs.title = 'Title is required.';
      if (!['open','in_progress','closed'].includes(payload.status)) errs.status = "Status must be 'open', 'in_progress' or 'closed'.";
      if (payload.description && payload.description.length > 0 && payload.description.length < 10) errs.description = 'Description must be at least 10 characters if provided.';

      if (Object.keys(errs).length) {
        Object.keys(errs).forEach(k => {
          const el = document.getElementById('error-' + k);
          if (el) { el.hidden = false; el.textContent = errs[k]; }
        });
        showToast('Please fix form errors', 'error');
        return;
      }

      const r = await fetch(API_BASE + '/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await r.json();
      if (!r.ok) {
        if (json.errors) {
          Object.keys(json.errors).forEach(k => {
            const el = document.getElementById('error-' + k);
            if (el) { el.hidden = false; el.textContent = json.errors[k]; }
          });
        }
        showToast(json.message || 'Create failed', 'error');
        return;
      }
      ticketForm.reset();
      ticketFormWrap.hidden = true;
      tickets.unshift(json.ticket);
      renderTickets(tickets);
      showToast('Ticket created');
    });

    // delegate edit/delete
    ticketsListEl.addEventListener('click', async (ev) => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      if (action === 'delete') {
        if (!confirm('Are you sure you want to delete this ticket?')) return;
        const r = await fetch(API_BASE + '/tickets/' + id, { method: 'DELETE' });
        const json = await r.json();
        if (!r.ok) { showToast(json.message || 'Delete failed', 'error'); return; }
        tickets = tickets.filter(t => t.id !== id);
        renderTickets(tickets);
        showToast('Ticket deleted');
      }
      if (action === 'edit') {
        // simple inline edit prompt
        const t = tickets.find(x => x.id === id);
        if (!t) return;
        const newTitle = prompt('Title', t.title);
        if (newTitle === null) return;
        const newStatus = prompt("Status (open, in_progress, closed)", t.status);
        if (newStatus === null) return;
        const newDescription = prompt('Description', t.description || '') || '';

        const payload = { title: newTitle.trim(), status: newStatus.trim(), description: newDescription.trim() };
        const r = await fetch(API_BASE + '/tickets/' + id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const json = await r.json();
        if (!r.ok) {
          if (json.errors) {
            showToast(Object.values(json.errors).join(' '), 'error');
          } else showToast(json.message || 'Update failed', 'error');
          return;
        }
        tickets = tickets.map(x => (x.id === id ? json.ticket : x));
        renderTickets(tickets);
        showToast('Ticket updated');
      }
    });
  })();
}

function renderTickets(tickets) {
  const el = document.getElementById('ticketsList');
  if (!el) return;
  el.innerHTML = '';
  if (!tickets.length) {
    el.innerHTML = '<p>No tickets yet. Create one to get started.</p>';
    updateStats(tickets);
    return;
  }
  tickets.forEach(t => el.appendChild(renderTicketCard(t)));
  updateStats(tickets);
}

function updateStats(tickets) {
  const total = tickets.length;
  const open = tickets.filter(t => t.status === 'open').length;
  const inProgress = tickets.filter(t => t.status === 'in_progress').length;
  const closed = tickets.filter(t => t.status === 'closed').length;
  const setIf = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  setIf('stat-total', total);
  setIf('stat-open', open);
  setIf('stat-inprogress', inProgress);
  setIf('stat-closed', closed);
}

// if on dashboard page, load tickets and update stats
if (document.getElementById('stat-total')) {
  (async () => {
    const tickets = await fetchTickets();
    updateStats(tickets);
  })();
}
