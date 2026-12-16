param(
  [string]$Firefox = 'C:\Program Files\Mozilla Firefox\firefox.exe'
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Firefox -PathType Leaf)) {
  throw "Firefox not found: $Firefox. Pass -Firefox with the executable path."
}

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = $listener.LocalEndpoint.Port
$listener.Stop()
$profile = Join-Path ([System.IO.Path]::GetTempPath()) ("mypet-regression-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $profile | Out-Null
$preferences = "user_pref(`"marionette.port`", $port);`nuser_pref(`"browser.shell.checkDefaultBrowser`", false);`n"
[System.IO.File]::WriteAllText((Join-Path $profile 'user.js'), $preferences)

$launcher = $null
$client = $null
$browserId = $null
try {
  $launcher = Start-Process -FilePath $Firefox -ArgumentList @('--headless', '--no-remote', '--marionette', '--profile', ('"' + $profile + '"')) -PassThru
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 500
    try { $client = [System.Net.Sockets.TcpClient]::new('127.0.0.1', $port); break } catch {}
  }
  if (-not $client) { throw 'Firefox Marionette did not start.' }
  $stream = $client.GetStream()
  $stream.ReadTimeout = 30000
  function Read-Frame {
    $prefix = ''
    while (($byte = $stream.ReadByte()) -ne 58) {
      if ($byte -lt 0) { throw 'Firefox connection closed.' }
      $prefix += [char]$byte
    }
    $bytes = [byte[]]::new([int]$prefix)
    $offset = 0
    while ($offset -lt $bytes.Length) {
      $read = $stream.Read($bytes, $offset, $bytes.Length - $offset)
      if ($read -le 0) { throw 'Firefox connection closed.' }
      $offset += $read
    }
    [Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json
  }
  $script:commandId = 0
  function Send-Command($name, $parameters) {
    $script:commandId++
    $json = ConvertTo-Json -InputObject @(0, $script:commandId, $name, $parameters) -Depth 20 -Compress
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)
    $header = [Text.Encoding]::ASCII.GetBytes("$($bytes.Length):")
    $stream.Write($header, 0, $header.Length)
    $stream.Write($bytes, 0, $bytes.Length)
    $response = Read-Frame
    if ($response[2]) { throw ($response[2] | ConvertTo-Json -Depth 8 -Compress) }
    return $response[3]
  }
  function Open-Page($path, $query = '') {
    $uri = ([uri](Join-Path $root $path)).AbsoluteUri + $query
    $null = Send-Command 'WebDriver:Navigate' @{ url = $uri }
  }
  function Test-Page($name, $script) {
    $result = (Send-Command 'WebDriver:ExecuteScript' @{ script = $script; args = @() }).value
    if ($result -ne $true) { throw "FAIL: $name ($($result | ConvertTo-Json -Depth 8 -Compress))" }
    Write-Output "PASS: $name"
  }

  $null = Read-Frame
  $session = Send-Command 'WebDriver:NewSession' @{ capabilities = @{ alwaysMatch = @{} } }
  $browserId = $session.capabilities.'moz:processID'

  Open-Page 'index.html'
  Test-Page 'Homepage: restored hero and newest four articles' @'
const cards = [...document.querySelectorAll('#post-list article')];
return !!document.querySelector('#hero') && !document.querySelector('#home-personal')
  && document.querySelector('.header-link--account').getAttribute('href') === 'login.html'
  && cards.map(c => new URL(c.querySelector('.link-strong').href).searchParams.get('id')).join(',')
    === 'vaccin-nhac-lich,huuan-luyen-thu-cung,meo-uong-nuoc,chai-long';
'@
  $homeTag = (Send-Command 'WebDriver:ExecuteScript' @{ script = "return document.querySelector('#post-list .post-tag').href;"; args = @() }).value
  $null = Send-Command 'WebDriver:Navigate' @{ url = $homeTag }
  Test-Page 'Homepage: article tag opens filtered knowledge list' @'
const tag = new URLSearchParams(location.search).get('tags');
return !!tag && !!document.querySelector(`[data-remove-selected-tag="${CSS.escape(tag)}"]`)
  && document.querySelectorAll('#knowledge-grid article').length > 0;
'@

  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: initial list and newest-first sort' @'
const ids = [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
return ids.length === 19 && ids.slice(0, 4).join(',') === 'vaccin-nhac-lich,huuan-luyen-thu-cung,meo-uong-nuoc,chai-long';
'@
  Test-Page 'Knowledge: empty results preserve search width' @'
const input = document.querySelector('#knowledge-search-input');
const browser = document.querySelector('.knowledge-browser');
const before = [input.getBoundingClientRect().width, browser.getBoundingClientRect().width];
input.value = 'no-matching-article-123';
input.dispatchEvent(new Event('input', { bubbles: true }));
const after = [input.getBoundingClientRect().width, browser.getBoundingClientRect().width];
const empty = !!document.querySelector('.knowledge-empty');
document.querySelector('#knowledge-grid [data-clear-all]').click();
return empty && before.every((width, i) => Math.abs(width - after[i]) < 1)
  && Math.abs(after[1] - Math.min(innerWidth, 1120)) < 1;
'@
  Test-Page 'Knowledge: words and exact phrase' @'
const input = document.querySelector('#knowledge-search-input');
input.value = 'mèo uống nước';
input.dispatchEvent(new Event('input', { bubbles: true }));
const ordinary = [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
document.querySelector('#knowledge-exact').click();
return ordinary.includes('meo-uong-nuoc') && !document.querySelectorAll('#knowledge-grid article').length
  && document.querySelector('.knowledge-empty').textContent.includes('khớp chính xác')
  && new URLSearchParams(location.search).get('exact') === '1';
'@
  Test-Page 'Knowledge: clear filters restores all results' @'
document.querySelector('#knowledge-grid [data-clear-all]').click();
return document.querySelectorAll('#knowledge-grid article').length === 19 && !location.search;
'@
  Test-Page 'Knowledge: flat tag picker, search and close' @'
const toggle = document.querySelector('#knowledge-tag-toggle');
const picker = document.querySelector('#knowledge-tag-picker');
toggle.click();
const rect = picker.getBoundingClientRect();
const fitsViewport = rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth;
const tags = [...picker.querySelectorAll('#knowledge-chips [data-tag]')].map(b => b.dataset.tag);
const flat = tags.length > 0 && !picker.querySelector('#knowledge-chips h3, #knowledge-chips section');
const buttons = [...picker.querySelectorAll('#knowledge-chips [data-tag]')];
const labelsOnly = buttons.every(b => b.textContent.trim() === b.dataset.tag);
const compact = innerWidth <= 760 || (buttons[0].getBoundingClientRect().height <= 36
  && buttons[0].getBoundingClientRect().width < picker.getBoundingClientRect().width / 2
  && picker.querySelector('#knowledge-tag-search').getBoundingClientRect().height <= 40);
const search = document.querySelector('#knowledge-tag-search');
search.value = 'suc khoe'; search.dispatchEvent(new Event('input', { bubbles: true }));
const matching = [...picker.querySelectorAll('[data-tag]')].map(b => b.dataset.tag);
search.value = 'khong co tag'; search.dispatchEvent(new Event('input', { bubbles: true }));
const empty = !document.querySelector('#knowledge-tag-empty').hidden;
search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true }));
picker.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
return flat && labelsOnly && compact && fitsViewport && matching.join(',') === 'Sức khỏe' && empty && !picker.open
  && toggle.getAttribute('aria-expanded') === 'false' && document.activeElement === toggle;
'@
  Test-Page 'Knowledge: upward picker remains visible over sticky header' @'
const toggle = document.querySelector('#knowledge-tag-toggle');
const picker = document.querySelector('#knowledge-tag-picker');
const spacer = document.createElement('div');
spacer.style.height = '800px';
document.querySelector('.knowledge-browser').before(spacer);
window.scrollTo(0, window.scrollY + toggle.getBoundingClientRect().top - innerHeight * 0.67);
toggle.click();
const pickerRect = picker.getBoundingClientRect();
const headerBottom = document.querySelector('#site-header').getBoundingClientRect().bottom;
const search = document.querySelector('#knowledge-tag-search');
const searchRect = search.getBoundingClientRect();
const visible = picker.classList.contains('is-above') && pickerRect.top < headerBottom
  && pickerRect.top >= 0 && pickerRect.bottom <= innerHeight
  && document.elementFromPoint(searchRect.left + searchRect.width / 2, searchRect.top + searchRect.height / 2) === search;
toggle.click();
spacer.remove();
window.scrollTo(0, 0);
return visible;
'@
  Test-Page 'Knowledge: tags OR, AND, URL and removing one tag' @'
document.querySelector('#knowledge-tag-toggle').click();
const pick = tag => [...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === tag).click();
pick('Mèo'); pick('Dinh dưỡng');
const ids = () => [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
const or = ids();
const mode = document.querySelector('#knowledge-tag-mode');
mode.value = 'AND'; mode.dispatchEvent(new Event('change', { bubbles: true }));
const and = ids();
const params = new URLSearchParams(location.search);
const encoded = params.get('tagMode') === 'AND' && params.get('tags') === 'Mèo,Dinh dưỡng';
const singleChipPerTag = document.querySelectorAll('[data-remove-selected-tag]').length === 2;
const count = document.querySelector('#knowledge-picker-count').textContent === '2 tag đã chọn';
document.querySelector('[data-remove-selected-tag="Mèo"]').click();
return or.includes('cho-con-moi') && or.includes('ve-sinh-rang-meo')
  && and.includes('meo-uong-nuoc') && and.includes('can-nang-meo')
  && !and.includes('cho-con-moi') && !and.includes('ve-sinh-rang-meo')
  && encoded && singleChipPerTag && count && new URLSearchParams(location.search).get('tags') === 'Dinh dưỡng';
'@
  $null = Send-Command 'WebDriver:Back' @{}
  Test-Page 'Knowledge: browser back restores filters' @'
const params = new URLSearchParams(location.search);
return params.get('tagMode') === 'AND' && params.get('tags') === 'Mèo,Dinh dưỡng'
  && document.querySelectorAll('[data-remove-selected-tag]').length === 2;
'@
  Open-Page 'knowledge.html' ('?q=' + [uri]::EscapeDataString('hạt hướng dương'))
  Test-Page 'Knowledge: title-only scope excludes content matches' @'
const ids = () => [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
const all = ids();
const scope = document.querySelector('#knowledge-scope');
scope.value = 'title'; scope.dispatchEvent(new Event('change', { bubbles: true }));
return all.includes('hamster-an-gi') && ids().length === 0
  && new URLSearchParams(location.search).get('scope') === 'title';
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: author filter' @'
const author = document.querySelector('#knowledge-author');
author.value = 'Trần Thị Bình'; author.dispatchEvent(new Event('change', { bubbles: true }));
const ids = [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
return ids.includes('vaccin-nhac-lich') && !ids.includes('meo-uong-nuoc')
  && new URLSearchParams(location.search).get('author') === 'Trần Thị Bình';
'@
  Open-Page 'knowledge.html' '?q=PetID&sort=relevance'
  Test-Page 'Knowledge: relevance prioritizes title matches' @'
const ids = [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
return ids.indexOf('petid-la-gi') >= 0 && ids.indexOf('khai-bao-thu-cung') > ids.indexOf('petid-la-gi')
  && document.querySelector('#knowledge-sort').value === 'relevance';
'@
  Open-Page 'knowledge.html' '?time=custom&from=2026-12-10&to=2026-12-15&sort=oldest'
  Test-Page 'Knowledge: custom date and oldest-first deep link' @'
const ids = [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
return ids.join(',') === 'meo-uong-nuoc,huuan-luyen-thu-cung,vaccin-nhac-lich'
  && document.querySelector('#knowledge-time').value === 'custom';
'@
  Open-Page 'knowledge.html' '?time=custom&from=2026-12-15&to=2026-12-10'
  Test-Page 'Knowledge: invalid date range gives an empty result' @'
return !document.querySelector('#knowledge-date-error').hidden
  && document.querySelectorAll('#knowledge-grid article').length === 0;
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: 7-day and 30-day boundaries' @'
const script = document.createElement('script');
script.textContent = `
  const dateForTest = offset => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() + offset);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  };
  [-6, -7, -29, -30, 1].forEach(offset => knowledgePosts.push({
    id: 'test-date-' + offset, title: 'Date test', desc: '', tags: [],
    author: 'Test', createdAt: dateForTest(offset), minutes: 1
  }));
`;
document.head.appendChild(script);
const time = document.querySelector('#knowledge-time');
const ids = () => [...document.querySelectorAll('#knowledge-grid .link-strong')].map(a => new URL(a.href).searchParams.get('id'));
time.value = '7d'; time.dispatchEvent(new Event('change', { bubbles: true }));
const seven = ids();
time.value = '30d'; time.dispatchEvent(new Event('change', { bubbles: true }));
const thirty = ids();
return seven.includes('test-date--6') && !seven.includes('test-date--7')
  && thirty.includes('test-date--29') && !thirty.includes('test-date--30')
  && !seven.includes('test-date-1') && !thirty.includes('test-date-1');
'@
  Open-Page 'knowledge.html'
  $mobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:850px;border:0';
frame.onload = () => {
  const doc = frame.contentDocument;
  doc.querySelector('#knowledge-tag-toggle').click();
  const picker = doc.querySelector('#knowledge-tag-picker');
  const modal = picker.matches(':modal') && doc.body.classList.contains('knowledge-tag-modal-open');
  const fits = picker.getBoundingClientRect().width <= frame.contentWindow.innerWidth;
  const tag = picker.querySelector('[data-tag]');
  const touchSize = tag.getBoundingClientRect().height >= 44 && tag.getBoundingClientRect().width >= 44
    && doc.querySelector('#knowledge-tag-search').getBoundingClientRect().height >= 44;
  doc.querySelector('#knowledge-tag-done').click();
  const unlocked = !doc.body.classList.contains('knowledge-tag-modal-open');
  doc.querySelector('#knowledge-advanced-toggle').click();
  done({ width: frame.contentWindow.innerWidth, overflow: doc.documentElement.scrollWidth > frame.contentWindow.innerWidth, modal, fits, unlocked, touchSize });
};
frame.src = location.href;
document.body.appendChild(frame);
'@; args = @() }).value
  if ($mobile.width -ne 375 -or $mobile.overflow -or -not $mobile.modal -or -not $mobile.fits -or -not $mobile.unlocked -or -not $mobile.touchSize) { throw "FAIL: Knowledge mobile picker: $($mobile | ConvertTo-Json -Compress)" }
  Write-Output 'PASS: Knowledge: expanded filters fit 375px viewport'
  Open-Page 'knowledge-detail.html' '?id=meo-uong-nuoc'
  Test-Page 'Knowledge: article details and tag link' @'
return document.querySelector('#article-title').textContent.includes('mèo uống đủ nước')
  && [...document.querySelectorAll('#article-tags a')].some(a => new URL(a.href).searchParams.get('tags') === 'Mèo');
'@
  Open-Page 'knowledge-detail.html' '?id=does-not-exist'
  Test-Page 'Knowledge: missing article' @'
return document.querySelector('#knowledge-article').hidden && !document.querySelector('#article-missing').hidden;
'@

  Open-Page 'login.html'
  Test-Page 'Demo login submits' @'
document.querySelector('#use-demo-account').click();
document.querySelector('#login-form').requestSubmit();
return true;
'@
  $redirected = $false
  for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Milliseconds 100
    $currentUrl = (Send-Command 'WebDriver:GetCurrentURL' @{}).value
    if ($currentUrl -match 'account-profile\.html') { $redirected = $true; break }
  }
  if (-not $redirected) { throw 'FAIL: Demo login did not open the profile.' }
  $profileReady = $false
  for ($i = 0; $i -lt 50; $i++) {
    $profileReady = (Send-Command 'WebDriver:ExecuteScript' @{ script = "return !!document.querySelector('#account-profile-form') && document.querySelectorAll('#pet-grid article').length === 10;"; args = @() }).value
    if ($profileReady) { break }
    Start-Sleep -Milliseconds 100
  }
  if (-not $profileReady) { throw 'FAIL: Demo profile did not finish loading.' }
  Test-Page 'Profile: demo account and 10 pets' @'
return JSON.parse(localStorage.getItem('mypet_session')).id === 'u1'
  && document.querySelectorAll('#pet-grid article').length === 10
  && document.querySelector('#account-pet-count').textContent.trim() === '10';
'@
  Test-Page 'Account: save profile and preserve session and account data' @'
const form = document.querySelector('#account-profile-form');
window.testOriginalAccount = localStorage.getItem('mypet_users');
window.testOriginalSession = localStorage.getItem('mypet_session');
form.elements.name.value = 'Tên thử nghiệm';
form.elements.email.value = 'new-profile@example.com';
form.requestSubmit();
const account = JSON.parse(localStorage.getItem('mypet_users')).find(u => u.id === 'u1');
const session = JSON.parse(localStorage.getItem('mypet_session'));
return account.name === 'Tên thử nghiệm' && account.email === 'new-profile@example.com'
  && !!account.demoPassword && session.name === account.name && !('demoPassword' in session)
  && document.querySelector('.header-link--account').getAttribute('aria-label').includes(account.name)
  && document.querySelector('#account-profile-message').textContent.includes('Đã lưu');
'@
  Test-Page 'Account: reject duplicate email without changing data' @'
const form = document.querySelector('#account-profile-form');
const before = localStorage.getItem('mypet_users');
const other = JSON.parse(before).find(u => u.id === 'u2');
form.elements.email.value = other.email.toUpperCase();
form.requestSubmit();
const ok = localStorage.getItem('mypet_users') === before
  && document.querySelector('#account-profile-message').textContent.includes('Email đã được dùng');
form.elements.email.value = 'new-profile@example.com';
form.elements.email.dispatchEvent(new Event('input', { bubbles: true }));
return ok;
'@
  Test-Page 'Account: stale profile and changed session cannot overwrite data' @'
const form = document.querySelector('#account-profile-form');
const before = localStorage.getItem('mypet_users');
const users = JSON.parse(before);
users.find(u => u.id === 'u1').address = 'Thay đổi ở tab khác';
localStorage.setItem('mypet_users', JSON.stringify(users));
form.elements.name.value = 'Không được lưu';
form.requestSubmit();
const conflict = JSON.parse(localStorage.getItem('mypet_users')).find(u => u.id === 'u1').address === 'Thay đổi ở tab khác'
  && document.querySelector('#account-profile-message').textContent.includes('đã thay đổi');
localStorage.setItem('mypet_users', before);
const originalSession = localStorage.getItem('mypet_session');
localStorage.setItem('mypet_session', JSON.stringify({ id: 'u2', name: 'Tài khoản khác' }));
form.requestSubmit();
const switched = localStorage.getItem('mypet_users') === before
  && document.querySelector('#account-profile-message').textContent.includes('đăng nhập đã thay đổi');
localStorage.setItem('mypet_session', originalSession);
return conflict && switched;
'@
  Test-Page 'Account: failed writes and partial session update are reported' @'
const form = document.querySelector('#account-profile-form');
const beforeUsers = localStorage.getItem('mypet_users');
const beforeSession = localStorage.getItem('mypet_session');
const script = document.createElement('script');
script.textContent = `
  window.testAccountSetItem = Storage.prototype.setItem;
  window.testAccountFailKey = 'mypet_users';
  Storage.prototype.setItem = function(key, value) {
    if (key === window.testAccountFailKey) throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testAccountSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
form.requestSubmit();
const failed = localStorage.getItem('mypet_users') === beforeUsers && localStorage.getItem('mypet_session') === beforeSession
  && document.querySelector('#account-profile-message').textContent.includes('Không thể lưu');
window.testAccountFailKey = 'mypet_session';
form.requestSubmit();
const partial = JSON.parse(localStorage.getItem('mypet_users')).find(u => u.id === 'u1').name === 'Không được lưu'
  && localStorage.getItem('mypet_session') === beforeSession
  && document.querySelector('#account-profile-message').textContent.includes('chưa cập nhật được phiên');
window.testAccountFailKey = '';
form.requestSubmit();
const retried = JSON.parse(localStorage.getItem('mypet_session')).name === 'Không được lưu'
  && document.querySelector('#account-profile-message').textContent.includes('Đã lưu');
Storage.prototype.setItem = window.testAccountSetItem;
const original = JSON.parse(window.testOriginalSession);
form.elements.name.value = original.name;
form.elements.email.value = original.email;
form.elements.dob.value = original.dob;
form.elements.address.value = original.address;
form.requestSubmit();
return failed && partial && retried
  && JSON.parse(localStorage.getItem('mypet_session')).name === original.name;
'@
  Test-Page 'Account: warn before leaving an edited profile' @'
const form = document.querySelector('#account-profile-form');
const original = form.elements.name.value;
form.elements.name.value = 'Chưa lưu';
const dirty = !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
form.elements.name.value = original;
const clean = window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
return dirty && clean;
'@
  $accountSync = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:1px;height:1px;position:absolute;left:-10000px';
const original = localStorage.getItem('mypet_users');
const timeout = setTimeout(() => finish(false), 7000);
function finish(ok) {
  clearTimeout(timeout);
  window.removeEventListener('storage', changed);
  localStorage.setItem('mypet_users', original);
  frame.remove();
  done(ok);
}
function changed(event) {
  if (event.key !== 'mypet_users') return;
  const form = document.querySelector('#account-profile-form');
  const warned = document.querySelector('#account-profile-message').textContent.includes('tab khác');
  form.elements.name.value = 'Không ghi đè';
  form.requestSubmit();
  const account = JSON.parse(localStorage.getItem('mypet_users')).find(u => u.id === 'u1');
  const blocked = account.address === 'Đã đổi trong tab khác'
    && document.querySelector('#account-profile-message').textContent.includes('đã thay đổi');
  form.elements.name.value = JSON.parse(localStorage.getItem('mypet_session')).name;
  finish(warned && blocked);
}
window.addEventListener('storage', changed);
frame.onload = () => {
  const users = JSON.parse(original);
  users.find(u => u.id === 'u1').address = 'Đã đổi trong tab khác';
  frame.contentWindow.localStorage.setItem('mypet_users', JSON.stringify(users));
};
frame.src = 'index.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $accountSync) { throw 'FAIL: Account cross-tab conflict handling' }
  Write-Output 'PASS: Account: cross-tab changes are reported and not overwritten'
  Test-Page 'Account: prepare corrupt users data' @'
localStorage.setItem('mypet_test_users_backup', localStorage.getItem('mypet_users'));
localStorage.setItem('mypet_users', '{invalid json');
return true;
'@
  Open-Page 'account-profile.html'
  Test-Page 'Account: corrupt data disables editing without overwriting' @'
return document.querySelector('#account-profile-form button[type=submit]').disabled
  && document.querySelector('#account-profile-message').textContent.includes('Không thể tải dữ liệu')
  && localStorage.getItem('mypet_users') === '{invalid json';
'@
  Open-Page 'login.html'
  Test-Page 'Account: login initialization preserves corrupt data' @'
const ok = localStorage.getItem('mypet_users') === '{invalid json';
localStorage.setItem('mypet_users', localStorage.getItem('mypet_test_users_backup'));
localStorage.removeItem('mypet_test_users_backup');
return ok;
'@
  Open-Page 'account-settings.html'
  Test-Page 'Settings: save preferences per account' @'
const form = document.querySelector('#account-settings-form');
form.elements.loginDestination.value = 'knowledge';
form.elements.knowledgeSort.value = 'oldest';
form.requestSubmit();
const settings = JSON.parse(localStorage.getItem('mypet_settings_u1'));
return settings.version === 1 && settings.loginDestination === 'knowledge' && settings.knowledgeSort === 'oldest'
  && document.querySelector('#account-settings-message').textContent.includes('Đã lưu');
'@
  Test-Page 'Settings: preserve data after storage failure or account change' @'
const form = document.querySelector('#account-settings-form');
const before = localStorage.getItem('mypet_settings_u1');
const session = localStorage.getItem('mypet_session');
const script = document.createElement('script');
script.textContent = `
  window.testSettingsSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_settings_u1') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testSettingsSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
form.elements.loginDestination.value = 'home';
form.requestSubmit();
const failed = localStorage.getItem('mypet_settings_u1') === before
  && document.querySelector('#account-settings-message').textContent.includes('Không thể lưu');
Storage.prototype.setItem = window.testSettingsSetItem;
localStorage.setItem('mypet_session', JSON.stringify({ id: 'u2', name: 'Tài khoản khác' }));
form.requestSubmit();
const switched = localStorage.getItem('mypet_settings_u1') === before
  && localStorage.getItem('mypet_settings_u2') === null
  && document.querySelector('#account-settings-message').textContent.includes('đăng nhập đã thay đổi');
localStorage.setItem('mypet_session', session);
form.elements.loginDestination.value = 'knowledge';
return failed && switched;
'@
  Test-Page 'Settings: stale settings and corrupt data are not overwritten' @'
const form = document.querySelector('#account-settings-form');
const before = localStorage.getItem('mypet_settings_u1');
localStorage.setItem('mypet_settings_u1', JSON.stringify({ version: 1, loginDestination: 'pets', knowledgeSort: 'newest' }));
form.requestSubmit();
const conflict = JSON.parse(localStorage.getItem('mypet_settings_u1')).loginDestination === 'pets'
  && document.querySelector('#account-settings-message').textContent.includes('đã thay đổi');
localStorage.setItem('mypet_settings_u1', '{invalid json');
form.requestSubmit();
const corrupt = localStorage.getItem('mypet_settings_u1') === '{invalid json'
  && document.querySelector('#account-settings-message').textContent.includes('Không thể lưu');
localStorage.setItem('mypet_settings_u1', before);
return conflict && corrupt;
'@
  Test-Page 'Settings: defaults require explicit save' @'
const form = document.querySelector('#account-settings-form');
const before = localStorage.getItem('mypet_settings_u1');
document.querySelector('#settings-defaults').click();
const ok = form.elements.loginDestination.value === 'profile' && form.elements.knowledgeSort.value === 'newest'
  && localStorage.getItem('mypet_settings_u1') === before;
form.elements.loginDestination.value = 'knowledge';
form.elements.knowledgeSort.value = 'oldest';
return ok;
'@
  $settingsMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:800px;border:0;position:absolute;left:-10000px';
frame.onload = () => {
  const doc = frame.contentDocument;
  const result = { width: frame.contentWindow.innerWidth, scrollWidth: doc.documentElement.scrollWidth,
    selectHeight: doc.querySelector('#settings-destination').getBoundingClientRect().height };
  frame.remove();
  done(result);
};
frame.src = 'account-settings.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if ($settingsMobile.width -ne 375 -or $settingsMobile.scrollWidth -gt $settingsMobile.width -or $settingsMobile.selectHeight -lt 44) {
    throw "FAIL: Settings mobile layout ($($settingsMobile | ConvertTo-Json -Compress))"
  }
  Write-Output 'PASS: Settings: layout fits a 375px viewport'
  Test-Page 'Settings: prepare second account' @'
localStorage.setItem('mypet_test_settings_session', localStorage.getItem('mypet_session'));
const second = JSON.parse(localStorage.getItem('mypet_users')).find(u => u.id === 'u2');
delete second.demoPassword;
localStorage.setItem('mypet_session', JSON.stringify(second));
return true;
'@
  Open-Page 'account-settings.html'
  Test-Page 'Settings: accounts have independent preferences' @'
const form = document.querySelector('#account-settings-form');
const defaults = form.elements.loginDestination.value === 'profile' && form.elements.knowledgeSort.value === 'newest';
form.elements.loginDestination.value = 'pets';
form.requestSubmit();
const isolated = JSON.parse(localStorage.getItem('mypet_settings_u2')).loginDestination === 'pets'
  && JSON.parse(localStorage.getItem('mypet_settings_u1')).loginDestination === 'knowledge';
localStorage.removeItem('mypet_settings_u2');
localStorage.setItem('mypet_session', localStorage.getItem('mypet_test_settings_session'));
localStorage.removeItem('mypet_test_settings_session');
return defaults && isolated;
'@
  Open-Page 'knowledge.html'
  Test-Page 'Settings: default knowledge sorting' @'
return document.querySelector('#knowledge-sort').value === 'oldest'
  && new URL(document.querySelector('#knowledge-grid .link-strong').href).searchParams.get('id') !== 'vaccin-nhac-lich';
'@
  Open-Page 'knowledge.html' '?sort=newest'
  Test-Page 'Settings: URL sorting overrides preference and stays shareable' @'
const sort = document.querySelector('#knowledge-sort');
const override = sort.value === 'newest'
  && new URL(document.querySelector('#knowledge-grid .link-strong').href).searchParams.get('id') === 'vaccin-nhac-lich';
sort.value = 'oldest'; sort.dispatchEvent(new Event('change', { bubbles: true }));
const oldestEncoded = new URLSearchParams(location.search).get('sort') === 'oldest';
sort.value = 'newest'; sort.dispatchEvent(new Event('change', { bubbles: true }));
return override && oldestEncoded && new URLSearchParams(location.search).get('sort') === 'newest';
'@
  Test-Page 'Settings: prepare login destination test' @'
localStorage.removeItem('mypet_session');
localStorage.removeItem('mypet_return_url');
return true;
'@
  Open-Page 'login.html'
  Test-Page 'Settings: submit login with preferred destination' @'
document.querySelector('#use-demo-account').click();
document.querySelector('#login-form').requestSubmit();
return true;
'@
  $redirected = $false
  for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Milliseconds 100
    if ((Send-Command 'WebDriver:GetCurrentURL' @{}).value -match 'knowledge\.html') { $redirected = $true; break }
  }
  if (-not $redirected) { throw 'FAIL: Settings preferred login destination' }
  Test-Page 'Settings: login uses preferred destination' @'
return document.querySelector('#knowledge-sort').value === 'oldest';
'@
  Test-Page 'Settings: prepare return URL priority test' @'
localStorage.removeItem('mypet_session');
localStorage.setItem('mypet_return_url', 'account-profile.html#pets');
return true;
'@
  Open-Page 'login.html'
  Test-Page 'Settings: submit login with a return URL' @'
document.querySelector('#use-demo-account').click();
document.querySelector('#login-form').requestSubmit();
return true;
'@
  $redirected = $false
  for ($i = 0; $i -lt 50; $i++) {
    Start-Sleep -Milliseconds 100
    if ((Send-Command 'WebDriver:GetCurrentURL' @{}).value -match 'account-profile\.html#pets') { $redirected = $true; break }
  }
  if (-not $redirected) { throw 'FAIL: Settings login return URL priority' }
  Test-Page 'Settings: return URL takes priority' @'
localStorage.removeItem('mypet_settings_u1');
return location.hash === '#pets' && JSON.parse(localStorage.getItem('mypet_session')).id === 'u1';
'@
  Open-Page 'account-profile.html'
  Test-Page 'Profile: prepare existing pet data for migration' @'
const pets = JSON.parse(localStorage.getItem('mypet_pets_u1')).slice(0, 3);
pets[0].name = 'Milo đã sửa';
pets.push({ ...pets[0], id: 'custom-pet', name: 'Bé tự thêm' });
localStorage.setItem('mypet_pets_u1', JSON.stringify(pets));
localStorage.removeItem('mypet_demo_pets_v2_u1');
return true;
'@
  Open-Page 'pet-profile.html' '?pet=milo'
  Open-Page 'account-profile.html' '#pets'
  Test-Page 'Profile: migration preserves edited and custom pets' @'
const pets = JSON.parse(localStorage.getItem('mypet_pets_u1'));
const ok = pets.length === 11 && new Set(pets.map(p => p.id)).size === 11
  && pets.find(p => p.id === 'milo').name === 'Milo đã sửa'
  && pets.some(p => p.id === 'custom-pet')
  && localStorage.getItem('mypet_demo_pets_v2_u1') === '1'
  && document.querySelectorAll('#pet-grid article').length === 11;
return ok || { count: pets.length, ids: pets.map(p => p.id), name: pets[0].name,
  migration: localStorage.getItem('mypet_demo_pets_v2_u1'), cards: document.querySelectorAll('#pet-grid article').length };
'@
  Open-Page 'pet-profile.html' '?pet=milo#p-vac'
  Test-Page 'Profile: edited pet and direct vaccine tab link' @'
return document.querySelector('#pet-detail-name').textContent === 'Milo đã sửa'
  && document.querySelector('#t-vac').getAttribute('aria-selected') === 'true';
'@
  Open-Page 'pet-document.html' '?id=vaccination-book&pet=milo'
  Test-Page 'Profile: document keeps the edited pet identity' @'
return !document.querySelector('.document-layout').hidden
  && document.querySelector('#document-pet-link').textContent === 'Milo đã sửa'
  && document.querySelector('#document-title').textContent === 'Sổ tiêm phòng';
'@
  Open-Page 'pet-transfer.html' '?pet=milo'
  Test-Page 'Profile: transfer retains PetID deep link' @'
return document.querySelector('#transfer-petid').value === 'MP25000123';
'@
  Test-Page 'Profile: prepare removed demo pet' @'
const pets = JSON.parse(localStorage.getItem('mypet_pets_u1')).filter(p => p.id !== 'nala');
localStorage.setItem('mypet_pets_u1', JSON.stringify(pets));
return true;
'@
  Open-Page 'account-profile.html'
  Test-Page 'Profile: migration does not restore removed pet' @'
const pets = JSON.parse(localStorage.getItem('mypet_pets_u1'));
return pets.length === 10 && !pets.some(p => p.id === 'nala')
  && pets.find(p => p.id === 'milo').name === 'Milo đã sửa';
'@
  Test-Page 'Profile: switch to second user' @'
const users = JSON.parse(localStorage.getItem('mypet_users'));
const user = users.find(u => u.id === 'u2');
delete user.demoPassword;
localStorage.setItem('mypet_session', JSON.stringify(user));
localStorage.removeItem('mypet_pets_u2');
return true;
'@
  Open-Page 'account-profile.html'
  Test-Page 'Profile: pets are isolated by user' @'
return JSON.parse(localStorage.getItem('mypet_pets_u2')).length === 3
  && JSON.parse(localStorage.getItem('mypet_pets_u1')).length === 10
  && document.querySelectorAll('#pet-grid article').length === 3;
'@
  Test-Page 'Profile: restore demo session' @'
const user = JSON.parse(localStorage.getItem('mypet_users')).find(u => u.id === 'u1');
delete user.demoPassword;
localStorage.setItem('mypet_session', JSON.stringify(user));
return true;
'@
  Open-Page 'add-pet.html'
  Test-Page 'Profile: failed save preserves data and does not report success' @'
const form = document.querySelector('#pet-form');
document.querySelector('#btn-next').click();
form.elements.petName.value = 'Kiểm thử';
form.elements.gender.value = 'Đực';
document.querySelector('#btn-next').click();
document.querySelector('#btn-skip').click();
form.elements.agree.checked = true;
form.elements.agree.dispatchEvent(new Event('change', { bubbles: true }));
const before = localStorage.getItem('mypet_pets_u1');
const cart = localStorage.getItem('mypet_cart_count');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_pets_u1') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
return !form.hidden && document.querySelector('#report-done').hidden
  && document.querySelector('#toast').textContent.includes('Không thể lưu')
  && localStorage.getItem('mypet_pets_u1') === before
  && localStorage.getItem('mypet_cart_count') === cart;
'@
  Test-Page 'Profile: changing account does not overwrite another user' @'
const script = document.createElement('script');
script.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(script);
const users = JSON.parse(localStorage.getItem('mypet_users'));
const secondUser = users.find(u => u.id === 'u2');
delete secondUser.demoPassword;
const before = localStorage.getItem('mypet_pets_u2');
localStorage.setItem('mypet_session', JSON.stringify(secondUser));
document.querySelector('#btn-submit').click();
const ok = localStorage.getItem('mypet_pets_u2') === before
  && document.querySelector('#report-done').hidden
  && document.querySelector('#toast').textContent.includes('Không thể lưu');
const owner = users.find(u => u.id === 'u1');
delete owner.demoPassword;
localStorage.setItem('mypet_session', JSON.stringify(owner));
return ok;
'@
  Test-Page 'Profile: retry saves one pet after storage recovers' @'
document.querySelector('#btn-submit').click();
const pets = JSON.parse(localStorage.getItem('mypet_pets_u1'));
return !document.querySelector('#report-done').hidden
  && pets.length === 11 && pets.filter(p => p.name === 'Kiểm thử').length === 1;
'@
  Open-Page 'account-profile.html'
  Test-Page 'Profile: prepare corrupt saved data' @'
window.testSavedPets = localStorage.getItem('mypet_pets_u1');
localStorage.setItem('mypet_test_saved_pets', window.testSavedPets);
localStorage.setItem('mypet_pets_u1', '{invalid json');
return true;
'@
  Open-Page 'add-pet.html'
  Test-Page 'Profile: corrupt data is reported and cannot be overwritten' @'
const form = document.querySelector('#pet-form');
document.querySelector('#btn-next').click();
form.elements.petName.value = 'Không được lưu';
form.elements.gender.value = 'Cái';
document.querySelector('#btn-next').click();
document.querySelector('#btn-skip').click();
form.elements.agree.checked = true;
form.elements.agree.dispatchEvent(new Event('change', { bubbles: true }));
document.querySelector('#btn-submit').click();
const ok = localStorage.getItem('mypet_pets_u1') === '{invalid json'
  && document.querySelector('#report-done').hidden
  && document.querySelector('#toast').textContent.includes('Không thể lưu');
localStorage.setItem('mypet_pets_u1', localStorage.getItem('mypet_test_saved_pets'));
localStorage.removeItem('mypet_test_saved_pets');
return ok;
'@
  Open-Page 'index.html'
  Test-Page 'Homepage: restored hero after login' @'
return !!document.querySelector('#hero') && !document.querySelector('#home-personal')
  && document.querySelector('.header-link--account').getAttribute('href') === 'account-profile.html'
  && document.querySelector('.account-text__action').textContent === 'Nguyễn Văn An';
'@
  Open-Page 'adoption-detail.html' '?id=post-luna'
  Test-Page 'Adoption: detail and application action' @'
return document.querySelector('h1').textContent === 'Luna'
  && document.querySelectorAll('.adoption-detail__info .info-row').length === 16
  && !!document.querySelector('#btn-apply-pet');
'@
  Open-Page 'adoption-post.html'
  Test-Page 'Adoption: failed post save keeps the form' @'
const f = document.querySelector('#adoption-post-form');
f.elements.petName.value = 'Bé kiểm thử';
f.elements.species.value = 'meo';
f.elements.sex.value = 'Cái';
f.elements.area.value = 'Hà Nội';
f.elements.location.value = 'Hà Nội';
f.elements.readiness.value = 'ready';
document.querySelector('#btn-next').click();
['careCost', 'medicalCost', 'hygiene', 'activity'].forEach(name => f.elements[name].value = 'Demo');
document.querySelector('#btn-next').click();
['mandatoryConditions', 'health', 'vaccinated'].forEach(name => f.elements[name].value = 'Demo');
const before = localStorage.getItem('mypet_adoption_posts');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_adoption_posts') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
return !f.hidden && document.querySelector('#report-done').hidden
  && document.querySelector('#toast').textContent.includes('Không thể lưu')
  && localStorage.getItem('mypet_adoption_posts') === before;
'@
  Test-Page 'Adoption: post can be retried after storage recovers' @'
const script = document.createElement('script');
script.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
return !document.querySelector('#report-done').hidden
  && JSON.parse(localStorage.getItem('mypet_adoption_posts')).filter(p => p.name === 'Bé kiểm thử').length === 1;
'@
  Open-Page 'adoption-apply.html' '?pet=post-bong'
  Test-Page 'Adoption: application is saved through the form' @'
const f = document.querySelector('#adoption-apply-form');
f.elements.dob.value = '1995';
f.elements.area.value = 'Hà Nội';
document.querySelector('#btn-next').click();
f.elements.job.value = 'Demo';
f.elements.income.value = 'Demo';
['houseType', 'houseStatus', 'landlordConsent', 'familyConsent', 'safetyMeasure']
  .forEach(name => f.elements[name].selectedIndex = 1);
document.querySelector('#btn-next').click();
['aloneTime', 'travelPlan', 'behaviorPlan'].forEach(name => f.elements[name].value = 'Demo');
['agreeCare', 'agreeNeuter', 'agreeUpdate'].forEach(name => f.elements[name].checked = true);
document.querySelector('#btn-submit').click();
return !document.querySelector('#report-done').hidden
  && JSON.parse(localStorage.getItem('mypet_adoption_applications')).some(a => a.petId === 'post-bong' && a.status === 'pending');
'@
  Open-Page 'adoption-detail.html' '?id=post-luna'
  Test-Page 'Adoption: prepare existing post and application' @'
const posts = JSON.parse(localStorage.getItem('mypet_adoption_posts'));
posts.find(p => p.id === 'post-luna').name = 'Luna đã sửa';
localStorage.setItem('mypet_adoption_posts', JSON.stringify(posts));
localStorage.setItem('mypet_adoption_applications', JSON.stringify([{
  id: 'test-application', petId: 'post-luna', petName: 'Luna đã sửa',
  applicantName: 'Người thử', applicantPhone: '0900000000', applicantEmail: 'demo@example.com',
  job: 'Demo', income: 'Demo', houseType: 'Nhà riêng', houseStatus: 'Chủ nhà',
  landlordConsent: '', safetyMeasure: 'Có lưới', behaviorPlan: 'Chăm sóc', status: 'pending'
}]));
return true;
'@
  Open-Page 'adoption-requests.html'
  Test-Page 'Adoption: saved application can be accepted' @'
const button = document.querySelector('[data-id="test-application"][data-action="accepted"]');
if (!button) return false;
button.click();
return JSON.parse(localStorage.getItem('mypet_adoption_applications'))[0].status === 'accepted'
  && JSON.parse(localStorage.getItem('mypet_adoption_posts')).find(p => p.id === 'post-luna').status === 'Đã có chủ';
'@
  Open-Page 'adoption-detail.html' '?id=post-luna'
  Test-Page 'Adoption: edited post and status survive reload' @'
return document.querySelector('h1').textContent === 'Luna đã sửa'
  && document.querySelector('.adoption-detail__body .tag').textContent === 'Đã có chủ';
'@
  Test-Page 'Adoption: prepare pending application' @'
const app = JSON.parse(localStorage.getItem('mypet_adoption_applications'))[0];
app.id = 'test-rollback';
app.petId = 'post-bong';
app.petName = 'Bông';
app.status = 'pending';
localStorage.setItem('mypet_adoption_applications', JSON.stringify([app]));
return true;
'@
  Open-Page 'adoption-requests.html'
  Test-Page 'Adoption: failed application save rolls back post status' @'
const beforePosts = localStorage.getItem('mypet_adoption_posts');
const beforeApps = localStorage.getItem('mypet_adoption_applications');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_adoption_applications') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('[data-id="test-rollback"][data-action="accepted"]').click();
const ok = localStorage.getItem('mypet_adoption_posts') === beforePosts
  && localStorage.getItem('mypet_adoption_applications') === beforeApps
  && !!document.querySelector('[data-id="test-rollback"][data-action="accepted"]')
  && document.querySelector('#toast').textContent.includes('Không thể lưu');
const restore = document.createElement('script');
restore.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(restore);
return ok;
'@
  Test-Page 'Adoption: prepare invalid applications' @'
localStorage.setItem('mypet_adoption_applications', '{invalid json');
return true;
'@
  Open-Page 'adoption-detail.html' '?id=post-bong'
  Open-Page 'adoption-requests.html'
  Test-Page 'Adoption: corrupt applications are reported without overwriting' @'
return document.querySelector('#requests-list [role="alert"]').textContent.includes('Không thể tải')
  && localStorage.getItem('mypet_adoption_applications') === '{invalid json';
'@
  Test-Page 'Adoption: prepare invalid posts' @'
localStorage.setItem('mypet_adoption_posts', '{invalid json');
return true;
'@
  Open-Page 'adoption.html'
  Test-Page 'Adoption: corrupt posts are reported without overwriting' @'
return document.querySelector('#main [role="alert"]').textContent.includes('Không thể tải')
  && localStorage.getItem('mypet_adoption_posts') === '{invalid json';
'@
  Open-Page 'petid-lookup.html'
  Test-Page 'PetID: lookup page' @'
return !!document.querySelector('#petid-search-form') && !!document.querySelector('#petid-search-code');
'@
  Open-Page 'vets.html'
  $ready = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const start = Date.now();
const timer = setInterval(() => {
  if (!document.querySelector('#vresults').hasAttribute('aria-busy')) {
    clearInterval(timer); done(true);
  } else if (Date.now() - start > 5000) {
    clearInterval(timer); done(false);
  }
}, 50);
'@; args = @() }).value
  if (-not $ready) { throw 'FAIL: Veterinary results did not finish loading.' }
  Test-Page 'Veterinary: filter and result list' @'
return !!document.querySelector('#vf-form') && document.querySelectorAll('#vgrid article').length > 0;
'@
  Test-Page 'Lost: prepare saved privacy settings and existing request' @'
localStorage.setItem('mypet_public_visibility_milo', JSON.stringify({name:false, breed:false, color:false, marks:false, chip:false}));
localStorage.setItem('mypet_found_requests', JSON.stringify([{id:'older', petid:'MP25000124', status:'pending'}]));
return true;
'@
  Open-Page 'petid-lookup.html' '?code=MP25000123'
  $lookupReady = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1], start = Date.now();
const timer = setInterval(() => {
  if (document.querySelector('.petid-public-profile')) { clearInterval(timer); done(true); }
  else if (Date.now() - start > 5000) { clearInterval(timer); done(false); }
}, 50);
'@; args = @() }).value
  if (-not $lookupReady) { throw 'FAIL: PetID lookup did not finish.' }
  Test-Page 'Lost: PetID respects existing privacy settings' @'
const card = document.querySelector('.petid-public-profile');
return card.textContent.includes('Thú cưng chưa công khai tên')
  && !card.textContent.includes('Milo') && !card.textContent.includes('Vàng kem');
'@
  Open-Page 'found-report.html' '?petid=MP25000123'
  Test-Page 'Lost: tag lookup respects privacy settings' @'
document.querySelector('#tag-search').click();
const result = document.querySelector('#tag-result');
return !result.hidden && result.textContent.includes('Thú cưng chưa công khai tên')
  && !result.textContent.includes('Milo') && !result.textContent.includes('Golden Retriever');
'@
  Test-Page 'Lost: failed report save leaves the form intact' @'
const form = document.querySelector('#found-form');
document.querySelector('#btn-next').click();
form.elements.place.value = 'Công viên';
form.elements.foundDate.value = '2026-12-01';
document.querySelector('#btn-next').click();
document.querySelector('#btn-next').click();
form.elements.phone.value = '0900000000';
form.elements.consent.checked = true;
const before = localStorage.getItem('mypet_found_requests');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_found_requests') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
return !form.hidden && document.querySelector('#report-done').hidden
  && document.querySelector('#toast').textContent.includes('Không thể lưu')
  && localStorage.getItem('mypet_found_requests') === before;
'@
  Test-Page 'Lost: retry preserves existing requests' @'
const script = document.createElement('script');
script.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(script);
const before = localStorage.getItem('mypet_found_requests');
localStorage.setItem('mypet_found_requests', '{invalid json');
document.querySelector('#btn-submit').click();
const blocked = document.querySelector('#report-done').hidden
  && localStorage.getItem('mypet_found_requests') === '{invalid json'
  && document.querySelector('#toast').textContent.includes('Không thể lưu');
localStorage.setItem('mypet_found_requests', before);
document.querySelector('#btn-submit').click();
const requests = JSON.parse(localStorage.getItem('mypet_found_requests'));
return blocked && !document.querySelector('#report-done').hidden && requests.length === 2
  && requests[0].petid === 'MP25000123' && requests[1].id === 'older';
'@
  Open-Page 'pet-profile.html' '?pet=milo'
  Test-Page 'Lost: failed status update does not report success' @'
const before = localStorage.getItem('mypet_found_requests');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_found_requests') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('[data-found-action="confirmed"]').click();
const ok = localStorage.getItem('mypet_found_requests') === before
  && !!document.querySelector('[data-found-action="confirmed"]')
  && document.querySelector('#toast').textContent.includes('Không thể cập nhật')
  && !document.querySelector('#privacy-status').textContent.includes('Đã cập nhật');
const restore = document.createElement('script');
restore.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(restore);
return ok;
'@
  Test-Page 'Lost: owner can confirm found request' @'
const button = document.querySelector('[data-found-action="confirmed"]');
if (!button) return false;
button.click();
const requests = JSON.parse(localStorage.getItem('mypet_found_requests'));
return requests[0].status === 'confirmed' && requests[1].id === 'older'
  && document.querySelector('#privacy-status').textContent.includes('Đã cập nhật');
'@
  Test-Page 'Lost: failed privacy save does not claim success' @'
const before = localStorage.getItem('mypet_public_visibility_milo');
document.querySelector('[name="public-name"]').checked = true;
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_public_visibility_milo') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#privacy-save').click();
const ok = localStorage.getItem('mypet_public_visibility_milo') === before
  && document.querySelector('#privacy-status').textContent.includes('Không thể lưu');
const restore = document.createElement('script');
restore.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(restore);
return ok;
'@
  Test-Page 'Lost: partial privacy save is reported accurately' @'
const beforeAudit = localStorage.getItem('mypet_public_audit_milo');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_public_audit_milo') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#privacy-save').click();
const ok = JSON.parse(localStorage.getItem('mypet_public_visibility_milo')).name === true
  && localStorage.getItem('mypet_public_audit_milo') === beforeAudit
  && document.querySelector('#privacy-status').textContent.includes('không thể lưu nhật ký');
const restore = document.createElement('script');
restore.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(restore);
return ok;
'@
  Test-Page 'Lost: prepare corrupt saved data' @'
localStorage.setItem('test_found_backup', localStorage.getItem('mypet_found_requests'));
localStorage.setItem('mypet_found_requests', '{invalid json');
localStorage.setItem('mypet_public_visibility_milo', '{invalid json');
return true;
'@
  Open-Page 'petid-lookup.html' '?code=MP25000123'
  $privacyReady = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1], start = Date.now();
const timer = setInterval(() => {
  if (!document.querySelector('#petid-search-submit').disabled) { clearInterval(timer); done(true); }
  else if (Date.now() - start > 5000) { clearInterval(timer); done(false); }
}, 50);
'@; args = @() }).value
  if (-not $privacyReady) { throw 'FAIL: PetID lookup did not finish.' }
  Test-Page 'Lost: invalid privacy data fails closed' @'
const result = document.querySelector('#petid-search-result');
return result.textContent.includes('Không thể tải thông tin công khai')
  && !result.textContent.includes('Milo') && !document.querySelector('.petid-public-profile');
'@
  Open-Page 'found-report.html' '?petid=MP25000123'
  Test-Page 'Lost: tag lookup rejects invalid privacy data' @'
document.querySelector('#tag-search').click();
const result = document.querySelector('#tag-result');
return result.textContent.includes('Không thể tải thông tin công khai')
  && !result.textContent.includes('Milo') && !result.textContent.includes('Golden Retriever');
'@
  Open-Page 'pet-profile.html' '?pet=milo'
  Test-Page 'Lost: invalid requests are reported without overwriting' @'
const ok = document.querySelector('#found-request-list [role="alert"]').textContent.includes('Không thể tải')
  && localStorage.getItem('mypet_found_requests') === '{invalid json'
  && document.querySelector('#privacy-save').disabled
  && !document.querySelector('[name="public-name"]').checked
  && localStorage.getItem('mypet_public_visibility_milo') === '{invalid json';
localStorage.setItem('mypet_found_requests', localStorage.getItem('test_found_backup'));
localStorage.removeItem('test_found_backup');
localStorage.removeItem('mypet_public_visibility_milo');
return ok;
'@
  Test-Page 'Veterinary: prepare existing booking' @'
localStorage.setItem('mypet_appointments', JSON.stringify([{
  id:'old-booking', clinicId:6, clinicName:'Demo', services:['Khám'], pet:'Milo',
  time:'Ngày mai', contact:'Demo · 0900000000', note:'', status:'pending'
}]));
return true;
'@
  Open-Page 'vet-booking.html' '?id=6&pet=milo'
  Test-Page 'Veterinary: submit booking with storage failure' @'
const form = document.querySelector('#booking-form');
document.querySelector('#vb-services input').checked = true;
document.querySelector('#btn-next').click();
document.querySelector('#btn-next').click();
const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
form.elements.date.value = [tomorrow.getFullYear(), String(tomorrow.getMonth()+1).padStart(2,'0'), String(tomorrow.getDate()).padStart(2,'0')].join('-');
form.elements.date.dispatchEvent(new Event('change', { bubbles:true }));
document.querySelector('#vb-slots input:not(:disabled)').checked = true;
document.querySelector('#btn-next').click();
form.elements.fullName.value = 'Demo';
form.elements.phone.value = '0900000000';
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_appointments') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
return document.querySelector('#btn-submit').disabled;
'@
  $failedBookingReady = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1], start = Date.now();
const timer = setInterval(() => {
  if (!document.querySelector('#btn-submit').disabled) { clearInterval(timer); done(true); }
  else if (Date.now() - start > 5000) { clearInterval(timer); done(false); }
}, 50);
'@; args = @() }).value
  if (-not $failedBookingReady) { throw 'FAIL: Failed booking did not become retryable.' }
  Test-Page 'Veterinary: failed booking preserves data and permits retry' @'
const ok = document.querySelector('#booking-done').hidden && !document.querySelector('#booking-form').hidden
  && JSON.parse(localStorage.getItem('mypet_appointments')).length === 1
  && document.querySelector('#toast').textContent.includes('Không thể lưu');
const script = document.createElement('script');
script.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
return ok && document.querySelector('#btn-submit').disabled;
'@
  $bookingReady = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1], start = Date.now();
const timer = setInterval(() => {
  if (!document.querySelector('#booking-done').hidden) { clearInterval(timer); done(true); }
  else if (Date.now() - start > 5000) { clearInterval(timer); done(false); }
}, 50);
'@; args = @() }).value
  if (-not $bookingReady) { throw 'FAIL: Booking did not finish.' }
  Test-Page 'Veterinary: booking persisted' @'
const appointments = JSON.parse(localStorage.getItem('mypet_appointments'));
return appointments.length === 2 && appointments[0].status === 'pending'
  && appointments[0].id === document.querySelector('#done-code').textContent
  && appointments[1].id === 'old-booking';
'@
  Open-Page 'clinic-dashboard.html'
  Test-Page 'Veterinary: failed dashboard update leaves status unchanged' @'
const before = localStorage.getItem('mypet_appointments');
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_appointments') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('[data-appointment-action="confirmed"]').click();
const ok = localStorage.getItem('mypet_appointments') === before
  && !!document.querySelector('[data-appointment-action="confirmed"]')
  && document.querySelector('#toast').textContent.includes('Không thể cập nhật');
const restore = document.createElement('script');
restore.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(restore);
return ok;
'@
  Test-Page 'Veterinary: prepare concurrently added booking' @'
const saved = JSON.parse(localStorage.getItem('mypet_appointments'));
saved.push({ ...saved[1], id: 'concurrent-booking' });
localStorage.setItem('mypet_appointments', JSON.stringify(saved));
return true;
'@
  Test-Page 'Veterinary: dashboard confirms existing booking' @'
const button = document.querySelector('[data-appointment-action="confirmed"]');
if (!button) return false;
button.click();
const saved = JSON.parse(localStorage.getItem('mypet_appointments'));
return saved[0].status === 'confirmed' && saved.some(a => a.id === 'concurrent-booking')
  && document.querySelector('#appointment-list').textContent.includes('Đã xác nhận');
'@
  Open-Page 'appointment-lookup.html'
  Test-Page 'Veterinary: lookup sees confirmed booking' @'
const appointment = JSON.parse(localStorage.getItem('mypet_appointments'))[0];
document.querySelector('#appointment-search-input').value = appointment.id;
document.querySelector('#appointment-search-form').requestSubmit();
return !document.querySelector('#appointment-results').hidden
  && document.querySelector('#appointment-results').textContent.includes('Đã xác nhận');
'@
  Test-Page 'Veterinary: prepare corrupt appointments' @'
localStorage.setItem('test_appointments_backup', localStorage.getItem('mypet_appointments'));
localStorage.setItem('mypet_appointments', '{invalid json');
document.querySelector('#appointment-search-form').requestSubmit();
return document.querySelector('#appointment-search-error').textContent.includes('Không thể tải')
  && document.querySelector('#appointment-results').hidden
  && localStorage.getItem('mypet_appointments') === '{invalid json';
'@
  Open-Page 'clinic-dashboard.html'
  Test-Page 'Veterinary: dashboard reports corrupt appointments' @'
const ok = document.querySelector('#appointment-list [role="alert"]').textContent.includes('Không thể tải')
  && localStorage.getItem('mypet_appointments') === '{invalid json';
localStorage.setItem('mypet_appointments', localStorage.getItem('test_appointments_backup'));
localStorage.removeItem('test_appointments_backup');
return ok;
'@
  Test-Page 'Knowledge: prepare demo author' @'
localStorage.setItem('mypet_session', JSON.stringify({ id: 'writer-test', name: 'Tác giả thử nghiệm' }));
return true;
'@
  Open-Page 'knowledge-write.html'
  $editorMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:850px;border:0';
frame.onload = () => {
  const doc = frame.contentDocument;
  const tag = doc.querySelector('[data-write-tag]');
  const touchSize = tag.getBoundingClientRect().height >= 44 && tag.getBoundingClientRect().width >= 44
    && doc.querySelector('#knowledge-write-tags').getBoundingClientRect().height >= 44;
  const search = doc.querySelector('#knowledge-write-tags');
  search.value = 'W'.repeat(40);
  search.dispatchEvent(new Event('input', { bubbles: true }));
  const create = doc.querySelector('#knowledge-write-tags-create');
  const createFits = create.getBoundingClientRect().right <= frame.contentWindow.innerWidth;
  create.click();
  done({ width: frame.contentWindow.innerWidth, overflow: doc.documentElement.scrollWidth > frame.contentWindow.innerWidth,
    form: !doc.querySelector('#knowledge-write-form').hidden, createFits, touchSize,
    chipFits: doc.querySelector('[data-remove-write-tag]').getBoundingClientRect().right <= frame.contentWindow.innerWidth });
};
frame.src = location.href;
document.body.appendChild(frame);
'@; args = @() }).value
  if ($editorMobile.width -ne 375 -or $editorMobile.overflow -or -not $editorMobile.form -or -not $editorMobile.createFits -or -not $editorMobile.chipFits -or -not $editorMobile.touchSize) { throw "FAIL: Knowledge editor mobile layout: $($editorMobile | ConvertTo-Json -Compress)" }
  Write-Output 'PASS: Knowledge: editor fits 375px viewport'
  Test-Page 'Knowledge: tag suggestions, duplicate prevention and draft tag' @'
const search = document.querySelector('#knowledge-write-tags');
const create = document.querySelector('#knowledge-write-tags-create');
const firstOption = document.querySelector('[data-write-tag]');
const labelsOnly = [...document.querySelectorAll('[data-write-tag]')].every(b => b.textContent.trim() === b.dataset.writeTag);
const compact = innerWidth <= 760 || (firstOption.getBoundingClientRect().height <= 36 && search.getBoundingClientRect().height <= 40);
const input = value => { search.value = value; search.dispatchEvent(new Event('input', { bubbles: true })); };
input('cho');
const suggested = [...document.querySelectorAll('[data-write-tag]')].some(b => b.dataset.writeTag === 'Chó')
  && document.querySelector('#knowledge-write-tags-message').textContent.includes('tương tự') && !create.hidden;
input('meoo');
const typoSuggestion = [...document.querySelectorAll('[data-write-tag]')].some(b => b.dataset.writeTag === 'Mèo');
input('chó');
search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
input('  CHÓ  ');
const noDuplicate = create.hidden && document.querySelectorAll('[data-remove-write-tag]').length === 1;
input('Chó con');
const overlap = !create.hidden && document.querySelector('#knowledge-write-tags-message').textContent.includes('tương tự');
create.click();
const canRemove = !!document.querySelector('[data-remove-write-tag="Chó con"]');
document.querySelector('[data-remove-write-tag="Chó con"]').click();
input('Tag mới');
create.click();
return compact && labelsOnly && suggested && typoSuggestion && noDuplicate && overlap && canRemove
  && [...document.querySelectorAll('[data-remove-write-tag]')].map(b => b.dataset.removeWriteTag).join(',') === 'Chó,Tag mới'
  && !localStorage.getItem('mypet_knowledge_posts');
'@
  Test-Page 'Knowledge: tag limit and unconfirmed input' @'
const selected = () => [...document.querySelectorAll('[data-remove-write-tag]')].map(b => b.dataset.removeWriteTag);
const original = selected();
while (selected().length < 10) {
  const option = [...document.querySelectorAll('[data-write-tag]')].find(b => b.getAttribute('aria-pressed') === 'false');
  if (!option) return false;
  option.click();
}
const remaining = [...document.querySelectorAll('[data-write-tag]')].find(b => b.getAttribute('aria-pressed') === 'false');
remaining.click();
const limited = selected().length === 10 && document.querySelector('#knowledge-write-tags-message').textContent.includes('tối đa 10');
selected().filter(tag => !original.includes(tag)).forEach(tag => {
  [...document.querySelectorAll('[data-remove-write-tag]')].find(b => b.dataset.removeWriteTag === tag).click();
});
const form = document.querySelector('#knowledge-write-form');
form.elements.title.value = 'Chưa xác nhận tag';
form.elements.summary.value = 'Tóm tắt';
form.elements.content.value = 'Nội dung';
const search = document.querySelector('#knowledge-write-tags');
search.value = 'Tag đang nhập'; search.dispatchEvent(new Event('input', { bubbles: true }));
form.requestSubmit();
const blocked = !form.hidden && document.querySelector('#knowledge-write-error').textContent.includes('xác nhận tạo tag')
  && !localStorage.getItem('mypet_knowledge_posts');
search.value = ''; search.dispatchEvent(new Event('input', { bubbles: true }));
return limited && blocked && selected().join(',') === original.join(',');
'@
  Test-Page 'Knowledge: failed post save keeps form and permits retry' @'
const form = document.querySelector('#knowledge-write-form');
form.elements.title.value = 'Bài viết thử nghiệm';
form.elements.summary.value = 'Tóm tắt thử nghiệm';
form.elements.content.value = 'Dòng thứ nhất\n<img src=x onerror=alert(1)>\nDòng thứ ba';
const script = document.createElement('script');
script.textContent = `
  window.testOriginalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_knowledge_posts') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testOriginalSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
form.requestSubmit();
const failed = !form.hidden && document.querySelector('#knowledge-write-success').hidden
  && document.querySelector('#knowledge-write-error').textContent.includes('Không thể lưu')
  && form.elements.title.value === 'Bài viết thử nghiệm' && !localStorage.getItem('mypet_knowledge_posts');
const restore = document.createElement('script');
restore.textContent = 'Storage.prototype.setItem = window.testOriginalSetItem;';
document.head.appendChild(restore);
form.requestSubmit();
const posts = JSON.parse(localStorage.getItem('mypet_knowledge_posts'));
return failed && !document.querySelector('#knowledge-write-success').hidden && form.hidden
  && posts.length === 1 && posts[0].author === 'Tác giả thử nghiệm'
  && posts[0].tags.join(',') === 'Chó,Tag mới'
  && document.querySelector('#knowledge-write-view').href.includes(posts[0].id);
'@
  $writtenPostId = (Send-Command 'WebDriver:ExecuteScript' @{ script = "return JSON.parse(localStorage.getItem('mypet_knowledge_posts'))[0].id;"; args = @() }).value
  Open-Page 'knowledge-detail.html' ("?id=" + [uri]::EscapeDataString($writtenPostId))
  Test-Page 'Knowledge: local article detail renders exact text safely' @'
const body = document.querySelector('#article-body');
return document.querySelector('#article-title').textContent === 'Bài viết thử nghiệm'
  && body.querySelector('.knowledge-user-content').textContent === 'Dòng thứ nhất\n<img src=x onerror=alert(1)>\nDòng thứ ba'
  && !body.querySelector('img') && !body.textContent.includes('Chuẩn bị trước khi bắt đầu')
  && body.textContent.includes('chỉ lưu trên trình duyệt này');
'@
  Open-Page 'knowledge.html' ('?tags=' + [uri]::EscapeDataString('Tag mới'))
  Test-Page 'Knowledge: local article participates in tag filtering' @'
return document.querySelectorAll('#knowledge-grid article').length === 1
  && document.querySelector('#knowledge-grid article h3').textContent === 'Bài viết thử nghiệm'
  && !!document.querySelector('[data-remove-selected-tag="Tag mới"]')
  && [...document.querySelector('#knowledge-author').options].some(o => o.value === 'Tác giả thử nghiệm');
'@
  Test-Page 'Knowledge: prepare newer local article for homepage' @'
const posts = JSON.parse(localStorage.getItem('mypet_knowledge_posts'));
posts[0].createdAt = '2099-01-01';
localStorage.setItem('mypet_knowledge_posts', JSON.stringify(posts));
return true;
'@
  Open-Page 'index.html'
  Test-Page 'Knowledge: newest local article appears on homepage' @'
return document.querySelectorAll('#post-list article').length === 4
  && document.querySelector('#post-list article h3').textContent === 'Bài viết thử nghiệm'
  && document.querySelector('#post-list article .knowledge-local-label').textContent.includes('trình duyệt');
'@
  Open-Page 'knowledge.html' ('?q=' + [uri]::EscapeDataString('dongbo-test') + '&tags=' + [uri]::EscapeDataString('Chó'))
  $tagSync = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:1px;height:1px;position:absolute;left:-10000px';
const key = 'mypet_knowledge_posts';
const original = localStorage.getItem(key);
const initialUrl = location.href;
const initialCount = document.querySelector('#knowledge-result-count').textContent;
document.querySelector('#knowledge-tag-toggle').click();
const dog = [...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === 'Chó');
dog.focus();
let phase = 0, success = false;
const timeout = setTimeout(() => finish(false, 'storage event timeout'), 7000);
function finish(ok, reason) {
  clearTimeout(timeout);
  window.removeEventListener('storage', onStorage);
  frame.remove();
  done({ ok, reason });
}
function onStorage(event) {
  if (event.key !== key) return;
  if (phase === 1) {
    const newTag = [...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === 'Đồng bộ mới');
    const dogNow = [...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === 'Chó');
    success = location.href === initialUrl && document.querySelector('#knowledge-search-input').value === 'dongbo-test'
      && !!document.querySelector('[data-remove-selected-tag="Chó"]')
      && !!newTag && newTag.textContent.trim() === 'Đồng bộ mới'
      && !!dogNow && dogNow.textContent.trim() === 'Chó'
      && document.querySelectorAll('#knowledge-grid article').length === 1
      && document.activeElement === dogNow
      && [...document.querySelector('#knowledge-author').options].some(o => o.value === 'Tác giả đồng bộ');
    phase = 2;
    frame.contentWindow.localStorage.setItem(key, '{invalid json');
  } else if (phase === 2) {
    success = success && !document.querySelector('#knowledge-storage-error').hidden
      && document.querySelectorAll('#knowledge-grid article').length === 1 && location.href === initialUrl;
    phase = 3;
    frame.contentWindow.localStorage.setItem(key, original);
  } else if (phase === 3) {
    success = success && document.querySelector('#knowledge-storage-error').hidden
      && document.querySelector('#knowledge-result-count').textContent === initialCount && location.href === initialUrl;
    finish(success, success ? '' : 'filters, counts, focus or recovery did not match');
  }
}
window.addEventListener('storage', onStorage);
frame.onload = () => {
  const posts = JSON.parse(original);
  posts.unshift({ id:'local-sync-test', source:'local', title:'dongbo-test', desc:'Kiểm tra', content:'Nội dung',
    tags:['Chó', 'Đồng bộ mới'], tag:'Chó', author:'Tác giả đồng bộ', authorId:'sync-user',
    createdAt:'2026-12-16', minutes:1 });
  phase = 1;
  frame.contentWindow.localStorage.setItem(key, JSON.stringify(posts));
};
frame.src = 'knowledge-write.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $tagSync.ok) { throw "FAIL: Knowledge cross-tab updates: $($tagSync | ConvertTo-Json -Compress)" }
  Write-Output 'PASS: Knowledge: cross-tab tag updates preserve filters and recover from storage errors'
  Open-Page 'knowledge-write.html'
  Test-Page 'Knowledge: changed account cannot publish as original author' @'
const form = document.querySelector('#knowledge-write-form');
form.elements.title.value = 'Không được lưu';
form.elements.summary.value = 'Tóm tắt';
form.elements.content.value = 'Nội dung';
document.querySelector('[data-write-tag="Chó"]').click();
localStorage.setItem('mypet_session', JSON.stringify({ id: 'other-user', name: 'Người khác' }));
form.requestSubmit();
return !form.hidden && document.querySelector('#knowledge-write-error').textContent.includes('Tài khoản đã thay đổi')
  && JSON.parse(localStorage.getItem('mypet_knowledge_posts')).length === 1;
'@
  Test-Page 'Knowledge: prepare corrupt article storage' @'
localStorage.setItem('mypet_knowledge_posts', '{invalid json');
return true;
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: corrupt article storage is reported' @'
return !document.querySelector('#knowledge-storage-error').hidden
  && document.querySelectorAll('#knowledge-grid article').length === 19
  && localStorage.getItem('mypet_knowledge_posts') === '{invalid json';
'@
  Open-Page 'knowledge-detail.html' ("?id=" + [uri]::EscapeDataString($writtenPostId))
  Test-Page 'Knowledge: corrupt storage is not reported as missing article' @'
return !document.querySelector('#knowledge-storage-error').hidden
  && document.querySelector('#article-missing').hidden;
'@
  Open-Page 'knowledge-write.html'
  Test-Page 'Knowledge: corrupt data cannot be overwritten' @'
const form = document.querySelector('#knowledge-write-form');
form.elements.title.value = 'Không được lưu';
form.elements.summary.value = 'Tóm tắt';
form.elements.content.value = 'Nội dung';
document.querySelector('[data-write-tag="Chó"]').click();
form.requestSubmit();
return !form.hidden && document.querySelector('#knowledge-write-error').textContent.includes('Không thể đọc')
  && localStorage.getItem('mypet_knowledge_posts') === '{invalid json';
'@
  Test-Page 'Knowledge: prepare guest writer' @'
localStorage.removeItem('mypet_knowledge_posts');
localStorage.removeItem('mypet_session');
return true;
'@
  Open-Page 'knowledge-write.html'
  Test-Page 'Knowledge: guest must sign in to write' @'
return document.querySelector('#knowledge-write-form').hidden && !document.querySelector('#knowledge-write-login').hidden;
'@
  Test-Page 'Profile: prepare guest session' @'
localStorage.removeItem('mypet_session');
return true;
'@
  Open-Page 'pet-profile.html' '?pet=milo#p-vac'
  Test-Page 'Profile: guest redirect preserves return URL' @'
return location.pathname.endsWith('/login.html')
  && localStorage.getItem('mypet_return_url') === 'pet-profile.html?pet=milo#p-vac';
'@
} finally {
  if ($client) { $client.Close() }
  if ($browserId) { Stop-Process -Id $browserId -ErrorAction SilentlyContinue }
  elseif ($launcher -and -not $launcher.HasExited) { Stop-Process -Id $launcher.Id -ErrorAction SilentlyContinue }
  if ($launcher) { $launcher.WaitForExit(5000) | Out-Null }
  if (Test-Path -LiteralPath $profile) { Remove-Item -LiteralPath $profile -Recurse -Force }
}
