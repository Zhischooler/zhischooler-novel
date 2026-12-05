const loginSection = document.querySelector('#admin-login');
const dashboard = document.querySelector('#admin-dashboard');
const account = document.querySelector('#admin-account');
const toast = document.querySelector('#admin-toast');
let isAdmin = false;
let toastTimer;
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
function notify(text) { toast.textContent = text; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); }
async function request(url, options = {}) { return fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options }); }

async function verifyAdminAccess() {
  const params = new URLSearchParams(location.search);
  const justAuthenticated = params.get('admin_login') === 'success';
  history.replaceState(null, '', location.pathname + location.hash);
  if (!justAuthenticated) {
    loginSection.hidden = false;
    dashboard.hidden = true;
    document.querySelector('#admin-login-message').textContent = '每次进入后台都需要重新通过 GitHub 授权。';
    return false;
  }
  const response = await request('/api/me', { headers: { Accept: 'application/json' } });
  const data = response.ok ? await response.json() : {};
  if (!data.user || !data.isAdmin) {
    loginSection.hidden = false;
    dashboard.hidden = true;
    document.querySelector('#admin-login-message').textContent = data.user ? '当前 GitHub 账号没有管理员权限，请切换到已授权账号。' : 'GitHub 登录未完成，请重新登录。';
    return false;
  }
  isAdmin = true;
  loginSection.hidden = true;
  dashboard.hidden = false;
  account.innerHTML = `<img src="${escapeHTML(data.user.avatar_url)}" alt=""><span>${escapeHTML(data.user.name || data.user.login)}</span><button id="admin-logout" type="button">退出</button>`;
  document.querySelector('#admin-logout').addEventListener('click', async () => { await request('/api/logout', { method: 'POST' }); location.replace('/admin.html'); });
  await Promise.all([loadBooks(), loadReviews()]);
  return true;
}
function showView(name) {
  document.querySelectorAll('.admin-view').forEach(view => { view.hidden = true; });
  document.querySelectorAll('.admin-nav').forEach(nav => nav.classList.toggle('active', nav.dataset.adminView === name));
  document.querySelector(`#admin-view-${name}`).hidden = false;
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
  if (!response.ok) return notify('无法读取作品列表');
  const data = await response.json();
  const container = document.querySelector('#admin-books');
  if (!data.novels?.length) { container.innerHTML = '<div class="empty-admin">暂无作品</div>'; return; }
  container.innerHTML = `<table class="admin-table"><thead><tr><th>书名</th><th>作者</th><th>分类</th><th>章节</th><th>状态</th><th>操作</th></tr></thead><tbody>${data.novels.map(n => `<tr><td>${escapeHTML(n.title)}</td><td>${escapeHTML(n.author)}</td><td>${escapeHTML(n.category)}</td><td>${Number(n.chapter_count || 0)}</td><td><span class="status-badge status-${escapeHTML(n.status)}">${escapeHTML(n.status)}</span></td><td><div class="admin-actions"><button data-edit="${escapeHTML(n.id)}" type="button">编辑</button><button data-delete="${escapeHTML(n.id)}" class="danger" type="button">删除</button></div></td></tr>`).join('')}</tbody></table>`;
}
function debounce(fn, ms) { let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); }; }
document.querySelector('#admin-refresh').addEventListener('click', loadBooks);
document.querySelector('#admin-search').addEventListener('input', debounce(loadBooks, 250));
document.querySelector('#admin-status-filter').addEventListener('change', loadBooks);
document.querySelector('#admin-books').addEventListener('click', async event => {
  const edit = event.target.closest('[data-edit]'); const remove = event.target.closest('[data-delete]');
  if (edit) await openEditor(edit.dataset.edit);
  if (remove && confirm('确定删除这部作品及其全部章节吗？')) {
    const response = await request(`/api/admin/novels/${encodeURIComponent(remove.dataset.delete)}`, { method: 'DELETE' });
    if (!response.ok) return notify('删除失败');
    notify('作品已删除'); await loadBooks();
  }
});
function addChapter(chapter = {}) {
  const block = document.createElement('div'); block.className = 'chapter-block';
  block.innerHTML = `<label>章节标题<input name="chapter_title" required maxlength="160" value="${escapeHTML(chapter.title || '')}"></label><label>章节正文<textarea name="chapter_content" required maxlength="100000">${escapeHTML(chapter.content || '')}</textarea></label><label>章节状态<select name="chapter_status"><option value="draft">草稿</option><option value="pending">待审核</option><option value="published">已发布</option><option value="rejected">已拒绝</option></select></label><button type="button" class="secondary-button remove-chapter">删除章节</button>`;
  block.querySelector('[name="chapter_status"]').value = chapter.status || 'draft';
  block.querySelector('.remove-chapter').addEventListener('click', () => block.remove());
  document.querySelector('#chapter-list').append(block);
}
document.querySelector('#add-chapter').addEventListener('click', () => addChapter());
function resetEditor() {
  document.querySelector('#novel-editor').reset(); document.querySelector('[name="novel_id"]').value = '';
  document.querySelector('#editor-heading').textContent = '新建作品'; document.querySelector('#chapter-list').innerHTML = ''; addChapter();
}
async function openEditor(id) {
  const response = await request(`/api/admin/novels/${encodeURIComponent(id)}`);
  if (!response.ok) return notify('无法读取作品详情');
  const data = await response.json(); const form = document.querySelector('#novel-editor');
  form.elements.novel_id.value = data.novel.id; form.elements.title.value = data.novel.title || ''; form.elements.author.value = data.novel.author || '';
  form.elements.category.value = data.novel.category || ''; form.elements.cover.value = data.novel.cover || 'cover-south'; form.elements.status.value = data.novel.status || 'draft';
  form.elements.rating.value = data.novel.rating || '9.0'; form.elements.tags.value = (data.novel.tags || []).join(', '); form.elements.description.value = data.novel.description || ''; form.elements.intro.value = data.novel.intro || '';
  document.querySelector('#chapter-list').innerHTML = ''; (data.chapters || []).forEach(addChapter); if (!data.chapters?.length) addChapter();
  document.querySelector('#editor-heading').textContent = '编辑作品'; showView('new');
}
document.querySelector('[data-admin-view="new"]').addEventListener('click', resetEditor);
document.querySelector('#cancel-edit').addEventListener('click', () => { resetEditor(); showView('books'); });
document.querySelector('#novel-editor').addEventListener('submit', async event => {
  event.preventDefault(); const form = new FormData(event.currentTarget);
  const chapters = [...document.querySelectorAll('.chapter-block')].map((block, index) => ({ title: block.querySelector('[name="chapter_title"]').value, content: block.querySelector('[name="chapter_content"]').value, status: block.querySelector('[name="chapter_status"]').value, order: index + 1 }));
  const body = { title: form.get('title'), author: form.get('author'), category: form.get('category'), cover: form.get('cover'), status: form.get('status'), rating: form.get('rating'), tags: String(form.get('tags') || '').split(/[,，]/).map(s => s.trim()).filter(Boolean), description: form.get('description'), intro: form.get('intro'), chapters };
  const id = form.get('novel_id'); const response = await request(id ? `/api/admin/novels/${encodeURIComponent(id)}` : '/api/admin/novels', { method: id ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const result = await response.json().catch(() => ({})); if (!response.ok) return notify(result.error || '保存失败');
  notify('作品已保存'); resetEditor(); showView('books'); await loadBooks();
});
async function loadReviews() {
  if (!isAdmin) return;
  const [novels, chapters] = await Promise.all([request('/api/admin/reviews'), request('/api/admin/moderation')]);
  const container = document.querySelector('#review-list'); container.innerHTML = '';
  if (novels.ok) { const data = await novels.json(); for (const n of data.novels || []) container.insertAdjacentHTML('beforeend', `<div class="review-card"><div><h3>${escapeHTML(n.title)}</h3><p>${escapeHTML(n.author)} · 作品待审核</p></div><div class="admin-actions"><button data-novel-review="${escapeHTML(n.id)}" data-status="published">发布</button><button data-novel-review="${escapeHTML(n.id)}" data-status="rejected">拒绝</button></div></div>`); }
  if (chapters.ok) { const data = await chapters.json(); for (const c of data.chapters || []) container.insertAdjacentHTML('beforeend', `<div class="review-card"><div><h3>${escapeHTML(c.novel_title)} · ${escapeHTML(c.title)}</h3><p>第 ${Number(c.chapter_order)} 章 · 章节待审核</p></div><div class="admin-actions"><button data-chapter-review="${Number(c.id)}" data-status="published">发布</button><button data-chapter-review="${Number(c.id)}" data-status="rejected">拒绝</button></div></div>`); }
  if (!container.innerHTML) container.innerHTML = '<div class="empty-admin">没有待审核内容</div>';
}
document.querySelector('#review-list').addEventListener('click', async event => {
  const n = event.target.closest('[data-novel-review]'); const c = event.target.closest('[data-chapter-review]'); let response;
  if (n) response = await request('/api/admin/reviews', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ novel_id: n.dataset.novelReview, status: n.dataset.status }) });
  if (c) response = await request('/api/admin/moderation', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chapter_id: Number(c.dataset.chapterReview), status: c.dataset.status }) });
  if (response?.ok) { notify('审核状态已更新'); await loadBooks(); await loadReviews(); } else if (response) notify('审核失败');
});
verifyAdminAccess();
resetEditor();
