const loginSection = document.querySelector('#admin-login');
const dashboard = document.querySelector('#admin-dashboard');
const account = document.querySelector('#admin-account');
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));

async function verifyAdmin() {
  const response = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
  const data = response.ok ? await response.json() : {};
  if (!data.user) {
    location.replace('/login.html#admin');
    return false;
  }
  if (!data.isAdmin) {
    loginSection.hidden = false;
    dashboard.hidden = true;
    account.textContent = '';
    document.querySelector('#admin-login-message').textContent = `当前 GitHub 账号 ${data.user.login || ''} 不在管理员列表中。请检查 Cloudflare 的 ADMIN_GITHUB_IDS 或 ADMIN_GITHUB_LOGINS。`;
    return false;
  }
  loginSection.hidden = true;
  dashboard.hidden = false;
  account.innerHTML = `<img src="${escapeHTML(data.user.avatar_url)}" alt=""><span>${escapeHTML(data.user.name || data.user.login)}</span><button id="admin-logout" type="button">退出</button>`;
  document.querySelector('#admin-logout').addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
    location.replace('/login.html');
  });
  await loadBooks();
  await loadReviews();
  return true;
}

async function loadBooks() {
  const status = document.querySelector('#admin-status-filter')?.value || '';
  const q = document.querySelector('#admin-search')?.value.trim() || '';
  const params = new URLSearchParams({ limit: '100' });
  if (status) params.set('status', status);
  if (q) params.set('q', q);
  const response = await fetch(`/api/admin/novels?${params}`, { credentials: 'same-origin', cache: 'no-store' });
  const container = document.querySelector('#admin-books');
  if (!response.ok) {
    container.innerHTML = `<div class="empty-admin">无法读取作品列表（HTTP ${response.status}）</div>`;
    return;
  }
  const data = await response.json();
  if (!data.novels?.length) { container.innerHTML = '<div class="empty-admin">暂无作品</div>'; return; }
  container.innerHTML = `<table class="admin-table"><thead><tr><th>书名</th><th>作者</th><th>分类</th><th>章节</th><th>状态</th><th>操作</th></tr></thead><tbody>${data.novels.map(n => `<tr><td>${escapeHTML(n.title)}</td><td>${escapeHTML(n.author)}</td><td>${escapeHTML(n.category)}</td><td>${Number(n.chapter_count || 0)}</td><td>${escapeHTML(n.status)}</td><td><button data-delete="${escapeHTML(n.id)}" type="button">删除</button></td></tr>`).join('')}</tbody></table>`;
}

async function loadReviews() {
  const container = document.querySelector('#review-list');
  if (!container) return;
  container.innerHTML = '';
  const [novels, chapters] = await Promise.all([fetch('/api/admin/reviews', { credentials: 'same-origin', cache: 'no-store' }), fetch('/api/admin/moderation', { credentials: 'same-origin', cache: 'no-store' })]);
  if (novels.ok) { const data = await novels.json(); for (const n of data.novels || []) container.insertAdjacentHTML('beforeend', `<div class="review-card"><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.author)} · 待审核作品</p></div>`); }
  if (chapters.ok) { const data = await chapters.json(); for (const c of data.chapters || []) container.insertAdjacentHTML('beforeend', `<div class="review-card"><h3>${escapeHTML(c.novel_title)} · ${escapeHTML(c.title)}</h3><p>第 ${Number(c.chapter_order)} 章 · 待审核章节</p></div>`); }
  if (!container.innerHTML) container.innerHTML = '<div class="empty-admin">没有待审核内容</div>';
}

document.querySelector('#admin-refresh')?.addEventListener('click', loadBooks);
document.querySelector('#admin-search')?.addEventListener('input', () => clearTimeout(window.adminSearchTimer) || (window.adminSearchTimer = setTimeout(loadBooks, 250)));
document.querySelector('#admin-status-filter')?.addEventListener('change', loadBooks);
verifyAdmin();
