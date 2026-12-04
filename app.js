const app = document.querySelector('#app');
const toast = document.querySelector('#toast');
let currentUser = null;
let toastTimer;
const categories = ['全部', '都市', '奇幻', '现实', '悬疑'];
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const getBook = id => window.NOVELS.find(book => book.id === id);
const getShelf = () => { try { return JSON.parse(localStorage.getItem('paper-shelf') || '[]'); } catch { return []; } };
const isSaved = id => getShelf().includes(id);
function notify(message) { toast.textContent = message; toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2600); }
function bookCard(book, index = 0) {
  return `<article class="book-card" style="--i:${index}"><a class="cover ${book.cover}" href="#/novel/${encodeURIComponent(book.id)}" aria-label="阅读《${escapeHTML(book.title)}》"><span class="cover-kicker">${escapeHTML(book.category)} · 小说</span><span class="cover-title">${escapeHTML(book.title)}</span><span class="cover-author">${escapeHTML(book.author)}</span><span class="cover-ornament" aria-hidden="true">✳</span></a><div class="book-meta"><div><a class="book-title" href="#/novel/${encodeURIComponent(book.id)}">${escapeHTML(book.title)}</a><p>${escapeHTML(book.author)} <span class="dot">·</span> ${escapeHTML(book.category)}</p></div><span class="rating">★ ${escapeHTML(book.rating)}</span></div></article>`;
}
function homePage() {
  const featured = getBook('wind-at-south');
  return `<section class="hero"><div class="hero-copy"><span class="eyebrow"><i></i> 给日常一点想象</span><h1>把时间，交给<br><em>好故事。</em></h1><p>在纸间，遇见让你停留的故事。<br>一页一页，读回自己的节奏。</p><a class="primary-button" href="#/category/全部">开始探索 <span>→</span></a><div class="hero-footnote"><span class="avatar-stack"><i>知</i><i>书</i><i>阅</i></span><span>和 <b>2,400+</b> 位读者一起</span></div></div><div class="hero-art"><div class="sun-disc"></div><div class="hero-leaf leaf-one"></div><div class="hero-leaf leaf-two"></div><div class="floating-note">故事，让心有处可去 <span>✦</span></div><div class="featured-book"><a class="cover cover-south" href="#/novel/${featured.id}"><span class="cover-kicker">编辑推荐 · 都市</span><span class="cover-title">${featured.title}</span><span class="cover-author">${featured.author}</span><span class="cover-ornament">✳</span></a><div class="featured-caption"><span>本周编辑推荐</span><b>01 / 04</b></div></div></div><div class="hero-index">01 <span>/</span> 04</div></section><section class="section-block"><div class="section-heading"><div><span class="eyebrow">CURATED FOR YOU</span><h2>为你挑选的故事</h2></div><a class="text-link" href="#/category/全部">查看全部 <span>→</span></a></div><div class="book-grid">${window.NOVELS.map(bookCard).join('')}</div></section><section class="quote-band"><span class="quote-mark">“</span><p>读书是一座随身携带的避难所。</p><span class="quote-credit">— 毛姆</span></section><section class="section-block category-section"><div class="section-heading"><div><span class="eyebrow">FIND YOUR NEXT READ</span><h2>今天想读什么？</h2></div></div><div class="category-chips">${categories.slice(1).map(c => `<a href="#/category/${encodeURIComponent(c)}"><span>${categoryIcon(c)}</span>${c}<b>↗</b></a>`).join('')}</div></section>`;
}
function categoryIcon(category) { return ({都市:'⌂',奇幻:'✦',现实:'◌',悬疑:'☾'})[category] || '✧'; }
function categoryPage(category) {
  const selected = categories.includes(category) ? category : '全部';
  const books = window.NOVELS.filter(book => selected === '全部' || book.category === selected);
  return `<section class="listing-page"><div class="page-heading"><span class="eyebrow">THE COLLECTION</span><h1>${selected === '全部' ? '故事书架' : `${selected}故事`}</h1><p>挑一本喜欢的，开启一段新的旅程。</p></div><div class="filter-row">${categories.map(c => `<a class="filter-chip ${selected === c ? 'active' : ''}" href="#/category/${encodeURIComponent(c)}">${c}</a>`).join('')}<span class="result-count">${books.length} 部作品</span></div><div class="book-grid">${books.map(bookCard).join('')}</div></section>`;
}
function novelPage(id) {
  const book = getBook(id); if (!book) return notFound();
  return `<section class="detail-page"><a class="back-link" href="#/">← 返回发现</a><div class="detail-layout"><div class="detail-cover-wrap"><div class="cover detail-cover ${book.cover}"><span class="cover-kicker">${escapeHTML(book.category)} · 小说</span><span class="cover-title">${escapeHTML(book.title)}</span><span class="cover-author">${escapeHTML(book.author)}</span><span class="cover-ornament">✳</span></div><div class="cover-shadow"></div></div><div class="detail-copy"><span class="eyebrow">${escapeHTML(book.category)} · ${escapeHTML(book.status)}</span><h1>${escapeHTML(book.title)}</h1><p class="detail-author">作者 <b>${escapeHTML(book.author)}</b></p><div class="detail-stats"><span><b>★ ${escapeHTML(book.rating)}</b> 读者评分</span><span><b>${book.chapters}</b> 章节</span><span><b>${escapeHTML(book.updated)}</b></span></div><p class="detail-description">${escapeHTML(book.description)}</p><p class="detail-intro">“${escapeHTML(book.intro)}”</p><div class="detail-tags">${book.tags.map(tag => `<span># ${escapeHTML(tag)}</span>`).join('')}</div><div class="detail-actions"><a class="primary-button" href="#/read/${encodeURIComponent(book.id)}/0">开始阅读 <span>→</span></a><button class="secondary-button" data-save="${escapeHTML(book.id)}">${isSaved(book.id) ? '✓ 已加入书架' : '+ 加入书架'}</button></div><div class="chapter-list"><div class="chapter-list-heading"><h2>目录</h2><span>${book.chapters} 章 · ${escapeHTML(book.status)}</span></div>${book.chaptersText.map((chapter, i) => `<a href="#/read/${encodeURIComponent(book.id)}/${i}"><span>${escapeHTML(chapter[0])}</span><span>›</span></a>`).join('')}</div></div></div></section>`;
}
function readerPage(id, index) {
  const book = getBook(id); if (!book) return notFound();
  const chapterIndex = Math.max(0, Math.min(Number(index) || 0, book.chaptersText.length - 1));
  const chapter = book.chaptersText[chapterIndex];
  const paragraphs = chapter[1].split('\n\n').map(p => `<p>${escapeHTML(p)}</p>`).join('');
  return `<section class="reader-page"><div class="reader-top"><a href="#/novel/${encodeURIComponent(id)}">← ${escapeHTML(book.title)}</a><button class="reader-save" data-save="${escapeHTML(id)}">${isSaved(id) ? '✓ 已收藏' : '＋ 收藏'}</button></div><article class="reader-content"><div class="reader-eyebrow">${escapeHTML(book.title)} <span>·</span> 第 ${chapterIndex + 1} 章</div><h1>${escapeHTML(chapter[0])}</h1><div class="reader-byline">${escapeHTML(book.author)} <i></i> ${escapeHTML(book.category)}</div><div class="reader-prose">${paragraphs}</div><div class="reader-end"><span>— 本章完 —</span></div><div class="reader-pagination">${chapterIndex > 0 ? `<a href="#/read/${encodeURIComponent(id)}/${chapterIndex - 1}">← 上一章</a>` : '<span></span>'}${chapterIndex < book.chaptersText.length - 1 ? `<a class="next-chapter" href="#/read/${encodeURIComponent(id)}/${chapterIndex + 1}">下一章 →</a>` : `<a class="next-chapter" href="#/novel/${encodeURIComponent(id)}">返回作品 →</a>`}</div></article></section>`;
}
function libraryPage() {
  const books = window.NOVELS.filter(book => isSaved(book.id));
  return `<section class="listing-page library-page"><div class="page-heading"><span class="eyebrow">YOUR LITTLE LIBRARY</span><h1>我的书架</h1><p>喜欢的故事，都收在这里。</p></div>${books.length ? `<div class="book-grid">${books.map(bookCard).join('')}</div>` : `<div class="empty-state"><span>✳</span><h2>书架还空着</h2><p>遇到喜欢的故事，点一下“加入书架”就能收藏。</p><a class="primary-button" href="#/category/全部">去发现故事 <span>→</span></a></div>`}</section>`;
}
function searchPage(query = '') {
  const q = query.trim().toLowerCase();
  const books = window.NOVELS.filter(book => !q || `${book.title} ${book.author} ${book.category} ${book.tags.join(' ')}`.toLowerCase().includes(q));
  return `<section class="listing-page search-page"><div class="page-heading"><span class="eyebrow">A STORY IS WAITING</span><h1>找一个故事</h1></div><form class="search-form" id="search-form"><span>⌕</span><input name="q" type="search" value="${escapeHTML(query)}" placeholder="书名、作者或类型…" aria-label="搜索小说"><button type="submit">搜索</button></form><p class="search-result-label">${q ? `“${escapeHTML(query)}” 的搜索结果 · ${books.length} 部作品` : '所有故事'}</p><div class="book-grid">${books.length ? books.map(bookCard).join('') : '<div class="empty-state"><span>⌕</span><h2>没有找到匹配的故事</h2><p>试试其他书名或分类吧。</p></div>'}</div></section>`;
}
function notFound() { return `<section class="empty-state not-found"><span>✧</span><h1>这一页暂时还没有故事</h1><a class="primary-button" href="#/">回到首页 <span>→</span></a></section>`; }
function render() {
  const raw = decodeURIComponent(location.hash.slice(1) || '/');
  let page;
  if (raw.startsWith('/novel/')) page = novelPage(raw.split('/')[2]);
  else if (raw.startsWith('/read/')) { const [, , id, index] = raw.split('/'); page = readerPage(id, index); }
  else if (raw.startsWith('/category/')) page = categoryPage(raw.split('/')[2] || '全部');
  else if (raw === '/library') page = libraryPage();
  else if (raw.startsWith('/search')) page = searchPage(new URLSearchParams(raw.split('?')[1] || '').get('q') || '');
  else page = homePage();
  app.innerHTML = page;
  document.querySelectorAll('.main-nav a').forEach(link => link.classList.toggle('active', raw === '/' ? link.dataset.nav === 'home' : raw.startsWith('/category') ? link.dataset.nav === 'categories' : raw === '/library' ? link.dataset.nav === 'library' : false));
  document.title = raw.startsWith('/novel/') ? `${getBook(raw.split('/')[2])?.title || '作品'} · 纸间` : raw.startsWith('/read/') ? '正在阅读 · 纸间' : '纸间 · 把时间交给好故事';
}
async function loadUser() {
  try { const response = await fetch('/api/me', { headers: { Accept: 'application/json' } }); if (!response.ok) return; const data = await response.json(); currentUser = data.user; }
  catch { return; }
  if (!currentUser) return;
  const name = escapeHTML(currentUser.name || currentUser.login);
  document.querySelector('#auth-area').innerHTML = `<div class="user-menu"><img src="${escapeHTML(currentUser.avatar_url)}" alt=""><span>${name}</span><button id="logout-button" title="退出登录" aria-label="退出登录">↗</button></div>`;
  document.querySelector('#logout-button').addEventListener('click', async () => { await fetch('/api/logout', { method: 'POST' }); location.reload(); });
}
document.addEventListener('click', event => {
  const saveButton = event.target.closest('[data-save]');
  if (saveButton) {
    const id = saveButton.dataset.save; const shelf = getShelf();
    const next = shelf.includes(id) ? shelf.filter(item => item !== id) : [...shelf, id];
    localStorage.setItem('paper-shelf', JSON.stringify(next)); notify(next.includes(id) ? '已加入你的书架' : '已从书架移除'); render();
  }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'search-form') return;
  event.preventDefault(); const query = new FormData(event.target).get('q') || '';
  location.hash = `/search?q=${encodeURIComponent(query)}`;
});
document.querySelector('#search-toggle').addEventListener('click', () => { location.hash = '/search'; setTimeout(() => document.querySelector('input[name="q"]')?.focus(), 0); });
document.querySelector('#mobile-menu').addEventListener('click', () => document.querySelector('.main-nav').classList.toggle('open'));
document.querySelector('.main-nav').addEventListener('click', event => { if (event.target.closest('a')) document.querySelector('.main-nav').classList.remove('open'); });
window.addEventListener('hashchange', render);
render();
loadUser();
const params = new URLSearchParams(location.search);
if (params.get('login') === 'success') { notify('GitHub 登录成功，欢迎来到纸间！'); history.replaceState(null, '', location.pathname + location.hash); }
if (params.has('login') && params.get('login') !== 'success') { notify('登录未完成，请稍后重试。'); history.replaceState(null, '', location.pathname + location.hash); }
