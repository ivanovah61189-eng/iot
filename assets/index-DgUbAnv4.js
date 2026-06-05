(function(){const a=document.createElement("link").relList;if(a&&a.supports&&a.supports("modulepreload"))return;for(const t of document.querySelectorAll('link[rel="modulepreload"]'))r(t);new MutationObserver(t=>{for(const s of t)if(s.type==="childList")for(const o of s.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&r(o)}).observe(document,{childList:!0,subtree:!0});function n(t){const s={};return t.integrity&&(s.integrity=t.integrity),t.referrerPolicy&&(s.referrerPolicy=t.referrerPolicy),t.crossOrigin==="use-credentials"?s.credentials="include":t.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function r(t){if(t.ep)return;t.ep=!0;const s=n(t);fetch(t.href,s)}})();const T="https://iot-backend-placeholder.onrender.com",m="/api/auth",b="mqtt_auth_token",h="mqtt_user";function S(){return localStorage.getItem(b)}function y(){const e=localStorage.getItem(h);return e?JSON.parse(e):null}function C(){return!!S()}async function p(e,a={}){const n=S(),r={"Content-Type":"application/json"};n&&(r.Authorization=`Bearer ${n}`);const t=window.location.hostname.includes("github.io")?`${T}${e}`:e,s=await fetch(t,{...a,headers:{...r,...a.headers||{}}});if(!s.ok){const o=await s.json().catch(()=>({error:`HTTP Error ${s.status}`}));throw new Error(o.error||"Request failed")}return s.json()}async function k(e,a){const n=await p(`${m}/login`,{method:"POST",body:JSON.stringify({username:e,password:a})});return localStorage.setItem(b,n.token),localStorage.setItem(h,JSON.stringify(n.user)),n}async function $(e,a){const n=await p(`${m}/register`,{method:"POST",body:JSON.stringify({username:e,password:a})});return localStorage.setItem(b,n.token),localStorage.setItem(h,JSON.stringify(n.user)),n}function A(){localStorage.removeItem(b),localStorage.removeItem(h)}async function P(){const e=await p(`${m}/me`);return localStorage.setItem(h,JSON.stringify(e.user)),e.user}async function B(){return p(`${m}/users`)}async function M(e,a){return p(`${m}/users`,{method:"POST",body:JSON.stringify({username:e,password:a})})}async function z(e){return p(`${m}/users/${e}`,{method:"DELETE"})}async function D(e){return(await p(`${m}/users/${e}/regenerate`,{method:"POST"})).secret_code}async function O(){return p("/api/broker/status")}function U(){const e=document.getElementById("app");let a=!1;function n(){e.innerHTML=`
      <div class="auth-page">
        <div class="auth-card glass-strong">
          <div class="auth-title">
            <span class="auth-icon">📡</span>
            <span class="auth-app-name">MQTT Control Center</span>
          </div>
          <p class="auth-subtitle">${a?"Create your account to get started":"Sign in to your control panel"}</p>

          <form class="auth-form" id="auth-form">
            <div class="auth-field">
              <label for="auth-username">Username</label>
              <input
                type="text"
                id="auth-username"
                class="input-field"
                placeholder="Enter your username"
                autocomplete="username"
                required
              />
            </div>

            <div class="auth-field">
              <label for="auth-password">Password</label>
              <input
                type="password"
                id="auth-password"
                class="input-field"
                placeholder="Enter your password"
                autocomplete="${a?"new-password":"current-password"}"
                required
              />
            </div>

            ${a?`
              <div class="auth-field">
                <label for="auth-confirm-password">Confirm Password</label>
                <input
                  type="password"
                  id="auth-confirm-password"
                  class="input-field"
                  placeholder="Confirm your password"
                  autocomplete="new-password"
                  required
                />
              </div>
            `:""}

            <div class="auth-error" id="auth-error"></div>

            <button type="submit" class="btn btn-primary auth-btn" id="auth-submit-btn">
              <span class="btn-text">${a?"Create Account":"Sign In"}</span>
            </button>
          </form>

          <p class="auth-toggle">
            ${a?'Already have an account? <a id="auth-toggle-link">Sign In</a>':`Don't have an account? <a id="auth-toggle-link">Register</a>`}
          </p>
        </div>
      </div>
    `,r()}function r(){const o=document.getElementById("auth-form");document.getElementById("auth-toggle-link").addEventListener("click",c=>{c.preventDefault(),a=!a,n()}),o.addEventListener("submit",async c=>{c.preventDefault();const d=document.getElementById("auth-username").value.trim(),l=document.getElementById("auth-password").value,u=document.getElementById("auth-error"),f=document.getElementById("auth-submit-btn");if(!d||!l){t(u,"Please fill in all fields");return}if(a){const w=document.getElementById("auth-confirm-password").value;if(l!==w){t(u,"Passwords do not match");return}if(l.length<3){t(u,"Password must be at least 3 characters");return}}f.classList.add("loading"),s(u);try{a?await $(d,l):await k(d,l),window.location.hash="#/dashboard"}catch(w){t(u,w.message||"An error occurred"),f.classList.remove("loading")}})}function t(o,i){o.textContent=i,o.classList.add("visible")}function s(o){o.textContent="",o.classList.remove("visible")}n()}function N(e){return`
    <header class="header" id="header">
      <div class="header-left">
        <span class="header-icon">📡</span>
        <span class="header-title">MQTT Control Center</span>
      </div>
      <div class="header-right">
        <div class="user-info">
          <div class="user-avatar">${e.charAt(0).toUpperCase()}</div>
          <span class="user-name">${e}</span>
        </div>
        <button class="btn btn-secondary btn-sm" id="header-logout-btn" style="margin-left: 15px;">
          🚪 Sign Out
        </button>
      </div>
    </header>
  `}let g=null,v=!1;function I(){const e=document.getElementById("app"),a=y();if(!a){window.location.hash="#/login";return}g&&(clearInterval(g),g=null),e.innerHTML=`
    <div class="app-layout no-sidebar">
      ${N(a.username)}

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
                <span class="setting-value" style="font-family: inherit; font-weight: 600;">${a.username}</span>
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
  `,E(),g=window.setInterval(E,3e3),x(),_(a.id)}function _(e){const a=document.getElementById("header-logout-btn");a==null||a.addEventListener("click",()=>{g&&clearInterval(g),A(),window.location.hash="#/login"});const n=document.getElementById("btn-toggle-secret"),r=document.getElementById("secret-code-display");n==null||n.addEventListener("click",()=>{const i=y();!i||!r||!n||(v=!v,v?(r.textContent=i.secret_code,n.textContent="🙈 Hide"):(r.textContent="••••••••••••••••••••••••••••••••",n.textContent="👁 Show"))});const t=document.getElementById("btn-copy-secret");t==null||t.addEventListener("click",()=>{const i=y();!i||!t||navigator.clipboard.writeText(i.secret_code).then(()=>{const c=t.innerHTML;t.innerHTML="✓ Copied!",t.classList.add("glow"),setTimeout(()=>{t.innerHTML=c,t.classList.remove("glow")},1500)})});const s=document.getElementById("btn-regen-secret");s==null||s.addEventListener("click",()=>{confirm("Are you sure you want to regenerate your secret code? Your current clients using this code will be disconnected.")&&D(e).then(i=>{P().then(()=>{const c=y();c&&r&&(v&&(r.textContent=c.secret_code),alert("Secret code regenerated successfully! Copy the new secret code."),I())})}).catch(i=>{alert("Failed to regenerate secret code: "+i.message)})});const o=document.getElementById("btn-create-user");o==null||o.addEventListener("click",()=>{const i=document.getElementById("new-username"),c=document.getElementById("new-password"),d=document.getElementById("create-user-error");if(!i||!c||!d)return;const l=i.value.trim(),u=c.value;if(d.style.display="none",l.length<3){d.textContent="Username must be at least 3 characters long.",d.style.display="block";return}if(u.length<6){d.textContent="Password must be at least 6 characters long.",d.style.display="block";return}o.textContent="Creating...",o.setAttribute("disabled","true"),M(l,u).then(()=>{i.value="",c.value="",o.textContent="➕ Create User",o.removeAttribute("disabled"),x()}).catch(f=>{o.textContent="➕ Create User",o.removeAttribute("disabled"),d.textContent=f.message||"Failed to create user account.",d.style.display="block"})})}function x(){const e=document.getElementById("accounts-table-body");if(!e)return;const a=y();B().then(n=>{if(n.length===0){e.innerHTML=`
          <tr>
            <td colspan="4" style="text-align: center; padding: var(--space-xl); color: var(--text-muted);">
              No registered accounts found
            </td>
          </tr>
        `;return}e.innerHTML=n.map(r=>{const t=a&&a.id===r.id,s=new Date(r.created_at).toLocaleDateString(void 0,{year:"numeric",month:"short",day:"numeric"});return`
            <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.03); transition: background 0.2s;">
              <td style="padding: var(--space-md); font-weight: 500; color: ${t?"var(--accent-secondary)":"var(--text-primary)"};">
                ${r.username} ${t?'<span class="badge badge-success" style="font-size:0.6rem; padding:1px 4px; margin-left:4px;">You</span>':""}
              </td>
              <td style="padding: var(--space-md); font-family: monospace; font-size: 0.8rem; color: var(--text-secondary);">
                <span id="secret-cell-${r.id}" style="user-select: all;">${r.secret_code}</span>
                <button class="btn btn-secondary btn-sm" onclick="navigator.clipboard.writeText('${r.secret_code}').then(() => { this.textContent = '✓'; setTimeout(() => this.textContent = '📋', 1000); })" style="padding: 2px 4px; font-size:0.7rem; border-color:transparent; margin-left: 5px;">📋</button>
              </td>
              <td style="padding: var(--space-md); color: var(--text-muted); font-size: 0.8rem;">
                ${s}
              </td>
              <td style="padding: var(--space-md); text-align: right;">
                <button class="btn btn-danger btn-sm" data-delete-id="${r.id}" ${t?'disabled style="opacity: 0.4; cursor: not-allowed;" title="You cannot delete yourself"':""}>
                  ✕ Delete
                </button>
              </td>
            </tr>
          `}).join(""),e.querySelectorAll("button[data-delete-id]").forEach(r=>{const t=parseInt(r.dataset.deleteId||"",10);isNaN(t)||r.addEventListener("click",()=>{confirm("Are you sure you want to delete this user account? This cannot be undone.")&&z(t).then(()=>{x()}).catch(s=>{alert("Failed to delete user account: "+s.message)})})})}).catch(n=>{e.innerHTML=`
        <tr>
          <td colspan="4" style="text-align: center; padding: var(--space-xl); color: var(--accent-red);">
            Failed to load users: ${n.message}
          </td>
        </tr>
      `})}function E(){const e=document.getElementById("clients-table-container"),a=document.getElementById("client-count-badge");!e||!a||O().then(n=>{const r=n.connected_clients||[];if(a.textContent=String(r.length),r.length===0){e.innerHTML=`
          <div class="empty-state">
            <span class="empty-icon">🔌</span>
            <span>No devices connected to the broker</span>
          </div>
        `;return}const t=`
        <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.85rem;">
          <thead>
            <tr style="border-bottom: 1px solid var(--border-color); color: var(--text-muted);">
              <th style="padding: var(--space-sm) 0;">Client ID</th>
              <th style="padding: var(--space-sm) 0;">User Account</th>
              <th style="padding: var(--space-sm) 0; text-align: right;">Connected At</th>
            </tr>
          </thead>
          <tbody>
            ${r.map(s=>{const i=new Date(s.connected_at).toLocaleTimeString(void 0,{hour:"2-digit",minute:"2-digit",second:"2-digit"});return`
                  <tr style="border-bottom: 1px solid rgba(255, 255, 255, 0.02);">
                    <td style="padding: var(--space-sm) 0; font-family: monospace; font-weight: 600; color: var(--accent-cyan); display: flex; align-items: center; gap: 6px;">
                      <span class="status-dot connected" style="width: 6px; height: 6px; box-shadow: 0 0 6px var(--accent-green);"></span>
                      ${s.id}
                    </td>
                    <td style="padding: var(--space-sm) 0; color: var(--text-primary);">
                      ${s.username}
                    </td>
                    <td style="padding: var(--space-sm) 0; text-align: right; color: var(--text-muted); font-size: 0.8rem;">
                      ${i}
                    </td>
                  </tr>
                `}).join("")}
          </tbody>
        </table>
      `;e.innerHTML=t}).catch(n=>{console.error("Failed to poll broker status:",n)})}function L(){const e=window.location.hash||"#/login";if(!C()&&e!=="#/login"){window.location.hash="#/login";return}if(C()&&e==="#/login"){window.location.hash="#/dashboard";return}switch(e){case"#/login":U();break;case"#/dashboard":I();break;default:window.location.hash="#/dashboard"}}window.addEventListener("hashchange",L);window.addEventListener("DOMContentLoaded",L);
//# sourceMappingURL=index-DgUbAnv4.js.map
