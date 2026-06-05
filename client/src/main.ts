import { isAuthenticated } from './auth';
import { renderLoginPage } from './pages/login';
import { renderDashboard } from './pages/dashboard';

function router(): void {
  const hash = window.location.hash || '#/login';

  if (!isAuthenticated() && hash !== '#/login') {
    window.location.hash = '#/login';
    return;
  }

  if (isAuthenticated() && hash === '#/login') {
    window.location.hash = '#/dashboard';
    return;
  }

  switch (hash) {
    case '#/login':
      renderLoginPage();
      break;
    case '#/dashboard':
      renderDashboard();
      break;
    default:
      window.location.hash = '#/dashboard';
  }
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', router);
