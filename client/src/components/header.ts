export function renderHeader(username: string): string {
  const initial = username.charAt(0).toUpperCase();

  return `
    <header class="header" id="header">
      <div class="header-left">
        <span class="header-icon">📡</span>
        <span class="header-title">MQTT Control Center</span>
      </div>
      <div class="header-right">
        <div class="user-info">
          <div class="user-avatar">${initial}</div>
          <span class="user-name">${username}</span>
        </div>
        <button class="btn btn-secondary btn-sm" id="header-logout-btn" style="margin-left: 15px;">
          🚪 Sign Out
        </button>
      </div>
    </header>
  `;
}
