const message = document.querySelector('#login-message');
const params = new URLSearchParams(location.search);
if (params.has('login')) {
  const reason = params.get('login');
  message.textContent = reason === 'cancelled' ? '你取消了 GitHub 授权，可以重新选择登录入口。' : '登录没有完成，请重试。';
  history.replaceState(null, '', location.pathname + location.hash);
}
if (location.hash === '#admin') document.querySelector('#admin-login').scrollIntoView({ behavior: 'smooth', block: 'center' });
