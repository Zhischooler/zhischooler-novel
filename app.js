async function loadUser() {
  const authArea = document.querySelector('#auth-area');
  try {
    const response = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error('未登录');
    const data = await response.json();
    if (!data.user) throw new Error('未登录');
    const name = String(data.user.name || data.user.login || 'GitHub 用户').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
    authArea.innerHTML = `<div class="user-menu"><img src="${String(data.user.avatar_url || '').replace(/"/g, '')}" alt=""><span>${name}</span><button id="logout-button" title="退出登录" type="button">↗</button></div>`;
    document.querySelector('#logout-button').addEventListener('click', async () => {
      await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
      location.reload();
    });
  } catch {
    authArea.innerHTML = '<a class="login-button" href="/login.html">读者登录 <span aria-hidden="true">↗</span></a>';
  }
}
loadUser();
