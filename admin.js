const loginSection = document.querySelector('#admin-login');
const dashboard = document.querySelector('#admin-dashboard');
const account = document.querySelector('#admin-account');
const message = document.querySelector('#admin-login-message');
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const request = (url, options = {}) => fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options });
const statusLabels = { draft: '草稿', pending: '待审核', published: '已发布', rejected: '已拒绝' };
let isAdmin = false;

function showLogin(text, user = null) {
  loginSection.hidden = false;
  dashboard.hidden = true;
  account.replaceChildren(); // Never leave a reader identity in the admin header.
  if (text) message.textContent = text;
  const actions = document.querySelector('#admin-login-actions');
  if (actions) actions.hidden = false;
  if (user) {
    const field = document.querySelector('#admin-account-hint');
    if (field) field.value = user.login || '';
  }
}

async function verifyAdmin() {
  try {
    const response = await request('/api/me', { headers: { Accept: 'application/json' } });
    const data = response.ok ? await response.json() : {};
    if (!data.user) {
      showLogin('请使用已配置为管理员的 GitHub 账号登录。');
      return;
    }
    if (!data.isAdmin) {
      showLogin(`当前账号 ${data.user.login || ''} 不是管理员。请填写管理员 GitHub 用户名后重新授权。`, data.user);
      return;
    }
    isAdmin = true;
    loginSection.hidden = true;
    dashboard.hidden = false;
    account.innerHTML = `<img src="${escapeHTML(data.user.avatar_url)}" alt=""><span>${escapeHTML(data.user.name || data.user.login)}</span><button id="admin-logout" type="button">退出</button>`;
    document.querySelector('#admin-logout').addEventListener('click', logout);
    await Promise.all([loadBooks(), loadReviews()]);
  } catch {
    showLogin('验证登录状态失败。请刷新页面，或重新登录。');
  }
}

async function logout() {
  await request('/api/logout', { method: 'POST' });
  location.replace('/login.html#admin');
}

document.querySelector('#admin-login-form')?.addEventListener('submit', event => {
  event.preventDefault();
  const login = document.querySelector('#admin-account-hint').value.trim().replace(/^@/, '');
  const target = new URL('/api/auth/github', location.origin);
  target.searchParams.set('return', '/admin.html');
  if (login) target.searchParams.set('github_login', login);
  location.assign(target.toString());
});

function showView(name) {
  document.querySelectorAll('.admin-view').forEach(view => { view.hidden = view.id !== `admin-view-${name}`; });
  document.querySelectorAll('.admin-nav').forEach(button => button.classList.toggle('active', button.dataset.adminView === name));
}
document.querySelectorAll('.admin-nav').forEach(button => button.addEventListener('click', () => showView(button.dataset.adminView)));

async function loadBooks() {
  if (!isAdmin) return;
  const params = new URLSearchParams({ limit: '50' });
  const status = document.querySelector('#admin-status-filter').value;
  const q = document.querySelector('#admin-search').value.trim();
  if (status) params.set('status', status);
  if (q) params.set('q', q);
  const response = await request(`/api/admin/novels?${params}`);
  const container = document.querySelector('#admin-books');
  if (!response.ok) { container.innerHTML = `<div class="empty-admin">作品列表读取失败（HTTP ${response.status}）。请检查 D1 数据库绑定和 migrations 是否已执行。</div>`; return; }
  const data = await response.json();
  if (!data.novels?.length) { container.innerHTML = '<div class="empty-admin">暂无作品。点击“新建作品”添加第一本。</div>'; return; }
  container.innerHTML = `<table class="admin-table"><thead><tr><th>书名</th><th>作者</th><th>分类</th><th>章节</th><th>状态</th><th>操作</th></tr></thead><tbody>${data.novels.map(n => `<tr><td>${escapeHTML(n.title)}</td><td>${escapeHTML(n.author)}</td><td>${escapeHTML(n.category)}</td><td>${Number(n.chapter_count || 0)}</td><td><span class="status-badge status-${escapeHTML(n.status)}">${statusLabels[n.status] || escapeHTML(n.status)}</span></td><td><div class="admin-actions"><button type="button" data-edit="${escapeHTML(n.id)}">编辑</button><button type="button" class="danger" data-delete="${escapeHTML(n.id)}">删除</button></div></td></tr>`).join('')}</tbody></table>`;
}

function addChapter(chapter = {}) {
  const block = document.createElement('div');
  block.className = 'chapter-block';
  block.innerHTML = `<label>章节标题<input name="chapter_title" required maxlength="160" value="${escapeHTML(chapter.title || '')}"></label><label>章节正文<textarea name="chapter_content" required maxlength="100000" rows="8">${escapeHTML(chapter.content || '')}</textarea></label><label>章节状态<select name="chapter_status"><option value="draft">草稿</option><option value="pending">待审核</option><option value="published">已发布</option><option value="rejected">已拒绝</option></select></label><button class="remove-chapter secondary-button" type="button">移除此章</button>`;
  block.querySelector('[name="chapter_status"]').value = chapter.status || 'draft';
  block.querySelector('.remove-chapter').addEventListener('click', () => block.remove());
  document.querySelector('#chapter-list').append(block);
}

function resetEditor() {
  const form = document.querySelector('#novel-editor');
  form.reset();
  form.elements.novel_id.value = '';
  document.querySelector('#editor-heading').textContent = '新建作品';
  document.querySelector('#chapter-list').replaceChildren();
  addChapter();
}

async function openEditor(id) {
  const response = await request(`/api/admin/novels/${encodeURIComponent(id)}`);
  if (!response.ok) return alert(`无法读取作品详情（HTTP ${response.status}）`);
  const data = await response.json();
  const form = document.querySelector('#novel-editor');
  const novel = data.novel;
  form.elements.novel_id.value = novel.id;
  for (const key of ['title', 'author', 'category', 'cover', 'status', 'rating', 'description', 'intro']) if (form.elements[key]) form.elements[key].value = novel[key] || '';
  form.elements.tags.value = (novel.tags || []).join(', ');
  document.querySelector('#chapter-list').replaceChildren();
  (data.chapters || []).forEach(addChapter);
  if (!data.chapters?.length) addChapter();
  document.querySelector('#editor-heading').textContent = '编辑作品';
  showView('new');
}

document.querySelector('#admin-books').addEventListener('click', async event => {
  const edit = event.target.closest('[data-edit]');
  const remove = event.target.closest('[data-delete]');
  if (edit) await openEditor(edit.dataset.edit);
  if (remove && confirm('确定删除这部作品及其全部章节吗？此操作无法撤销。')) {
    const response = await request(`/api/admin/novels/${encodeURIComponent(remove.dataset.delete)}`, { method: 'DELETE' });
    if (!response.ok) return alert(`删除失败（HTTP ${response.status}）`);
    await loadBooks();
  }
});

document.querySelector('#add-chapter').addEventListener('click', () => addChapter());
document.querySelector('[data-admin-view="new"]').addEventListener('click', resetEditor);
document.querySelector('#cancel-edit').addEventListener('click', () => { resetEditor(); showView('books'); });
document.querySelector('#novel-editor').addEventListener('submit', async event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const chapters = [...document.querySelectorAll('.chapter-block')].map((block, index) => ({
    title: block.querySelector('[name="chapter_title"]').value,
    content: block.querySelector('[name="chapter_content"]').value,
    status: block.querySelector('[name="chapter_status"]').value,
    order: index + 1
  }));
  const body = {
    title: form.get('title'), author: form.get('author'), category: form.get('category'), cover: form.get('cover'), status: form.get('status'), rating: form.get('rating'),
    tags: String(form.get('tags') || '').split(',').map(tag => tag.trim()).filter(Boolean), description: form.get('description'), intro: form.get('intro'), chapters
  };
  const id = form.get('novel_id');
  const response = await request(id ? `/api/admin/novels/${encodeURIComponent(id)}` : '/api/admin/novels', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) return alert(result.error || `保存失败（HTTP ${response.status}）`);
  resetEditor();
  showView('books');
  await loadBooks();
});

document.querySelector('#admin-refresh').addEventListener('click', loadBooks);
let searchTimer;
document.querySelector('#admin-search').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(loadBooks, 250); });
document.querySelector('#admin-status-filter').addEventListener('change', loadBooks);

async function loadReviews() {
  if (!isAdmin) return;
  const container = document.querySelector('#review-list');
  const [novelsResponse, chaptersResponse] = await Promise.all([request('/api/admin/reviews'), request('/api/admin/moderation')]);
  container.replaceChildren();
  if (novelsResponse.ok) {
    const data = await novelsResponse.json();
    for (const novel of data.novels || []) container.insertAdjacentHTML('beforeend', `<article class="review-card"><div><h3>${escapeHTML(novel.title)}</h3><p>${escapeHTML(novel.author)} · 作品 ${statusLabels[novel.status] || escapeHTML(novel.status)}</p></div><div class="admin-actions"><button type="button" data-novel-review="${escapeHTML(novel.id)}" data-status="published">通过</button><button type="button" class="danger" data-novel-review="${escapeHTML(novel.id)}" data-status="rejected">拒绝</button></div></article>`);
  }
  if (chaptersResponse.ok) {
    const data = await chaptersResponse.json();
    for (const chapter of data.chapters || []) container.insertAdjacentHTML('beforeend', `<article class="review-card"><div><h3>${escapeHTML(chapter.novel_title)} · ${escapeHTML(chapter.title)}</h3><p>第 ${Number(chapter.chapter_order)} 章 · ${statusLabels[chapter.status] || escapeHTML(chapter.status)}</p></div><div class="admin-actions"><button type="button" data-chapter-review="${Number(chapter.id)}" data-status="published">通过</button><button type="button" class="danger" data-chapter-review="${Number(chapter.id)}" data-status="rejected">拒绝</button></div></article>`);
  }
  if (!container.childElementCount) container.innerHTML = '<div class="empty-admin">没有待审核内容</div>';
}

document.querySelector('#review-list').addEventListener('click', async event => {
  const button = event.target.closest('[data-novel-review], [data-chapter-review]');
  if (!button) return;
  const isNovel = button.hasAttribute('data-novel-review');
  const response = await request(isNovel ? '/api/admin/reviews' : '/api/admin/moderation', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(isNovel ? { novel_id: button.dataset.novelReview, status: button.dataset.status } : { chapter_id: Number(button.dataset.chapterReview), status: button.dataset.status })
  });
  if (!response.ok) return alert(`审核操作失败（HTTP ${response.status}）`);
  await Promise.all([loadBooks(), loadReviews()]);
});

verifyAdmin();
