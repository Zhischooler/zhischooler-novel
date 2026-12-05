(() => {
  const loginUrl = '/api/auth/github';
  let checkingLogin = false;

  const style = document.createElement('style');
  style.textContent = `
    .account-login-prompt {
      border: 1px solid #d5d4cb;
      border-radius: 18px;
      background: transparent;
      color: inherit;
      cursor: pointer;
      font: inherit;
      font-size: 11px;
      padding: 6px 10px;
    }
    .account-login-prompt:hover { border-color: #526b55; color: #526b55; }
  `;
  document.head.append(style);

  async function checkCurrentUser() {
    try {
      const response = await fetch('/api/me', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        credentials: 'same-origin'
      });
      if (!response.ok) return null;
      const data = await response.json();
      return data.user || null;
    } catch {
      return null;
    }
  }

  async function handleLogin(event) {
    const link = event.target.closest('a[href="/api/auth/github"], .account-login-prompt');
    if (!link || checkingLogin) return;

    event.preventDefault();
    checkingLogin = true;
    try {
      const user = await checkCurrentUser();
      if (!user) {
        window.location.assign(loginUrl);
        return;
      }

      const displayName = user.name || user.login || 'GitHub 用户';
      const useCurrent = window.confirm(
        `检测到你刚刚登录的账号「${displayName}」。\n\n是否继续使用此账号？\n\n选择“确定”继续使用当前账号；选择“取消”重新进行 GitHub 登录。`
      );
      if (!useCurrent) window.location.assign(loginUrl);
    } finally {
      checkingLogin = false;
    }
  }

  function addPromptButton() {
    const menu = document.querySelector('#auth-area .user-menu');
    if (!menu || menu.querySelector('.account-login-prompt')) return;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'account-login-prompt';
    button.textContent = '登录';
    button.title = '确认是否继续使用当前 GitHub 账号';
    button.setAttribute('aria-label', '登录或确认当前账号');
    const logoutButton = menu.querySelector('#logout-button');
    menu.insertBefore(button, logoutButton || null);
  }

  document.addEventListener('click', handleLogin, true);

  const authArea = document.getElementById('auth-area');
  if (authArea) {
    new MutationObserver(addPromptButton).observe(authArea, { childList: true, subtree: true });
    addPromptButton();
  }
})();
