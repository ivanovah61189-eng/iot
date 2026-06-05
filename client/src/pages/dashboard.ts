import {
  getCurrentUser,
  logout,
  fetchProfile,
  fetchUsers,
  createUserAccount,
  deleteUserAccount,
  regenerateSecret,
  fetchBrokerStatus,
} from '../auth';
import { renderHeader } from '../components/header';

let pollInterval: number | null = null;
let isSecretVisible = false;

export function renderDashboard(): void {
  const app = document.getElementById('app')!;
  const user = getCurrentUser();

  if (!user) {
    window.location.hash = '#/login';
    return;
  }

  // Clear any existing poll
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }

  // Draw initial skeleton
  app.innerHTML = `
    <div class="app-layout no-sidebar">
      ${renderHeader(user.username)}

      <main class="main-content" style="max-width: 1200px; margin: 0 auto; width: 100%;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-xl);">
          <h1 class="page-title animate-fade-in" style="margin-bottom: 0;">
            <span class="page-icon">⚡</span> MQTT Control Center
          </h1>
          <span class="badge badge-info animate-fade-in">System Mode: API + Broker</span>
        </div>

        <div class="dashboard-grid">
          <!-- CARD 1: Client Credentials & Setup -->
          <div class="card animate-fade-in" style="animation-delay: 0.05s;">
            <div class="card-header">
              <div class="card-icon">🔑</div>
              <h2 class="card-title">Your Client Credentials</h2>
            </div>
            <div class="card-body">
              <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: var(--space-md);">
                Use these credentials to configure your external MQTT client (or the Python emulator). Keep this secret secure!
              </p>
              
              <div class="settings-row">
                <span class="setting-label">Username</span>
                <span class="setting-value" style="font-family: inherit; font-weight: 600;">${user.username}</span>
              </div>
              
              <div class="settings-row" style="flex-direction: column; align-items: flex-start; gap: var(--space-xs);">
                <div style="display: flex; justify-content: space-between; width: 100%; align-items: center;">
                  <span class="setting-label">Secret Code (Password)</span>
                  <div style="display: flex; gap: var(--space-xs);">
                    <button class="btn btn-secondary btn-sm" id="btn-toggle-secret" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">👁 Show</button>
                    <button class="btn btn-secondary btn-sm" id="btn-copy-secret" style="padding: 0.25rem 0.5rem; font-size: 0.75rem;">📋 Copy</button>
                  </div>
                </div>
                <div id="secret-code-display" class="input-field" style="font-family: monospace; font-size: 0.9rem; background: rgba(0, 0, 0, 0.3); border-color: rgba(255, 255, 255, 0.05); margin-top: 4px; user-select: all;">
                  ••••••••••••••••••••••••••••••••
                </div>
              </div>

              <div style="margin-top: var(--space-lg); padding: var(--space-md); background: rgba(99, 102, 241, 0.05); border: 1px solid rgba(99, 102, 241, 0.1); border-radius: var(--radius-md);">
                <span style="font-size: 0.8rem; font-weight: 700; color: var(--accent-secondary); display: block; margin-bottom: var(--space-xs); text-transform: uppercase; letter-spacing: 0.05em;">Quick Connection Info</span>
                <code style="font-size: 0.75rem; color: var(--text-secondary); display: block; line-height: 1.6;">
                  Broker Host: <span style="color: var(--text-primary); font-weight: 600;">${window.location.hostname}</span><br>
                  TCP Port (TCP): <span style="color: var(--text-primary); font-weight: 600;">1883</span><br>
                  WebSocket Port (WS): <span style="color: var(--text-primary); font-weight: 600;">8080</span>
                </code>
              </div>

              <div style="margin-top: var(--space-md); text-align: right;">
                <button class="btn btn-danger btn-sm" id="btn-regen-secret">🔄 Regenerate Secret Code</button>
              </div>
            </div>
          </div>

          <!-- CARD 2: Active Connections -->
          <div class="card animate-fade-in" style="animation-delay: 0.1s;">
            <div class="card-header">
              <div class="card-icon">🔌</div>
              <h2 class="card-title">Connected MQTT Clients</h2>
              <span class="message-count-badge" id="client-count-badge" style="background: var(--accent-green);">0</span>
            </div>
            <div class="card-body">
              <p style="color: var(--text-secondary); font-size: 0.85rem; margin-bottom: var(--space-md);">
                List of external MQTT devices or controller CLI instances currently connected to the built-in broker.
              </p>
              
              <div id="clients-table-container" style="max-height: 300px; overflow-y: auto;">
                <!-- Filled dynamically -->
                <div class="empty-state">
                  <span class="empty-icon">🔌</span>
                  <span>No devices connected to the broker</span>
                </div>
              </div>
            </div>
          </div>

          <!-- CARD 3: Account & User Management (Full Width) -->
          <div class="card full-width animate-fade-in" style="animation-delay: 0.15s; margin-top: var(--space-lg);">
            <div class="card-header">
              <div class="card-icon">👥</div>
              <h2 class="card-title">Account Administration</h2>
            </div>
            <div class="card-body">
              <div style="display: grid; grid-template-columns: 1fr 300px; gap: var(--space-xl); align-items: start;">
                <!-- Accounts List -->
                <div>
                  <h3 style="font-size: 0.9rem; font-weight: 600; margin-bottom: var(--space-md); color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em;">Registered Accounts</h3>
                  <div style="overflow-x: auto;">
                    <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
                      <thead>
                        <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
                          <th style="padding: var(--space-sm) var(--space-md);">Username</th>
                          <th style="padding: var(--space-sm) var(--space-md);">Secret Code</th>
                          <th style="padding: var(--space-sm) var(--space-md);">Created At</th>
                          <th style="padding: var(--space-sm) var(--space-md); text-align: right;">Action</th>
                        </tr>
                      </thead>
                      <tbody id="accounts-table-body">
                        <!-- Filled dynamically -->
                      </tbody>
                    </table>
                  </div>
                </div>

                <!-- Create Account Form -->
                <div style="background: rgba(255, 255, 255, 0.02); border: 1px solid var(--border-color); border-radius: var(--radius-md); padding: var(--space-lg);">
                  <h3 style="font-size: 0.9rem; font-weight: 600; margin-bottom: var(--space-md); color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em;">Create Account</h3>
                  <div style="display: flex; flex-direction: column; gap: var(--space-md);">
                    <div class="form-group" style="display: flex; flex-direction: column; gap: var(--space-xs);">
                      <label for="new-username" style="font-size: 0.75rem; color: var(--text-secondary); font-weight: 600;">Username</label>
                      <input type="text" id="new-username" class="input-field" placeholder="e.g. test_client" />
                    </div>
                    <div class="form-group" style="display: flex; flex-direction: column; gap: var(--space-xs);">
                      <label for="new-password" style="font-size: 0.75rem; color: var(--text-secondary); font-weight: 600;">Password</label>
                      <input type="password" id="new-password" class="input-field" placeholder="••••••••" />
                    </div>
                    <div id="create-user-error" style="color: var(--accent-red); font-size: 0.8rem; display: none;"></div>
                    <button class="btn btn-primary" id="btn-create-user" style="margin-top: 4px;">➕ Create User</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;

  // Start polling active connections
  pollBrokerStatus();
  pollInterval = window.setInterval(pollBrokerStatus, 3000);

  // Load registered users list
  loadAccountsList();

  // Wire events
  wireEvents(user.id);
}

function wireEvents(currentUserId: number): void {
  // Sign Out
  const logoutBtn = document.getElementById('header-logout-btn');
  logoutBtn?.addEventListener('click', () => {
    if (pollInterval) clearInterval(pollInterval);
    logout();
    window.location.hash = '#/login';
  });

  // Toggle Secret Code Visibility
  const toggleBtn = document.getElementById('btn-toggle-secret');
  const secretDisplay = document.getElementById('secret-code-display');
  toggleBtn?.addEventListener('click', () => {
    const user = getCurrentUser();
    if (!user || !secretDisplay || !toggleBtn) return;

    isSecretVisible = !isSecretVisible;
    if (isSecretVisible) {
      secretDisplay.textContent = user.secret_code;
      toggleBtn.textContent = '🙈 Hide';
    } else {
      secretDisplay.textContent = '••••••••••••••••••••••••••••••••';
      toggleBtn.textContent = '👁 Show';
    }
  });

  // Copy Secret Code
  const copyBtn = document.getElementById('btn-copy-secret');
  copyBtn?.addEventListener('click', () => {
    const user = getCurrentUser();
    if (!user || !copyBtn) return;

    navigator.clipboard.writeText(user.secret_code).then(() => {
      const originalText = copyBtn.innerHTML;
      copyBtn.innerHTML = '✓ Copied!';
      copyBtn.classList.add('glow');
      setTimeout(() => {
        copyBtn.innerHTML = originalText;
        copyBtn.classList.remove('glow');
      }, 1500);
    });
  });

  // Regenerate Secret Code
  const regenBtn = document.getElementById('btn-regen-secret');
  regenBtn?.addEventListener('click', () => {
    if (!confirm('Are you sure you want to regenerate your secret code? Your current clients using this code will be disconnected.')) {
      return;
    }

    regenerateSecret(currentUserId)
      .then((newSecret) => {
        // Refresh local details
        fetchProfile().then(() => {
          // Force UI state refresh
          const user = getCurrentUser();
          if (user && secretDisplay) {
            if (isSecretVisible) {
              secretDisplay.textContent = user.secret_code;
            }
            // Trigger copy visual feedback or update
            alert('Secret code regenerated successfully! Copy the new secret code.');
            renderDashboard(); // Re-draw everything to sync tables
          }
        });
      })
      .catch((err) => {
        alert('Failed to regenerate secret code: ' + err.message);
      });
  });

  // Create User Account
  const createUserBtn = document.getElementById('btn-create-user');
  createUserBtn?.addEventListener('click', () => {
    const usernameInput = document.getElementById('new-username') as HTMLInputElement;
    const passwordInput = document.getElementById('new-password') as HTMLInputElement;
    const errorDiv = document.getElementById('create-user-error');

    if (!usernameInput || !passwordInput || !errorDiv) return;

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    errorDiv.style.display = 'none';

    if (username.length < 3) {
      errorDiv.textContent = 'Username must be at least 3 characters long.';
      errorDiv.style.display = 'block';
      return;
    }
    if (password.length < 6) {
      errorDiv.textContent = 'Password must be at least 6 characters long.';
      errorDiv.style.display = 'block';
      return;
    }

    createUserBtn.textContent = 'Creating...';
    createUserBtn.setAttribute('disabled', 'true');

    createUserAccount(username, password)
      .then(() => {
        usernameInput.value = '';
        passwordInput.value = '';
        createUserBtn.textContent = '➕ Create User';
        createUserBtn.removeAttribute('disabled');
        loadAccountsList(); // reload the user list table
      })
      .catch((err) => {
        createUserBtn.textContent = '➕ Create User';
        createUserBtn.removeAttribute('disabled');
        errorDiv.textContent = err.message || 'Failed to create user account.';
        errorDiv.style.display = 'block';
      });
  });
}

function loadAccountsList(): void {
  const tbody = document.getElementById('accounts-table-body');
  if (!tbody) return;

  const currentUser = getCurrentUser();

  fetchUsers()
    .then((users) => {
      if (users.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="4" style="text-align: center; padding: var(--space-xl); color: var(--text-muted);">
              No registered accounts found
            </td>
          </tr>
        `;
        return;
      }

      tbody.innerHTML = users
        .map((u) => {
          const isSelf = currentUser && currentUser.id === u.id;
          const formattedDate = new Date(u.created_at).toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          });

          return `
            <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.03); transition: background 0.2s;">
              <td style="padding: var(--space-md); font-weight: 500; color: ${isSelf ? 'var(--accent-secondary)' : 'var(--text-primary)'};">
                ${u.username} ${isSelf ? '<span class="badge badge-success" style="font-size:0.6rem; padding:1px 4px; margin-left:4px;">You</span>' : ''}
              </td>
              <td style="padding: var(--space-md); font-family: monospace; font-size: 0.8rem; color: var(--text-secondary);">
                <span id="secret-cell-${u.id}" style="user-select: all;">${u.secret_code}</span>
                <button class="btn btn-secondary btn-sm" onclick="navigator.clipboard.writeText('${u.secret_code}').then(() => { this.textContent = '✓'; setTimeout(() => this.textContent = '📋', 1000); })" style="padding: 2px 4px; font-size:0.7rem; border-color:transparent; margin-left: 5px;">📋</button>
              </td>
              <td style="padding: var(--space-md); color: var(--text-muted); font-size: 0.8rem;">
                ${formattedDate}
              </td>
              <td style="padding: var(--space-md); text-align: right;">
                <button class="btn btn-danger btn-sm" data-delete-id="${u.id}" ${isSelf ? 'disabled style="opacity: 0.4; cursor: not-allowed;" title="You cannot delete yourself"' : ''}>
                  ✕ Delete
                </button>
              </td>
            </tr>
          `;
        })
        .join('');

      // Wire delete buttons
      tbody.querySelectorAll('button[data-delete-id]').forEach((btn) => {
        const id = parseInt((btn as HTMLElement).dataset.deleteId || '', 10);
        if (isNaN(id)) return;

        btn.addEventListener('click', () => {
          if (!confirm('Are you sure you want to delete this user account? This cannot be undone.')) {
            return;
          }

          deleteUserAccount(id)
            .then(() => {
              loadAccountsList();
            })
            .catch((err) => {
              alert('Failed to delete user account: ' + err.message);
            });
        });
      });
    })
    .catch((err) => {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; padding: var(--space-xl); color: var(--accent-red);">
            Failed to load users: ${err.message}
          </td>
        </tr>
      `;
    });
}

function pollBrokerStatus(): void {
  const container = document.getElementById('clients-table-container');
  const countBadge = document.getElementById('client-count-badge');
  if (!container || !countBadge) return;

  fetchBrokerStatus()
    .then((status) => {
      const clients = status.connected_clients || [];
      countBadge.textContent = String(clients.length);

      if (clients.length === 0) {
        container.innerHTML = `
          <div class="empty-state">
            <span class="empty-icon">🔌</span>
            <span>No devices connected to the broker</span>
          </div>
        `;
        return;
      }

      const tableContent = `
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
          <thead>
            <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
              <th style="padding: var(--space-sm) 0;">Client ID</th>
              <th style="padding: var(--space-sm) 0;">User Account</th>
              <th style="padding: var(--space-sm) 0; text-align: right;">Connected At</th>
            </tr>
          </thead>
          <tbody>
            ${clients
              .map((c: any) => {
                const connectedDate = new Date(c.connected_at);
                const timeStr = connectedDate.toLocaleTimeString(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                });

                return `
                  <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.02);">
                    <td style="padding: var(--space-sm) 0; font-family: monospace; font-weight: 600; color: var(--accent-cyan); display: flex; align-items: center; gap: 6px;">
                      <span class="status-dot connected" style="width: 6px; height: 6px; box-shadow: 0 0 6px var(--accent-green);"></span>
                      ${c.id}
                    </td>
                    <td style="padding: var(--space-sm) 0; color: var(--text-primary);">
                      ${c.username}
                    </td>
                    <td style="padding: var(--space-sm) 0; text-align: right; color: var(--text-muted); font-size: 0.8rem;">
                      ${timeStr}
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      `;

      container.innerHTML = tableContent;
    })
    .catch((err) => {
      console.error('Failed to poll broker status:', err);
    });
}
