const loginMessage = document.querySelector('#login-message');
const search = new URLSearchParams(location.search);
if (search.has('login')) {
  const reason = search.get('login');
  if (loginMessage) loginMessage.textContent = reason === 'cancelled' ? '已取消 GitHub 授权。你可以重新选择账号登录。' : '登录没有完成，请重试。';
  history.replaceState(null, '', location.pathname + location.hash);
}

// Supplying a GitHub login name lets GitHub start authorization for a different account.
for (const form of document.querySelectorAll('[data-github-login-form]')) {
  const input = form.querySelector('input[name="github_login"]');
  const link = form.querySelector('a[data-oauth-link]');
  form.addEventListener('submit', event => {
    event.preventDefault();
    const target = new URL(link.href, location.origin);
    const login = input.value.trim().replace(/^@/, '');
    if (login) target.searchParams.set('github_login', login);
    else target.searchParams.delete('github_login');
    location.assign(target.toString());
  });
}
if (location.hash === '#admin') document.querySelector('#admin-login')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
