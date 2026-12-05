const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
const categories = ['全部', '都市', '奇幻', '现实', '悬疑'];
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const books = Array.isArray(window.NOVELS) ? window.NOVELS : [];
let toastTimer;
function notify(text) { if (!toast) return; toast.textContent = text; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); }
function shelf() { try { return JSON.parse(localStorage.getItem('paper-shelf') || '[]'); } catch { return []; } }
function card(book, index = 0) {
  return `<article class="book-card" style="--i:${index}"><a class="cover ${escapeHTML(book.cover || 'cover-south')}" href="#/novel/${encodeURIComponent(book.id)}"><span class="cover-kicker">${escapeHTML(book.category || '故事')}</span><span class="cover-title">${escapeHTML(book.title)}</span><span class="cover-author">${escapeHTML(book.author)}</span></a><div class="book-meta"><div><a class="book-title" href="#/novel/${encodeURIComponent(book.id)}">${escapeHTML(book.title)}</a><p>${escapeHTML(book.author)} · ${escapeHTML(book.category)}</p></div><span class="rating">★ ${escapeHTML(book.rating || '9.0')}</span></div></article>`;
}
function render() {
  if (!app) return;
  const route = decodeURIComponent(location.hash.slice(1) || '/');
  let filtered = books;
  let title = '故事书架';
  if (route.startsWith('/category/')) { const category = route.split('/')[2] || '全部'; title = category === '全部' ? '故事书架' : `${escapeHTML(category)}故事`; if (category !== '全部') filtered = books.filter(book => book.category === category); }
  else if (route === '/library') { title = '我的书架'; const saved = shelf(); filtered = books.filter(book => saved.includes(book.id)); }
  else if (route.startsWith('/search')) { const q = new URLSearchParams(route.split('?')[1] || '').get('q') || ''; title = '找一个故事'; filtered = books.filter(book => `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(q.toLowerCase())); }
  if (route.startsWith('/novel/')) {
    const book = books.find(item => item.id === route.split('/')[2]);
    app.innerHTML = book ? `<section class="detail-page"><a class="back-link" href="#/">← 返回发现</a><div class="detail-layout"><div class="cover detail-cover ${escapeHTML(book.cover || 'cover-south')}"><span class="cover-title">${escapeHTML(book.title)}</span></div><div class="detail-copy"><span class="eyebrow">${escapeHTML(book.category)}</span><h1>${escapeHTML(book.title)}</h1><p>${escapeHTML(book.author)}</p><p>${escapeHTML(book.description || '')}</p><a class="primary-button" href="#/read/${encodeURIComponent(book.id)}/0">开始阅读 →</a></div></div></section>` : '<section class="empty-state"><h1>暂未找到这本书</h1></section>';
    return;
  }
  const home = route === '/' || !route.startsWith('/category/') && route !== '/library' && !route.startsWith('/search');
  app.innerHTML = home ? `<section class="hero"><div class="hero-copy"><span class="eyebrow">给日常一点想象</span><h1>把时间，交给<br><em>好故事。</em></h1><p>在纸间，遇见让你停下脚步的故事。</p><a class="primary-button" href="#/category/全部">发现故事 <span>→</span></a></div><div class="hero-art"><div class="sun-disc"></div><div class="featured-book">${books[0] ? card(books[0]) : ''}</div></div></section><section class="section-block"><div class="section-heading"><h2>为你挑选的故事</h2><a class="text-link" href="#/category/全部">查看全部 →</a></div><div class="book-grid">${books.map(card).join('')}</div></section>` : `<section class="listing-page"><div class="page-heading"><span class="eyebrow">THE COLLECTION</span><h1>${title}</h1></div>${route.startsWith('/search') ? '<form id="search-form" class="search-form"><input name="q" type="search" placeholder="搜索书名、作者或分类"><button class="secondary-button">搜索</button></form>' : ''}<div class="book-grid">${filtered.map(card).join('') || '<p class="empty-state">这里还没有作品。</p>'}</div></section>`;
}
async function loadUser() {
  const target = document.querySelector('#auth-area');
  if (!target) return;
  try {
    const response = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    const data = response.ok ? await response.json() : {};
    if (!data.user) return;
    target.innerHTML = `<div class="user-menu"><img src="${escapeHTML(data.user.avatar_url)}" alt=""><span>${escapeHTML(data.user.name || data.user.login)}</span><button id="logout-button" type="button" title="退出登录">↗</button></div>`;
    document.querySelector('#logout-button').addEventListener('click', async () => { await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }); location.reload(); });
  } catch { /* Leave the visible login link in place. */ }
}
document.addEventListener('click', event => {
  const save = event.target.closest('[data-save]');
  if (save) { const list = shelf(); const id = save.dataset.save; localStorage.setItem('paper-shelf', JSON.stringify(list.includes(id) ? list.filter(item => item !== id) : [...list, id])); notify('书架已更新'); }
});
document.addEventListener('submit', event => { if (event.target.id !== 'search-form') return; event.preventDefault(); location.hash = `/search?q=${encodeURIComponent(new FormData(event.target).get('q') || '')}`; });
document.querySelector('#search-toggle')?.addEventListener('click', () => { location.hash = '/search'; });
document.querySelector('#mobile-menu')?.addEventListener('click', () => document.querySelector('.main-nav')?.classList.toggle('open'));
window.addEventListener('hashchange', render);
render();
loadUser();
const params = new URLSearchParams(location.search);
if (params.get('login') === 'success') { notify('GitHub 登录成功！'); history.replaceState(null, '', location.pathname + location.hash); }
if (params.has('login') && params.get('login') !== 'success') { notify('登录未完成，请重试。'); history.replaceState(null, '', location.pathname + location.hash); }
