export function renderSidebar(activePage: string): string {
  const navItems = [
    { id: 'dashboard', icon: '▦', label: 'Dashboard', hash: '#/dashboard' },
    { id: 'settings', icon: '⚙', label: 'Settings', hash: '#/settings' },
  ];

  const renderNavItem = (item: typeof navItems[0], isMobile: boolean = false) => {
    const isActive = activePage === item.id;
    return `
      <button
        class="nav-item ${isActive ? 'active' : ''}"
        data-page="${item.id}"
        data-hash="${item.hash}"
        onclick="window.location.hash='${item.hash}'"
      >
        <span class="nav-icon">${item.icon}</span>
        ${isMobile ? `<span class="nav-label-sm">${item.label}</span>` : `<span class="nav-label">${item.label}</span>`}
      </button>
    `;
  };

  const sidebar = `
    <aside class="sidebar" id="sidebar">
      <div class="logo">
        <span class="logo-icon">📡</span>
        <span class="logo-text">MQTT Center</span>
      </div>
      <nav class="nav">
        ${navItems.map((item) => renderNavItem(item)).join('')}
      </nav>
      <div class="connection-status" id="sidebar-status">
        <span class="status-dot disconnected" id="sidebar-status-dot"></span>
        <span class="status-text" id="sidebar-status-text">Disconnected</span>
      </div>
    </aside>
  `;

  const bottomNav = `
    <nav class="bottom-nav" id="bottom-nav">
      ${navItems.map((item) => renderNavItem(item, true)).join('')}
    </nav>
  `;

  return sidebar + bottomNav;
}
