param(
  [string]$Firefox = 'C:\Program Files\Mozilla Firefox\firefox.exe'
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Firefox -PathType Leaf)) {
  throw "Firefox not found: $Firefox. Pass -Firefox with the executable path."
}

$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$profile = Join-Path ([System.IO.Path]::GetTempPath()) ("mypet-regression-" + [guid]::NewGuid().ToString('N'))
$launcher = $null
$browser = $null
$client = $null
$sessionStarted = $false
$profileCreated = $false
try {
  $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
  try {
    $listener.Start()
    $port = $listener.LocalEndpoint.Port
  } finally {
    $listener.Stop()
  }
  New-Item -ItemType Directory -Path $profile | Out-Null
  $profileCreated = $true
  $preferences = "user_pref(`"marionette.port`", $port);`nuser_pref(`"browser.shell.checkDefaultBrowser`", false);`n"
  [System.IO.File]::WriteAllText((Join-Path $profile 'user.js'), $preferences)

  $launcher = Start-Process -FilePath $Firefox -ArgumentList @('--headless', '--no-remote', '--marionette', '--profile', ('"' + $profile + '"')) -PassThru
  $startup = [Diagnostics.Stopwatch]::StartNew()
  while ($startup.Elapsed.TotalSeconds -lt 20) {
    if ($launcher.HasExited) { throw "Firefox exited before Marionette started (exit code $($launcher.ExitCode))." }
    try {
      $client = [System.Net.Sockets.TcpClient]::new('127.0.0.1', $port)
      break
    } catch {
      if ($_.Exception.GetBaseException() -isnot [System.Net.Sockets.SocketException]) { throw }
      Start-Sleep -Milliseconds 100
    }
  }
  if (-not $client) { throw "Firefox Marionette did not start on port $port within 20 seconds." }
  $stream = $client.GetStream()
  $stream.ReadTimeout = 30000
  function Read-Frame {
    $prefix = ''
    while (($byte = $stream.ReadByte()) -ne 58) {
      if ($byte -lt 0) { throw 'Firefox connection closed.' }
      if ($byte -lt 48 -or $byte -gt 57 -or $prefix.Length -ge 8) { throw 'Invalid Marionette frame length.' }
      $prefix += [char]$byte
    }
    if (-not $prefix -or [long]$prefix -gt 16777216) { throw 'Invalid or oversized Marionette frame.' }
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
    if ($response.Count -ne 4 -or $response[0] -ne 1 -or $response[1] -ne $script:commandId) {
      throw "Unexpected Marionette response to ${name}: $($response | ConvertTo-Json -Depth 8 -Compress)"
    }
    if ($response[2]) { throw "Marionette command ${name} failed: $($response[2] | ConvertTo-Json -Depth 8 -Compress)" }
    return $response[3]
  }
  function Open-Page($path, $query = '') {
    $uri = ([uri](Join-Path $root $path)).AbsoluteUri + $query
    $null = Send-Command 'WebDriver:Navigate' @{ url = $uri }
  }
  function Test-Page($name, $script) {
    $result = (Send-Command 'WebDriver:ExecuteScript' @{ script = $script; args = @() }).value
    if ($result -isnot [bool] -or -not $result) { throw "FAIL: $name ($($result | ConvertTo-Json -Depth 8 -Compress))" }
    Write-Output "PASS: $name"
  }
  function Wait-Until($description, [scriptblock]$condition) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    do {
      if (& $condition) { return }
      Start-Sleep -Milliseconds 100
    } while ($timer.Elapsed.TotalSeconds -lt 5)
    throw "FAIL: $description (timed out after 5 seconds)."
  }
  function Wait-Element($description, $selector) {
    $ready = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const selector = arguments[0], done = arguments[arguments.length - 1], start = Date.now();
function check() {
  if (document.querySelector(selector)) done(true);
  else if (Date.now() - start >= 5000) done(false);
  else setTimeout(check, 50);
}
check();
'@; args = @($selector) }).value
    if ($ready -isnot [bool] -or -not $ready) {
      throw "FAIL: $description (timed out waiting for $selector)."
    }
  }

  $null = Read-Frame
  $session = Send-Command 'WebDriver:NewSession' @{ capabilities = @{ alwaysMatch = @{} } }
  $sessionStarted = $true
  $browserId = [int]$session.capabilities.'moz:processID'
  $browserInfo = Get-CimInstance -ClassName Win32_Process -Filter "ProcessId = $browserId"
  if (-not $browserInfo -or $browserInfo.CommandLine.IndexOf($profile, [StringComparison]::OrdinalIgnoreCase) -lt 0) {
    throw 'Marionette connected to an unexpected Firefox process; refusing to run the tests.'
  }
  $browser = Get-Process -Id $browserId

  Open-Page 'index.html'
  Test-Page 'Homepage: restored hero and newest four articles' @'
const cards = [...document.querySelectorAll('#post-list article')];
return !!document.querySelector('#hero') && document.querySelector('#home-personal').hidden
  && document.querySelector('.header-link--account').getAttribute('href') === 'login.html'
  && cards.map(c => new URL(c.querySelector('.link-strong').href).searchParams.get('id')).join(',')
    === 'vaccin-nhac-lich,huuan-luyen-thu-cung,meo-uong-nuoc,chai-long';
'@
  Test-Page 'Homepage: no shortcut bar and transparent sample data' @'
const vetNote = document.querySelector('#vets').textContent;
const lostNote = document.querySelector('#lost .lost__intro').textContent;
return !document.querySelector('.quick-wrap')
  && !document.documentElement.classList.contains('home-fs')
  && vetNote.includes('chưa xác định vị trí hoặc khoảng cách')
  && lostNote.includes('dữ liệu minh họa') && !lostNote.includes('5 km');
'@
  $knowledgeImages = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const figures = [...document.querySelectorAll('#post-list .knowledge-image')];
const images = figures.map(figure => figure.querySelector('img'));
images.forEach(image => { image.loading = 'eager'; });
Promise.all(images.map(image => image.decode())).then(() => {
  const credits = figures.map(figure => figure.querySelector('figcaption').textContent).join(' ');
  const valid = images.length === 4 && images.every(image => image.naturalWidth > 0)
    && credits.includes('Rosentron') && credits.includes('CC BY-SA 4.0')
    && credits.includes('Shixart1985') && credits.includes('CC BY 2.0')
    && figures.every(figure => figure.querySelectorAll('figcaption a').length === 2);
  const frame = images[0].parentElement;
  images[0].dispatchEvent(new Event('error'));
  done({valid, fallback:!frame.querySelector('img') && frame.textContent.includes('Ảnh minh họa'),
    count:images.length, credits});
}).catch(error => done({error:String(error), count:images.length}));
'@; args = @() }).value
  if (-not $knowledgeImages.valid -or -not $knowledgeImages.fallback) {
    throw "FAIL: Homepage knowledge images, credits and fallback ($($knowledgeImages | ConvertTo-Json -Compress))"
  }
  Write-Output 'PASS: Homepage: knowledge images, credits and fallback'
  $homeMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const sizes = [[375, 667], [880, 800], [1440, 900]];
const results = [];
function checkNext() {
  if (!sizes.length) { done(results); return; }
  const [width, height] = sizes.shift();
  const frame = document.createElement('iframe');
  frame.style = `width:${width}px;height:${height}px;border:0;position:absolute;left:-10000px`;
  frame.onload = () => {
    const doc = frame.contentDocument;
    const hero = doc.querySelector('#hero').getBoundingClientRect();
    const actionsFit = [...doc.querySelectorAll('.hero__dot')].every(dot => {
      dot.click();
      const active = doc.querySelector('.hero__slide.is-active');
      return [...active.querySelectorAll('a')].every(link => {
        const box = link.getBoundingClientRect();
        return box.top >= hero.top && box.bottom <= hero.bottom && box.left >= hero.left && box.right <= hero.right;
      });
    });
    results.push({width, overflow:doc.documentElement.scrollWidth > width,
      headerScrolls:frame.contentWindow.getComputedStyle(doc.querySelector('.site-header')).position === 'static',
      headerHeight:doc.querySelector('.site-header').getBoundingClientRect().height,
      navFits:doc.querySelector('#nav-list').scrollWidth <= doc.querySelector('#nav-list').clientWidth,
      fullWidth:Math.abs(hero.left) < 1 && Math.abs(hero.right - doc.documentElement.clientWidth) < 1,
      flushWithHeader:Math.abs(hero.top - doc.querySelector('.site-header').getBoundingClientRect().bottom) < 1,
      heroHeight:hero.height, actionsFit});
    frame.remove();
    checkNext();
  };
  frame.src = 'index.html';
  document.body.appendChild(frame);
}
checkNext();
'@; args = @() }).value
  foreach ($size in $homeMobile) {
    if ($size.overflow -or -not $size.fullWidth -or -not $size.flushWithHeader -or $size.heroHeight -ne 440 -or -not $size.actionsFit -or
        ($size.width -le 900 -and -not $size.headerScrolls) -or
        ($size.width -eq 880 -and ($size.headerHeight -gt 300 -or -not $size.navFits))) {
      throw "FAIL: Homepage responsive layout: $($size | ConvertTo-Json -Compress)"
    }
  }
  Write-Output 'PASS: Homepage: full-width banner and responsive header'
  $homeTag = (Send-Command 'WebDriver:ExecuteScript' @{ script = "return document.querySelector('#post-list .post-tag').href;"; args = @() }).value
  Test-Page 'Homepage: article title links directly to the article' @'
const card = document.querySelector('#post-list article');
const link = card.querySelector('h3 a');
const valid = link && link.textContent === card.querySelector('h3').textContent
  && new URL(link.href).searchParams.get('id') === 'vaccin-nhac-lich'
  && !card.textContent.includes('Đọc tiếp');
if (valid) link.click();
return !!valid;
'@
  Wait-Until 'Homepage article title did not open the article' {
    (Send-Command 'WebDriver:ExecuteScript' @{ script = "return document.querySelector('#article-title')?.textContent.includes('vaccine cho chó') === true;"; args = @() }).value
  }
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
  Test-Page 'Knowledge: licensed sample images and credits appear in the list' @'
const figures = [...document.querySelectorAll('#knowledge-grid .knowledge-image')];
return figures.length === 19
  && new Set(figures.map(figure => figure.querySelector('img').getAttribute('src'))).size === 7
  && figures.every(figure => figure.querySelector('img') && figure.querySelectorAll('figcaption a').length === 2);
'@
  $allKnowledgeImages = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const images = [...document.querySelectorAll('#knowledge-grid .knowledge-image img')];
images.forEach(image => { image.loading = 'eager'; });
Promise.all(images.map(image => image.decode())).then(() => done(images.every(image => image.naturalWidth > 0))).catch(() => done(false));
'@; args = @() }).value
  if (-not $allKnowledgeImages) { throw 'FAIL: Knowledge animal image files load' }
  Write-Output 'PASS: Knowledge: all sample animal image files load'
  Test-Page 'Knowledge: article title links directly to the article' @'
const cards = [...document.querySelectorAll('#knowledge-grid article')];
const valid = cards.every(card => card.querySelector('h3 a.knowledge-title-link')
  && !card.textContent.includes('Đọc tiếp'));
if (valid) cards[0].querySelector('h3 a').click();
return valid;
'@
  Wait-Until 'Knowledge article title did not open the article' {
    (Send-Command 'WebDriver:ExecuteScript' @{ script = "return document.querySelector('#article-title')?.textContent.includes('vaccine cho chó') === true;"; args = @() }).value
  }
  Open-Page 'knowledge.html'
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
return ids.includes('cho-con-moi') && !ids.includes('meo-uong-nuoc')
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
  Test-Page 'Knowledge: curated summary identifies its original source' @'
const source = document.querySelector('.knowledge-article__sources a');
return document.querySelector('#article-meta').textContent.includes('Ngày bài mẫu')
  && document.querySelector('.knowledge-article__sources').textContent.includes('không thay thế tư vấn')
  && source.href === 'https://www.vet.cornell.edu/departments-centers-and-institutes/cornell-feline-health-center/health-information/feline-health-topics/hydration'
  && source.target === '_blank' && source.rel.includes('noopener') && source.rel.includes('noreferrer');
'@
  Open-Page 'knowledge-detail.html' '?id=vaccin-nhac-lich'
  Test-Page 'Knowledge: vaccination summary links to AAHA guidelines' @'
const source = document.querySelector('.knowledge-article__sources a');
return source.href === 'https://www.aaha.org/resources/2022-aaha-canine-vaccination-guidelines/'
  && document.querySelector('#article-body').textContent.includes('Việt Nam');
'@
  Open-Page 'knowledge-detail.html' '?id=khai-bao-thu-cung'
  Test-Page 'Knowledge: declaration guide matches its title' @'
const text = document.querySelector('#article-body').textContent;
return text.includes('UBND xã, phường') && text.includes('giấy xác nhận')
  && text.includes('không thay thế thủ tục khai báo') && !text.includes('phần thưởng phù hợp');
'@
  Open-Page 'knowledge-detail.html' '?id=petid-la-gi'
  Test-Page 'Knowledge: unfinished articles do not display unrelated text' @'
const text = document.querySelector('#article-body').textContent;
return text.includes('chưa có nội dung chi tiết') && !text.includes('phần thưởng phù hợp');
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
  Wait-Until 'Demo login did not open the profile' {
    (Send-Command 'WebDriver:GetCurrentURL' @{}).value -match 'account-profile\.html'
  }
  Wait-Until 'Demo profile did not finish loading' {
    (Send-Command 'WebDriver:ExecuteScript' @{ script = "return !!document.querySelector('#account-profile-form') && document.querySelectorAll('#pet-grid article').length === 10;"; args = @() }).value
  }
  Test-Page 'Profile: demo account and 10 pets' @'
return JSON.parse(localStorage.getItem('mypet_session')).id === 'u1'
  && document.querySelectorAll('#pet-grid article').length === 10
  && document.querySelectorAll('#pet-grid .petc__img img').length === 10
  && document.querySelector('#account-pet-count').textContent.trim() === '10';
'@
  $petPhotosMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const pages = ['account-profile.html#pets', 'pet-profile.html?pet=milo'];
const frames = [];
const timer = setTimeout(() => { frames.forEach(frame => frame.remove()); done(false); }, 7000);
Promise.all(pages.map(src => new Promise(resolve => {
  const frame = document.createElement('iframe');
  frames.push(frame);
  frame.style = 'width:375px;height:800px;border:0;position:absolute;left:-10000px';
  frame.onload = () => {
    const doc = frame.contentDocument;
    const credit = doc.querySelector('.pet-photo-credit');
    const image = doc.querySelector('.petc__img img, .pet-head__photo img');
    resolve(doc.documentElement.scrollWidth <= frame.contentWindow.innerWidth && !!image && !!credit
      && credit.getBoundingClientRect().right <= credit.parentElement.getBoundingClientRect().right);
  };
  frame.src = src;
  document.body.appendChild(frame);
}))).then(results => {
  clearTimeout(timer);
  frames.forEach(frame => frame.remove());
  done(results.every(Boolean));
});
'@; args = @() }).value
  if (-not $petPhotosMobile) { throw 'FAIL: Profile demo photo layouts at 375px' }
  Write-Output 'PASS: Profile: demo photo layouts fit mobile'
  $homePersonal = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const keys = ['mypet_pets_u1', 'mypet_settings_u1', 'mypet_session'];
const backup = keys.map(key => localStorage.getItem(key));
const pets = JSON.stringify([{id:'cat&dog', name:'<Tên thử>'}, {id:'other', name:'Bé thứ hai'}]);
const settings = JSON.stringify({version:1, loginDestination:'profile', knowledgeSort:'newest', preferredPet:'cat&dog'});
localStorage.setItem(keys[0], pets);
localStorage.setItem(keys[1], settings);
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:667px;border:0;position:absolute;left:-10000px';
frame.onload = () => {
  const child = frame.contentWindow, doc = frame.contentDocument, storage = child.localStorage;
  const section = doc.querySelector('#home-personal');
  const petsText = doc.querySelector('#home-personal-pets');
  const preferred = doc.querySelector('#home-personal-preferred');
  const link = doc.querySelector('#home-personal-preferred-link');
  const update = key => child.dispatchEvent(new child.StorageEvent('storage', {key}));
  const initial = !section.hidden && petsText.textContent.includes('2 hồ sơ')
    && preferred.textContent === '<Tên thử>' && !preferred.querySelector('img')
    && new URL(link.href).searchParams.get('pet') === 'cat&dog'
    && storage.getItem(keys[0]) === pets && storage.getItem(keys[1]) === settings
    && doc.documentElement.scrollWidth <= child.innerWidth;
  storage.setItem(keys[1], '{invalid'); update(keys[1]);
  const badSettings = preferred.getAttribute('role') === 'alert' && petsText.textContent.includes('2 hồ sơ')
    && storage.getItem(keys[1]) === '{invalid';
  storage.setItem(keys[1], settings);
  storage.setItem(keys[0], '{invalid'); update(keys[0]);
  const badPets = petsText.getAttribute('role') === 'alert' && storage.getItem(keys[0]) === '{invalid';
  storage.setItem(keys[0], pets);
  storage.setItem(keys[1], JSON.stringify({version:1, loginDestination:'profile', knowledgeSort:'newest', preferredPet:'removed'}));
  update(keys[1]);
  const removed = preferred.textContent.includes('không còn') && link.getAttribute('href') === 'account-settings.html';
  storage.setItem(keys[0], '[]');
  storage.setItem(keys[1], JSON.stringify({version:1, loginDestination:'profile', knowledgeSort:'newest', preferredPet:''}));
  update(keys[0]);
  const empty = petsText.textContent.includes('chưa có') && preferred.textContent.includes('chưa chọn')
    && link.getAttribute('href') === 'account-settings.html';
  storage.setItem(keys[2], JSON.stringify({id:'u2', name:'Khác'})); update(keys[2]);
  const switched = doc.querySelector('#home-personal-content').hidden
    && doc.querySelector('#home-personal-session-error').textContent.includes('Tài khoản đã thay đổi');
  keys.forEach((key, index) => backup[index] === null ? storage.removeItem(key) : storage.setItem(key, backup[index]));
  frame.remove();
  done(initial && badSettings && badPets && removed && empty && switched);
};
frame.src = 'index.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $homePersonal) { throw 'FAIL: Homepage account overview' }
  Write-Output 'PASS: Homepage: account overview handles saved data, errors, empty pets and session changes'
  $logoutMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:667px;border:0;position:absolute;left:-10000px';
frame.onload = () => {
  const doc = frame.contentDocument;
  const trigger = doc.querySelector('.header-link--account');
  trigger.click();
  const menu = doc.querySelector('#account-menu');
  const button = doc.querySelector('.header-link--logout');
  const style = frame.contentWindow.getComputedStyle(button);
  const label = button.querySelector('span');
  const rect = menu.getBoundingClientRect();
  const result = trigger.tagName === 'BUTTON' && trigger.getAttribute('aria-expanded') === 'true'
    && frame.contentWindow.getComputedStyle(trigger.querySelector('.account-text')).display !== 'none'
    && !menu.hidden && rect.left >= 0 && rect.right <= frame.contentWindow.innerWidth
    && frame.contentWindow.getComputedStyle(label).display !== 'none'
    && label.textContent === 'Đăng xuất'
    && button.querySelector('use').getAttribute('href') === '#i-logout'
    && button.getBoundingClientRect().height >= 44
    && style.backgroundColor !== frame.contentWindow.getComputedStyle(doc.querySelector('.header-link--account')).backgroundColor
    && doc.documentElement.scrollWidth <= frame.contentWindow.innerWidth;
  frame.remove();
  done(result);
};
frame.src = 'index.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $logoutMobile) { throw 'FAIL: Logout button on mobile' }
  Write-Output 'PASS: Account menu: labeled and fits on mobile'
  Test-Page 'Account menu: actions, dismissal, and failed logout' @'
const trigger = document.querySelector('.header-link--account');
const menu = document.querySelector('#account-menu');
trigger.click();
const opened = !menu.hidden && trigger.getAttribute('aria-expanded') === 'true'
  && menu.querySelector('a[href="account-profile.html"]')
  && menu.querySelector('a[href="account-settings.html"]');
document.dispatchEvent(new KeyboardEvent('keydown', {key:'Escape', bubbles:true}));
const escaped = menu.hidden && trigger.getAttribute('aria-expanded') === 'false' && document.activeElement === trigger;
trigger.click();
document.body.click();
const outside = menu.hidden && trigger.getAttribute('aria-expanded') === 'false';
trigger.click();
const original = Storage.prototype.removeItem;
Storage.prototype.removeItem = function(key) { if (key === 'mypet_session') throw new Error('test failure'); return original.call(this, key); };
try { menu.querySelector('.header-link--logout').click(); } finally { Storage.prototype.removeItem = original; }
const failure = localStorage.getItem('mypet_session') !== null
  && document.querySelector('#toast').textContent.includes('Không thể đăng xuất');
trigger.click();
return !!opened && escaped && outside && failure;
'@
  $logoutSuccess = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:1px;height:1px;position:absolute;left:-10000px';
frame.onload = () => {
  const session = localStorage.getItem('mypet_session');
  frame.contentDocument.querySelector('.header-link--account').click();
  frame.contentDocument.querySelector('.header-link--logout').click();
  const cleared = localStorage.getItem('mypet_session') === null;
  localStorage.setItem('mypet_session', session);
  frame.remove();
  done(cleared);
};
frame.src = 'index.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $logoutSuccess) { throw 'FAIL: Account menu logout does not clear session' }
  Write-Output 'PASS: Account menu: logout clears the demo session'
  Test-Page 'Account: invalid fields show accessible inline errors' @'
const form = document.querySelector('#account-profile-form');
const original = { name: form.elements.name.value, email: form.elements.email.value, dob: form.elements.dob.value };
const users = localStorage.getItem('mypet_users');
form.elements.name.value = '   ';
form.elements.email.value = 'invalid-email';
form.elements.dob.value = '9999-12-31';
form.requestSubmit();
const marked = ['name', 'email', 'dob'].every(name => form.elements[name].getAttribute('aria-invalid') === 'true'
  && document.querySelector(`#account-${name}-error`).textContent.trim());
const focused = document.activeElement === form.elements.name;
for (const name of Object.keys(original)) {
  form.elements[name].value = original[name];
  form.elements[name].dispatchEvent(new Event('input', { bubbles: true }));
}
return marked && focused && localStorage.getItem('mypet_users') === users
  && ['name', 'email', 'dob'].every(name => form.elements[name].getAttribute('aria-invalid') === 'false');
'@
  Test-Page 'Account: save profile and preserve session and account data' @'
const form = document.querySelector('#account-profile-form');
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
  Test-Page 'Settings: prepare existing version without preferred pet' @'
localStorage.setItem('mypet_settings_u1', JSON.stringify({ version: 1, loginDestination: 'profile', knowledgeSort: 'newest' }));
return true;
'@
  Open-Page 'account-settings.html'
  Test-Page 'Settings: save preferences per account' @'
const form = document.querySelector('#account-settings-form');
const migrated = form.elements.preferredPet.value === ''
  && ['homeProfilePromo', 'homeCommunity', 'homeKnowledge'].every(name => form.elements[name].checked)
  && [...document.querySelectorAll('#settings-home-order [data-home-order]')].map(item => item.dataset.homeOrder).join(',')
    === 'homeProfilePromo,homeCommunity,homeKnowledge';
form.elements.loginDestination.value = 'knowledge';
form.elements.knowledgeSort.value = 'oldest';
form.elements.preferredPet.value = 'luna';
form.requestSubmit();
const settings = JSON.parse(localStorage.getItem('mypet_settings_u1'));
return migrated && settings.version === 1 && settings.loginDestination === 'knowledge' && settings.knowledgeSort === 'oldest' && settings.preferredPet === 'luna'
  && document.querySelector('#account-settings-message').textContent.includes('Đã lưu');
'@
  Test-Page 'Settings: search matches groups and Vietnamese text without accents' @'
const search = document.querySelector('#settings-search');
const update = value => { search.value = value; search.dispatchEvent(new Event('input', { bubbles: true })); };
const visibleFields = () => [...document.querySelectorAll('.account-settings__field')].filter(field => !field.closest('[hidden]'));
update('LOC kien thuc');
const filtered = visibleFields().map(field => field.htmlFor).join(',') === 'settings-remember-filters'
  && document.querySelector('#settings-search-status').textContent.includes('1 cài đặt');
update('tro nang');
const groupMatch = visibleFields().map(field => field.htmlFor).join(',')
  === 'settings-theme,settings-text-size,settings-density,settings-motion';
update('cu nhat');
const optionMatch = visibleFields().map(field => field.htmlFor).join(',') === 'settings-sort';
update('khong tim thay 123');
const empty = visibleFields().length === 0
  && document.querySelector('#settings-search-status').textContent.includes('Không tìm thấy');
update('');
return filtered && groupMatch && optionMatch && empty && visibleFields().length === 12
  && document.querySelector('#settings-search-status').textContent === '';
'@
  Test-Page 'Settings: display preferences preserve defaults and apply on save' @'
const form = document.querySelector('#account-settings-form');
const root = document.documentElement;
const field = document.querySelector('label[for="settings-motion"]');
const originalSize = parseFloat(getComputedStyle(field).fontSize);
const originalMargin = parseFloat(getComputedStyle(field).marginTop);
const defaults = root.dataset.settingsTheme === 'light' && root.dataset.settingsTextSize === 'normal'
  && root.dataset.settingsDensity === 'comfortable';
form.elements.settingsTheme.value = 'dark';
form.elements.settingsTextSize.value = 'large';
form.elements.settingsDensity.value = 'compact';
const unchanged = root.dataset.settingsTheme === 'light';
form.requestSubmit();
const stored = JSON.parse(localStorage.getItem('mypet_settings_u1'));
return defaults && unchanged && stored.settingsTheme === 'dark' && stored.settingsTextSize === 'large'
  && stored.settingsDensity === 'compact' && root.dataset.settingsTheme === 'dark'
  && parseFloat(getComputedStyle(field).fontSize) >= originalSize * 1.24
  && parseFloat(getComputedStyle(field).marginTop) < originalMargin;
'@
  $displayMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1], frames = [];
const timer = setTimeout(() => { frames.forEach(frame => frame.remove()); done(false); }, 7000);
function frameFor(src) {
  return new Promise(resolve => {
    const frame = document.createElement('iframe');
    frames.push(frame);
    frame.style = 'width:375px;height:800px;border:0;position:absolute;left:-10000px';
    frame.onload = () => resolve(frame);
    frame.src = src;
    document.body.appendChild(frame);
  });
}
function contrast(foreground, background) {
  const luminance = color => {
    const channels = color.match(/\d+/g).slice(0, 3).map(Number).map(n => {
      const v = n / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  };
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
Promise.all([frameFor('account-settings.html'), frameFor('index.html')]).then(([settings, home]) => {
  const doc = settings.contentDocument, win = settings.contentWindow, root = doc.documentElement;
  const panel = doc.querySelector('.account-settings__panel');
  const label = doc.querySelector('label[for="settings-theme"]');
  const select = doc.querySelector('#settings-theme');
  const search = doc.querySelector('#settings-search');
  search.value = 'tro nang';
  search.dispatchEvent(new Event('input', { bubbles: true }));
  const status = doc.querySelector('#settings-search-status');
  const panelStyle = win.getComputedStyle(panel), labelStyle = win.getComputedStyle(label), selectStyle = win.getComputedStyle(select);
  const ok = root.dataset.settingsTheme === 'dark' && root.dataset.settingsTextSize === 'large'
    && root.dataset.settingsDensity === 'compact' && !home.contentDocument.documentElement.hasAttribute('data-settings-theme')
    && root.scrollWidth <= win.innerWidth && select.getBoundingClientRect().height >= 44
    && contrast(labelStyle.color, panelStyle.backgroundColor) >= 4.5
    && contrast(win.getComputedStyle(status).color, panelStyle.backgroundColor) >= 4.5
    && contrast(selectStyle.color, selectStyle.backgroundColor) >= 4.5;
  clearTimeout(timer);
  frames.forEach(frame => frame.remove());
  done(ok);
});
'@; args = @() }).value
  if (-not $displayMobile) { throw 'FAIL: Settings display preferences on mobile' }
  Write-Output 'PASS: Settings: display preferences persist, fit mobile and retain contrast'
  Test-Page 'Settings: restore display defaults' @'
const form = document.querySelector('#account-settings-form');
form.elements.settingsTheme.value = 'light';
form.elements.settingsTextSize.value = 'normal';
form.elements.settingsDensity.value = 'comfortable';
form.requestSubmit();
return document.documentElement.dataset.settingsTheme === 'light'
  && document.documentElement.dataset.settingsTextSize === 'normal';
'@
  Test-Page 'Settings: save homepage sections per account' @'
const form = document.querySelector('#account-settings-form');
['homeProfilePromo', 'homeCommunity', 'homeKnowledge'].forEach(name => { form.elements[name].checked = false; });
form.requestSubmit();
const settings = JSON.parse(localStorage.getItem('mypet_settings_u1'));
return ['homeProfilePromo', 'homeCommunity', 'homeKnowledge'].every(name => settings[name] === false)
  && document.querySelector('#account-settings-message').textContent.includes('Đã lưu');
'@
  foreach ($pointerType in @('mouse', 'touch')) {
    $points = (Send-Command 'WebDriver:ExecuteScript' @{ script = @'
const list = document.querySelector('#settings-home-order');
list.scrollIntoView({block:'center'});
const items = [...list.children];
const from = items[0].querySelector('.home-order__handle').getBoundingClientRect();
const to = items[2].getBoundingClientRect();
return {x:Math.round(from.left + from.width / 2), y:Math.round(from.top + from.height / 2),
  targetY:Math.round(to.bottom - 5)};
'@; args = @() }).value
    $null = Send-Command 'WebDriver:PerformActions' @{ actions = @(@{
      type = 'pointer'; id = "order-$pointerType"; parameters = @{ pointerType = $pointerType }
      actions = @(
        @{ type = 'pointerMove'; duration = 0; x = $points.x; y = $points.y; origin = 'viewport' },
        @{ type = 'pointerDown'; button = 0 },
        @{ type = 'pointerMove'; duration = 400; x = $points.x; y = $points.targetY; origin = 'viewport' },
        @{ type = 'pointerUp'; button = 0 }
      )
    }) }
    Test-Page "Settings: $pointerType drag reorders sections" @'
const list = document.querySelector('#settings-home-order');
const moved = list.lastElementChild;
const ok = [...list.children].map(item => item.dataset.homeOrder).join(',')
    === 'homeCommunity,homeKnowledge,homeProfilePromo'
  && moved.querySelector('[data-move="down"]').disabled
  && document.querySelector('#settings-home-order-status').textContent.includes('vị trí 3 trên 3')
  && !window.dispatchEvent(new Event('beforeunload', {cancelable:true}));
document.querySelector('#account-settings-form').requestSubmit();
const saved = JSON.parse(localStorage.getItem('mypet_settings_u1')).homeSectionOrder.join(',')
  === 'homeCommunity,homeKnowledge,homeProfilePromo';
moved.querySelector('[data-move="up"]').click();
moved.querySelector('[data-move="up"]').click();
document.querySelector('#account-settings-form').requestSubmit();
return ok && saved;
'@
  }
  Test-Page 'Settings: reorder homepage sections while preserving visibility' @'
const list = document.querySelector('#settings-home-order');
const form = document.querySelector('#account-settings-form');
const item = list.querySelector('[data-home-order="homeKnowledge"]');
item.querySelector('[data-move="up"]').click();
item.querySelector('[data-move="up"]').click();
const ordered = [...list.children].map(element => element.dataset.homeOrder).join(',');
const pending = ordered === 'homeKnowledge,homeProfilePromo,homeCommunity'
  && item.querySelector('[data-move="up"]').disabled
  && document.activeElement === item.querySelector('[data-move="down"]')
  && !window.dispatchEvent(new Event('beforeunload', {cancelable:true}));
form.requestSubmit();
const saved = JSON.parse(localStorage.getItem('mypet_settings_u1'));
return pending && saved.homeSectionOrder.join(',') === ordered
  && !saved.homeKnowledge && !saved.homeProfilePromo && !saved.homeCommunity;
'@
  $homeSections = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:667px;border:0;position:absolute;left:-10000px';
const timer = setTimeout(() => { frame.remove(); done(false); }, 7000);
frame.onload = () => {
  const child = frame.contentWindow, doc = frame.contentDocument, storage = child.localStorage;
  const sections = [...doc.querySelectorAll('[data-home-section]')];
  const initial = sections.length === 3 && sections.every(section => section.hidden)
    && sections.map(section => section.dataset.homeSection).join(',') === 'homeKnowledge,homeProfilePromo,homeCommunity'
    && !doc.querySelector('#lost').hidden && !doc.querySelector('.quick-wrap')
    && !doc.querySelector('.hero').hidden;
  const savedSettings = storage.getItem('mypet_settings_u1');
  let phase = 1, synced = false;
  child.addEventListener('storage', event => {
    if (event.key !== 'mypet_settings_u1') return;
    if (phase === 1) {
      synced = !doc.querySelector('[data-home-section="homeCommunity"]').hidden
        && doc.querySelector('[data-home-section="homeProfilePromo"]').hidden;
      phase = 2;
      localStorage.setItem('mypet_settings_u1', savedSettings);
    } else if (phase === 2) {
      phase = 3;
      synced = synced && sections.every(section => section.hidden);
      const link = doc.createElement('a');
      link.href = '#blog';
      doc.body.appendChild(link);
      link.click();
      link.remove();
    }
  });
  child.addEventListener('hashchange', () => {
    const blog = doc.querySelector('#blog');
    const deepLink = !blog.hidden && sections.filter(section => section !== blog).every(section => section.hidden);
    storage.setItem('mypet_settings_u1', '{invalid');
    child.dispatchEvent(new child.StorageEvent('storage', {key:'mypet_settings_u1'}));
    const corrupt = !doc.querySelector('#home-preferences-error').hidden
      && storage.getItem('mypet_settings_u1') === '{invalid' && doc.querySelector('[data-home-section="homeProfilePromo"]').hidden;
    storage.setItem('mypet_settings_u1', savedSettings);
    child.dispatchEvent(new child.StorageEvent('storage', {key:'mypet_settings_u1'}));
    const recovered = doc.querySelector('#home-preferences-error').hidden && !blog.hidden;
    const invalidOrder = JSON.parse(savedSettings);
    invalidOrder.homeSectionOrder = ['homeKnowledge', 'homeKnowledge', 'homeCommunity'];
    storage.setItem('mypet_settings_u1', JSON.stringify(invalidOrder));
    child.dispatchEvent(new child.StorageEvent('storage', {key:'mypet_settings_u1'}));
    const rejectedOrder = !doc.querySelector('#home-preferences-error').hidden
      && storage.getItem('mypet_settings_u1') === JSON.stringify(invalidOrder);
    storage.setItem('mypet_settings_u1', savedSettings);
    child.dispatchEvent(new child.StorageEvent('storage', {key:'mypet_settings_u1'}));
    const session = storage.getItem('mypet_session');
    const otherSettings = storage.getItem('mypet_settings_u2');
    storage.setItem('mypet_settings_u2', JSON.stringify({version:1, loginDestination:'profile', knowledgeSort:'newest'}));
    storage.setItem('mypet_session', JSON.stringify({id:'u2', name:'Khác'}));
    child.dispatchEvent(new child.StorageEvent('storage', {key:'mypet_session'}));
    const isolated = sections.every(section => !section.hidden)
      && [...doc.querySelectorAll('[data-home-section]')].map(section => section.dataset.homeSection).join(',')
        === 'homeProfilePromo,homeCommunity,homeKnowledge';
    storage.setItem('mypet_session', session);
    if (otherSettings === null) storage.removeItem('mypet_settings_u2');
    else storage.setItem('mypet_settings_u2', otherSettings);
    clearTimeout(timer);
    frame.remove();
    done(initial && synced && deepLink && corrupt && recovered && rejectedOrder && isolated);
  }, {once:true});
  const changed = JSON.parse(savedSettings);
  changed.homeCommunity = true;
  localStorage.setItem('mypet_settings_u1', JSON.stringify(changed));
};
frame.src = 'index.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $homeSections) { throw 'FAIL: Homepage section preferences and deep link' }
  Write-Output 'PASS: Homepage: section preferences, deep link, errors and account isolation'
  Test-Page 'Settings: restore visible homepage sections' @'
const form = document.querySelector('#account-settings-form');
document.querySelector('#settings-defaults').click();
const pending = ['homeProfilePromo', 'homeCommunity', 'homeKnowledge'].every(name => form.elements[name].checked)
  && JSON.parse(localStorage.getItem('mypet_settings_u1')).homeKnowledge === false
  && [...document.querySelectorAll('#settings-home-order [data-home-order]')].map(item => item.dataset.homeOrder).join(',')
    === 'homeProfilePromo,homeCommunity,homeKnowledge';
form.elements.loginDestination.value = 'knowledge';
form.elements.knowledgeSort.value = 'oldest';
form.elements.preferredPet.value = 'luna';
form.requestSubmit();
return pending && JSON.parse(localStorage.getItem('mypet_settings_u1')).homeKnowledge === true;
'@
  Test-Page 'Settings: filtering preserves unsaved fields and saving includes hidden values' @'
const form = document.querySelector('#account-settings-form');
const search = document.querySelector('#settings-search');
form.elements.knowledgeSort.value = 'newest';
search.value = 'thu cung';
search.dispatchEvent(new Event('input', { bubbles: true }));
const retained = form.elements.knowledgeSort.closest('[hidden]') && form.elements.knowledgeSort.value === 'newest'
  && !window.dispatchEvent(new Event('beforeunload', { cancelable: true }));
form.requestSubmit();
const saved = JSON.parse(localStorage.getItem('mypet_settings_u1')).knowledgeSort === 'newest';
form.elements.knowledgeSort.value = 'oldest';
form.requestSubmit();
search.value = '';
search.dispatchEvent(new Event('input', { bubbles: true }));
return !!retained && saved && form.elements.knowledgeSort.value === 'oldest';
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
  && form.elements.preferredPet.value === ''
  && localStorage.getItem('mypet_settings_u1') === before;
form.elements.loginDestination.value = 'knowledge';
form.elements.knowledgeSort.value = 'oldest';
form.elements.preferredPet.value = 'luna';
return ok;
'@
  $settingsMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:800px;border:0;position:absolute;left:-10000px';
frame.onload = () => {
  const doc = frame.contentDocument;
  const result = { width: frame.contentWindow.innerWidth, scrollWidth: doc.documentElement.scrollWidth,
    selectHeight: doc.querySelector('#settings-destination').getBoundingClientRect().height,
    searchHeight: doc.querySelector('#settings-search').getBoundingClientRect().height,
    orderButtonsFit: [...doc.querySelectorAll('#settings-home-order button')].every(button =>
      button.getBoundingClientRect().height >= 44 && button.getBoundingClientRect().width >= 44 && button.getAttribute('aria-label')) };
  frame.remove();
  done(result);
};
frame.src = 'account-settings.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if ($settingsMobile.width -ne 375 -or $settingsMobile.scrollWidth -gt $settingsMobile.width -or $settingsMobile.selectHeight -lt 44 -or $settingsMobile.searchHeight -lt 44 -or -not $settingsMobile.orderButtonsFit) {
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
const defaults = form.elements.loginDestination.value === 'profile' && form.elements.knowledgeSort.value === 'newest'
  && form.elements.preferredPet.value === '';
form.elements.loginDestination.value = 'pets';
form.requestSubmit();
const isolated = JSON.parse(localStorage.getItem('mypet_settings_u2')).loginDestination === 'pets'
  && JSON.parse(localStorage.getItem('mypet_settings_u1')).loginDestination === 'knowledge';
localStorage.removeItem('mypet_settings_u2');
localStorage.setItem('mypet_session', localStorage.getItem('mypet_test_settings_session'));
localStorage.removeItem('mypet_test_settings_session');
return defaults && isolated;
'@
  Open-Page 'vet-booking.html'
  Test-Page 'Settings: preferred pet is selected and can be changed' @'
const form = document.querySelector('#booking-form');
const selected = form.elements.pet.value === 'luna'
  && [...document.querySelectorAll('#vb-pets input')].some(input => input.value === 'luna');
const mochi = [...document.querySelectorAll('#vb-pets input')].find(input => input.value === 'mochi');
mochi.click();
return selected && form.elements.pet.value === 'mochi'
  && document.querySelector('#pv-pet').textContent.includes('Mochi');
'@
  Open-Page 'vet-booking.html' '?pet=mochi'
  Test-Page 'Settings: explicit pet link overrides preference' @'
return document.querySelector('#booking-form').elements.pet.value === 'mochi';
'@
  Open-Page 'vet-booking.html' '?pet=missing'
  Test-Page 'Settings: invalid pet link does not select preference' @'
return !document.querySelector('#booking-form').elements.pet.value;
'@
  Test-Page 'Settings: prepare removed preferred pet' @'
const raw = localStorage.getItem('mypet_pets_u1');
localStorage.setItem('mypet_test_preferred_pets', raw);
localStorage.setItem('mypet_pets_u1', JSON.stringify(JSON.parse(raw).filter(p => p.id !== 'luna')));
return true;
'@
  Open-Page 'vet-booking.html'
  Test-Page 'Settings: removed preferred pet is not selected' @'
return !document.querySelector('#booking-form').elements.pet.value
  && ![...document.querySelectorAll('#vb-pets input')].some(input => input.value === 'luna');
'@
  Open-Page 'account-settings.html'
  Test-Page 'Settings: removed preferred pet requires a new choice' @'
const before = localStorage.getItem('mypet_settings_u1');
const form = document.querySelector('#account-settings-form');
const search = document.querySelector('#settings-search');
search.value = 'kien thuc';
search.dispatchEvent(new Event('input', { bubbles: true }));
form.requestSubmit();
const blocked = localStorage.getItem('mypet_settings_u1') === before
  && document.querySelector('#account-settings-message').textContent.includes('không còn')
  && !search.value && !form.elements.preferredPet.closest('[hidden]') && document.activeElement === form.elements.preferredPet;
localStorage.setItem('mypet_pets_u1', localStorage.getItem('mypet_test_preferred_pets'));
localStorage.removeItem('mypet_test_preferred_pets');
return blocked;
'@
  Test-Page 'Settings: prepare account without pets' @'
localStorage.setItem('mypet_test_preferred_pets', localStorage.getItem('mypet_pets_u1'));
localStorage.setItem('mypet_pets_u1', '[]');
return true;
'@
  Open-Page 'vet-booking.html'
  Test-Page 'Settings: empty pet list requires explicit selection' @'
const radios = [...document.querySelectorAll('#vb-pets input[name="pet"]')];
const empty = radios.length === 1 && radios[0].value === 'new' && !radios[0].checked;
radios[0].click();
const selectable = radios[0].checked && !document.querySelector('#vb-new-pet').hidden;
localStorage.setItem('mypet_pets_u1', localStorage.getItem('mypet_test_preferred_pets'));
localStorage.removeItem('mypet_test_preferred_pets');
return empty && selectable;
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
  Open-Page 'account-settings.html'
  Test-Page 'Settings: enable remembered filters' @'
const form = document.querySelector('#account-settings-form');
form.elements.rememberKnowledgeFilters.checked = true;
form.requestSubmit();
return JSON.parse(localStorage.getItem('mypet_settings_u1')).rememberKnowledgeFilters === true
  && document.querySelector('#account-settings-message').textContent.includes('Đã lưu');
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: store filters without the search query' @'
document.querySelector('#knowledge-tag-toggle').click();
const pick = tag => [...document.querySelectorAll('#knowledge-chips [data-tag]')].find(button => button.dataset.tag === tag).click();
pick('Chó'); pick('Mèo');
const mode = document.querySelector('#knowledge-tag-mode');
mode.value = 'AND'; mode.dispatchEvent(new Event('change', { bubbles: true }));
const search = document.querySelector('#knowledge-search-input');
search.value = 'bí mật tìm kiếm'; search.dispatchEvent(new Event('input', { bubbles: true }));
const raw = localStorage.getItem('mypet_knowledge_filters_u1');
const saved = JSON.parse(raw);
return saved.tags.join(',') === 'Chó,Mèo' && saved.tagMode === 'AND'
  && !raw.includes('bí mật') && !Object.hasOwn(saved, 'q');
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: restore remembered filters without the query' @'
return document.querySelector('#knowledge-search-input').value === ''
  && document.querySelector('#knowledge-tag-mode').value === 'AND'
  && !!document.querySelector('[data-remove-selected-tag="Chó"]')
  && !!document.querySelector('[data-remove-selected-tag="Mèo"]');
'@
  Test-Page 'Knowledge: clear remembered filters' @'
document.querySelector('#knowledge-clear-all').click();
return document.querySelectorAll('[data-remove-selected-tag]').length === 0;
'@
  $null = Send-Command 'WebDriver:Back' @{}
  Test-Page 'Knowledge: back restores the original remembered filters' @'
return !!document.querySelector('[data-remove-selected-tag="Chó"]')
  && !!document.querySelector('[data-remove-selected-tag="Mèo"]');
'@
  $null = Send-Command 'WebDriver:Forward' @{}
  Test-Page 'Knowledge: forward preserves cleared filters' @'
const cleared = document.querySelectorAll('[data-remove-selected-tag]').length === 0;
localStorage.setItem('mypet_knowledge_filters_u1', JSON.stringify({ version:1, tags:['Chó','Mèo'],
  tagMode:'AND', time:'all', from:'', to:'', author:'', scope:'all', sort:'oldest' }));
return cleared;
'@
  Open-Page 'knowledge.html' ('?tags=' + [uri]::EscapeDataString('Thú y'))
  Test-Page 'Knowledge: explicit URL takes precedence over remembered filters' @'
return !!document.querySelector('[data-remove-selected-tag="Thú y"]')
  && !document.querySelector('[data-remove-selected-tag="Chó"]')
  && JSON.parse(localStorage.getItem('mypet_knowledge_filters_u1')).tags.join(',') === 'Chó,Mèo';
'@
  Test-Page 'Knowledge: storage failure preserves remembered filters' @'
const original = localStorage.getItem('mypet_knowledge_filters_u1');
const script = document.createElement('script');
script.textContent = `
  window.testFilterSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_knowledge_filters_u1') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testFilterSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#knowledge-tag-toggle').click();
[...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === 'Chó').click();
const ok = localStorage.getItem('mypet_knowledge_filters_u1') === original
  && !document.querySelector('#knowledge-filter-storage-error').hidden
  && !!document.querySelector('[data-remove-selected-tag="Chó"]');
Storage.prototype.setItem = window.testFilterSetItem;
return ok;
'@
  Open-Page 'knowledge.html' ('?tags=' + [uri]::EscapeDataString('Thú y'))
  Test-Page 'Knowledge: concurrent remembered filters are not overwritten' @'
const replacement = JSON.stringify({ version:1, tags:['Mèo'], tagMode:'OR', time:'all',
  from:'', to:'', author:'', scope:'all', sort:'newest' });
localStorage.setItem('mypet_knowledge_filters_u1', replacement);
document.querySelector('#knowledge-tag-toggle').click();
[...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === 'Chó').click();
return localStorage.getItem('mypet_knowledge_filters_u1') === replacement
  && !document.querySelector('#knowledge-filter-storage-error').hidden;
'@
  Test-Page 'Knowledge: prepare corrupt remembered filters' @'
localStorage.setItem('mypet_knowledge_filters_u1', '{invalid json');
return true;
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: corrupt remembered filters are reported and preserved' @'
document.querySelector('#knowledge-tag-toggle').click();
[...document.querySelectorAll('#knowledge-chips [data-tag]')].find(b => b.dataset.tag === 'Chó').click();
return localStorage.getItem('mypet_knowledge_filters_u1') === '{invalid json'
  && !document.querySelector('#knowledge-filter-storage-error').hidden;
'@
  Open-Page 'account-settings.html'
  Test-Page 'Settings: disabling remembered filters preserves stored data' @'
const form = document.querySelector('#account-settings-form');
form.elements.rememberKnowledgeFilters.checked = false;
form.requestSubmit();
return !JSON.parse(localStorage.getItem('mypet_settings_u1')).rememberKnowledgeFilters
  && localStorage.getItem('mypet_knowledge_filters_u1') === '{invalid json';
'@
  Open-Page 'knowledge.html'
  Test-Page 'Knowledge: disabled remembered filters are not loaded' @'
const ok = document.querySelectorAll('[data-remove-selected-tag]').length === 0
  && document.querySelector('#knowledge-filter-storage-error').hidden;
localStorage.removeItem('mypet_knowledge_filters_u1');
return ok;
'@
  Open-Page 'account-settings.html'
  Test-Page 'Motion: legacy settings default to device and save per account' @'
const form = document.querySelector('#account-settings-form');
const defaultMotion = form.elements.motion.value === 'system';
form.elements.motion.value = 'reduce';
form.requestSubmit();
const probe = document.createElement('div');
probe.style.transitionDuration = '2s';
document.body.appendChild(probe);
const reduced = document.documentElement.hasAttribute('data-reduce-motion')
  && parseFloat(getComputedStyle(probe).transitionDuration) < 0.001;
probe.remove();
return defaultMotion && reduced && JSON.parse(localStorage.getItem('mypet_settings_u1')).motion === 'reduce'
  || { defaultMotion, reduced, saved: localStorage.getItem('mypet_settings_u1'), message: document.querySelector('#account-settings-message').textContent };
'@
  Open-Page 'index.html'
  Test-Page 'Motion: preference applies before homepage effects' @'
return document.documentElement.hasAttribute('data-reduce-motion')
  && !document.documentElement.classList.contains('home-fs')
  && document.querySelectorAll('#hero .hero__dot').length > 1;
'@
  $motionCarousel = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const dots = [...document.querySelectorAll('#hero .hero__dot')];
const initial = dots.findIndex(dot => dot.getAttribute('aria-current') === 'true');
setTimeout(() => {
  const stopped = dots.findIndex(dot => dot.getAttribute('aria-current') === 'true') === initial;
  dots[(initial + 1) % dots.length].click();
  done(stopped && dots[(initial + 1) % dots.length].getAttribute('aria-current') === 'true');
}, 5300);
'@; args = @() }).value
  if ($motionCarousel -ne $true) { throw 'FAIL: Motion carousel stops but remains manually usable' }
  Write-Output 'PASS: Motion: carousel stops but remains manually usable'
  Open-Page 'emergency.html'
  Test-Page 'Motion: form result avoids smooth scrolling' @'
const script = document.createElement('script');
script.textContent = `document.querySelector('#emergency-result').scrollIntoView = options => { window.testScrollOptions = options; };`;
document.head.appendChild(script);
document.querySelector('#emergency-form').requestSubmit();
return window.testScrollOptions.behavior === 'instant'
  && document.querySelector('#emergency-result').textContent.includes('Chưa có dấu hiệu');
'@
  $motionSync = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style.display = 'none';
const timeout = setTimeout(() => { frame.remove(); done(false); }, 7000);
frame.onload = () => {
  const child = frame.contentWindow;
  child.addEventListener('storage', event => {
    if (event.key !== 'mypet_settings_u1') return;
    setTimeout(() => {
      const applied = !child.document.documentElement.hasAttribute('data-reduce-motion');
      clearTimeout(timeout);
      frame.remove();
      done(applied);
    }, 0);
  });
  const settings = JSON.parse(localStorage.getItem('mypet_settings_u1'));
  settings.motion = 'system';
  localStorage.setItem('mypet_settings_u1', JSON.stringify(settings));
};
frame.src = 'knowledge.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if ($motionSync -ne $true) { throw 'FAIL: Motion cross-tab preference update' }
  Write-Output 'PASS: Motion: cross-tab preference updates'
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
  Wait-Until 'Settings preferred login destination' {
    (Send-Command 'WebDriver:GetCurrentURL' @{}).value -match 'knowledge\.html'
  }
  Wait-Until 'Knowledge page did not finish loading after login' {
    (Send-Command 'WebDriver:ExecuteScript' @{ script = "return !!document.querySelector('#knowledge-grid article');"; args = @() }).value
  }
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
  Wait-Until 'Settings login return URL priority' {
    (Send-Command 'WebDriver:GetCurrentURL' @{}).value -match 'account-profile\.html#pets'
  }
  Test-Page 'Settings: return URL takes priority' @'
localStorage.removeItem('mypet_settings_u1');
return location.hash === '#pets' && JSON.parse(localStorage.getItem('mypet_session')).id === 'u1';
'@
  Test-Page 'Activity: prepare owner-scoped records' @'
const keys = ['mypet_knowledge_posts', 'mypet_adoption_posts', 'mypet_adoption_applications', 'mypet_session'];
localStorage.setItem('test_activity_backup', JSON.stringify(Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]))));
const article = (id, authorId, title) => ({ id, authorId, title, source:'local', desc:'Tóm tắt', content:'Nội dung',
  author:'Người viết', createdAt:'2026-12-15', tag:'Chó', tags:['Chó'], minutes:1 });
localStorage.setItem('mypet_knowledge_posts', JSON.stringify([
  article('local-own', 'u1', 'Bài của tôi'), article('local-other', 'u2', 'Bài người khác')]));
localStorage.setItem('mypet_adoption_posts', JSON.stringify([
  {id:'post-own', name:'Bé của tôi', ownerId:'u1'}, {id:'post-other', name:'Bé người khác', ownerId:'u2'},
  {id:'post-legacy', name:'Bé không rõ chủ'}]));
localStorage.setItem('mypet_adoption_applications', JSON.stringify([
  {petName:'Đơn của tôi', applicantId:'u1', status:'pending'},
  {petName:'Đơn người khác', applicantId:'u2', status:'accepted'}, {petName:'Đơn không rõ chủ'}]));
return true;
'@
  Open-Page 'account-profile.html' '?activity-test=first#activity'
  Test-Page 'Activity: show only records belonging to the current account' @'
const section = document.querySelector('#activity');
const text = section.textContent;
const valid = !section.hidden && text.includes('Bài của tôi') && text.includes('Bé của tôi')
  && text.includes('Đơn của tôi') && text.includes('Chờ xem xét')
  && !text.includes('người khác') && !text.includes('không rõ chủ')
  && new URL(document.querySelector('#activity-articles a').href).searchParams.get('id') === 'local-own'
  && new URL(document.querySelector('#activity-posts a').href).searchParams.get('id') === 'post-own'
  && text.includes('chưa xác định được chủ tài khoản');
if (!valid) throw new Error(`Unexpected activity: hidden=${section.hidden}, text=${text}`);
return true;
'@
  Test-Page 'Activity: empty data is displayed without creating records' @'
const keys = ['mypet_knowledge_posts', 'mypet_adoption_posts', 'mypet_adoption_applications'];
const saved = keys.map(key => localStorage.getItem(key));
keys.forEach(key => { localStorage.removeItem(key); window.dispatchEvent(new StorageEvent('storage', {key})); });
const empty = ['#activity-articles', '#activity-posts', '#activity-applications']
  .every(selector => document.querySelector(selector).textContent.includes('Chưa có'))
  && keys.every(key => localStorage.getItem(key) === null);
keys.forEach((key, index) => {
  localStorage.setItem(key, saved[index]);
  window.dispatchEvent(new StorageEvent('storage', {key}));
});
return empty;
'@
  $activitySync = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:1px;height:1px;position:absolute;left:-10000px';
const original = localStorage.getItem('mypet_knowledge_posts');
let phase = 0, success = false;
const timer = setTimeout(() => finish(false), 7000);
function finish(ok) {
  clearTimeout(timer);
  window.removeEventListener('storage', onStorage);
  frame.remove();
  done(ok);
}
function onStorage(event) {
  if (event.key !== 'mypet_knowledge_posts') return;
  if (phase === 1) {
    success = document.querySelector('#activity-articles [role="alert"]').textContent.includes('Không thể tải')
      && document.querySelector('#activity-posts').textContent.includes('Bé của tôi')
      && localStorage.getItem('mypet_knowledge_posts') === '{invalid json';
    phase = 2;
    frame.contentWindow.localStorage.setItem('mypet_knowledge_posts', original);
  } else if (phase === 2) {
    finish(success && document.querySelector('#activity-articles').textContent.includes('Bài của tôi'));
  }
}
window.addEventListener('storage', onStorage);
frame.onload = () => {
  phase = 1;
  frame.contentWindow.localStorage.setItem('mypet_knowledge_posts', '{invalid json');
};
frame.src = 'privacy.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $activitySync) { throw 'FAIL: Activity cross-tab corruption and recovery' }
  Write-Output 'PASS: Activity: cross-tab errors remain isolated and recover'
  Test-Page 'Activity: changing account hides the previous account records' @'
localStorage.setItem('mypet_session', JSON.stringify({id:'u2', name:'Tài khoản khác'}));
window.dispatchEvent(new StorageEvent('storage', {key:'mypet_session'}));
return document.querySelector('#activity-groups').hidden
  && document.querySelector('#activity-session-message').textContent.includes('Tài khoản đã thay đổi');
'@
  $activitySecondAccount = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:1px;height:1px;position:absolute;left:-10000px';
const timer = setTimeout(() => { frame.remove(); done(false); }, 7000);
frame.onload = () => {
  const section = frame.contentDocument.querySelector('#activity');
  const text = section ? section.textContent : '';
  const isolated = section && !section.hidden && text.includes('Bài người khác') && text.includes('Bé người khác')
    && text.includes('Đơn người khác') && !text.includes('Bài của tôi') && !text.includes('Bé của tôi');
  const backup = JSON.parse(localStorage.getItem('test_activity_backup'));
  Object.entries(backup).forEach(([key, value]) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value));
  localStorage.removeItem('test_activity_backup');
  clearTimeout(timer);
  frame.remove();
  done(!!isolated);
};
frame.src = 'account-profile.html?activity-test=second';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $activitySecondAccount) { throw 'FAIL: Activity second-account isolation' }
  Write-Output 'PASS: Activity: second account sees only its own records'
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
  Test-Page 'Profile: demo photos load with attribution and leave edited and custom pets untouched' @'
const cards = [...document.querySelectorAll('#pet-grid article')];
const byName = name => cards.find(card => card.querySelector('h3').textContent === name);
const photos = cards.filter(card => card.querySelector('.petc__img img'));
const valid = photos.length === 9 && photos.every(card => {
  const image = card.querySelector('.petc__img img');
  const credit = card.querySelector('.pet-photo-credit');
  return image.complete && image.naturalWidth > 0 && credit.textContent.includes('Ảnh minh họa')
    && credit.querySelectorAll('a').length === 2;
});
const ok = valid && !byName('Milo đã sửa').querySelector('img') && !byName('Bé tự thêm').querySelector('img');
localStorage.setItem('mypet_test_photo_pets', localStorage.getItem('mypet_pets_u1'));
return ok;
'@
  Open-Page 'pet-profile.html' '?pet=bong'
  Open-Page 'account-profile.html' '#pets'
  Test-Page 'Profile: rendering photos does not change saved pets and failed photos fall back' @'
const saved = localStorage.getItem('mypet_pets_u1');
const card = [...document.querySelectorAll('#pet-grid article')].find(item => item.querySelector('h3').textContent === 'Bông');
const img = card.querySelector('.petc__img img');
img.dispatchEvent(new Event('error'));
const fallback = !card.querySelector('.petc__img img') && card.querySelector('.pet-photo-credit').hidden
  && card.querySelector('.petc__img').textContent.includes('Ảnh Bông');
const pets = JSON.parse(saved);
pets.find(p => p.id === 'mochi').color = 'Trắng';
pets.find(p => p.id === 'nala').photoUrl = 'user-photo.jpg';
localStorage.setItem('mypet_pets_u1', JSON.stringify(pets));
return saved === localStorage.getItem('mypet_test_photo_pets') && fallback;
'@
  Open-Page 'pet-profile.html' '?pet=bong'
  Open-Page 'account-profile.html' '#pets'
  Test-Page 'Profile: changed identity and existing user photo do not receive demo images' @'
const cards = [...document.querySelectorAll('#pet-grid article')];
const byName = name => cards.find(card => card.querySelector('h3').textContent === name);
return !byName('Mochi').querySelector('img') && !byName('Nala').querySelector('img')
  && JSON.parse(localStorage.getItem('mypet_pets_u1')).find(p => p.id === 'nala').photoUrl === 'user-photo.jpg';
'@
  Open-Page 'pet-profile.html' '?pet=nala'
  Test-Page 'Profile: detail does not replace a user photo with a demo image' @'
return !document.querySelector('#pet-detail-photo img') && !document.querySelector('.pet-photo-credit');
'@
  Open-Page 'pet-profile.html' '?pet=bong'
  Test-Page 'Profile: detail photo matches list, has credit and falls back on error' @'
const image = document.querySelector('#pet-detail-photo img');
const credit = document.querySelector('#pet-detail-photo-credit .pet-photo-credit');
const loaded = image && image.complete && image.naturalWidth > 0 && image.getAttribute('src') === 'assets/images/pets/rabbit.jpg'
  && credit && credit.textContent.includes('Ảnh minh họa') && credit.querySelectorAll('a').length === 2;
image.dispatchEvent(new Event('error'));
const fallback = !document.querySelector('#pet-detail-photo img') && credit.hidden
  && document.querySelector('#pet-detail-photo').textContent.includes('Ảnh Bông');
localStorage.setItem('mypet_pets_u1', localStorage.getItem('mypet_test_photo_pets'));
localStorage.removeItem('mypet_test_photo_pets');
return loaded && fallback;
'@
  Open-Page 'pet-profile.html' '?pet=milo#p-vac'
  Test-Page 'Profile: edited pet and direct vaccine tab link' @'
return document.querySelector('#pet-detail-name').textContent === 'Milo đã sửa'
  && document.querySelector('#t-vac').getAttribute('aria-selected') === 'true'
  && new URL(document.querySelector('#pet-edit-link').href).searchParams.get('edit') === 'milo';
'@
  Open-Page 'add-pet.html' '?edit=milo'
  Test-Page 'Profile: edit existing pet without creating a duplicate' @'
const form = document.querySelector('#pet-form');
const original = localStorage.getItem('mypet_pets_u1');
localStorage.setItem('mypet_test_edit_pets', original);
const pets = JSON.parse(original);
const before = pets.find(p => p.id === 'milo');
const prefilled = form.elements.petName.value === before.name && form.elements.gender.value === before.sex
  && form.elements.birth.value === '2024-09-15' && form.elements.weight.value === '28'
  && document.querySelector('#avatar-up').hidden;
form.requestSubmit();
const noEarlySave = localStorage.getItem('mypet_pets_u1') === original;
document.querySelector('#btn-next').click();
form.elements.petName.value = 'Milo cập nhật';
form.elements.weight.value = '29,5';
const changedPets = JSON.parse(original);
changedPets.find(p => p.id === 'mochi').name = 'Mochi cập nhật từ tab khác';
localStorage.setItem('mypet_pets_u1', JSON.stringify(changedPets));
const cart = localStorage.getItem('mypet_cart_count');
document.querySelector('#btn-submit').click();
const saved = JSON.parse(localStorage.getItem('mypet_pets_u1'));
const updated = saved.find(p => p.id === 'milo');
return prefilled && noEarlySave && saved.length === pets.length
  && updated.name === 'Milo cập nhật' && updated.weight === '29,5 kg'
  && updated.code === before.code && updated.hasId === before.hasId && updated.age === before.age
  && updated.ctaHref === before.ctaHref && saved.find(p => p.id === 'mochi').name === 'Mochi cập nhật từ tab khác'
  && localStorage.getItem('mypet_cart_count') === cart && !document.querySelector('#report-done').hidden
  && new URL(document.querySelector('#report-done a.btn--primary').href).searchParams.get('pet') === 'milo';
'@
  Open-Page 'pet-profile.html' '?pet=milo'
  Test-Page 'Profile: edited pet persists after reload' @'
const ok = document.querySelector('#pet-detail-name').textContent === 'Milo cập nhật'
  && document.querySelector('[data-pet-detail-weight]').textContent === '29,5 kg';
localStorage.setItem('mypet_pets_u1', localStorage.getItem('mypet_test_edit_pets'));
localStorage.removeItem('mypet_test_edit_pets');
return ok;
'@
  Open-Page 'add-pet.html' '?edit=mochi'
  Test-Page 'Profile: edit rejects conflicts and failed writes, then retries' @'
const form = document.querySelector('#pet-form');
const original = localStorage.getItem('mypet_pets_u1');
const originalSession = localStorage.getItem('mypet_session');
document.querySelector('#btn-next').click();
form.elements.petName.value = 'Mochi thử sửa';
const changed = JSON.parse(original);
changed.find(p => p.id === 'mochi').name = 'Mochi từ tab khác';
localStorage.setItem('mypet_pets_u1', JSON.stringify(changed));
document.querySelector('#btn-submit').click();
const conflict = JSON.parse(localStorage.getItem('mypet_pets_u1')).find(p => p.id === 'mochi').name === 'Mochi từ tab khác'
  && document.querySelector('#report-done').hidden && document.querySelector('#toast').textContent.includes('đã thay đổi');
localStorage.setItem('mypet_pets_u1', original);
localStorage.setItem('mypet_session', JSON.stringify({ id: 'u2', name: 'Tài khoản khác' }));
document.querySelector('#btn-submit').click();
const switched = localStorage.getItem('mypet_pets_u1') === original
  && document.querySelector('#report-done').hidden && document.querySelector('#toast').textContent.includes('Không thể lưu');
localStorage.setItem('mypet_session', originalSession);
const script = document.createElement('script');
script.textContent = `
  window.testEditSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function(key, value) {
    if (key === 'mypet_pets_u1') throw new DOMException('Test quota error', 'QuotaExceededError');
    return window.testEditSetItem.call(this, key, value);
  };
`;
document.head.appendChild(script);
document.querySelector('#btn-submit').click();
const failed = localStorage.getItem('mypet_pets_u1') === original
  && document.querySelector('#report-done').hidden && document.querySelector('#toast').textContent.includes('Không thể lưu');
Storage.prototype.setItem = window.testEditSetItem;
document.querySelector('#btn-submit').click();
const retried = JSON.parse(localStorage.getItem('mypet_pets_u1')).find(p => p.id === 'mochi').name === 'Mochi thử sửa'
  && !document.querySelector('#report-done').hidden;
localStorage.setItem('mypet_pets_u1', original);
return conflict && switched && failed && retried;
'@
  Open-Page 'add-pet.html' '?edit=missing'
  Test-Page 'Profile: unknown pet cannot open a create form' @'
return !document.querySelector('#pet-edit-missing').hidden
  && document.querySelector('.report-layout').hidden
  && document.querySelector('#pet-edit-error').textContent.includes('Không tìm thấy');
'@
  Test-Page 'Profile: prepare malformed pet list for edit' @'
localStorage.setItem('mypet_test_edit_pets', localStorage.getItem('mypet_pets_u1'));
localStorage.setItem('mypet_pets_u1', '[null]');
return true;
'@
  Open-Page 'add-pet.html' '?edit=milo'
  Test-Page 'Profile: malformed pet list cannot open edit form' @'
const ok = !document.querySelector('#pet-edit-missing').hidden
  && document.querySelector('.report-layout').hidden
  && document.querySelector('#pet-edit-error').textContent.includes('Không thể tải')
  && localStorage.getItem('mypet_pets_u1') === '[null]';
localStorage.setItem('mypet_pets_u1', localStorage.getItem('mypet_test_edit_pets'));
localStorage.removeItem('mypet_test_edit_pets');
return ok;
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
localStorage.setItem('mypet_test_saved_pets', localStorage.getItem('mypet_pets_u1'));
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
return !!document.querySelector('#hero') && !document.querySelector('#home-personal').hidden
  && document.querySelector('.header-link--account').getAttribute('aria-controls') === 'account-menu'
  && document.querySelector('.account-text__action').textContent === 'Nguyễn Văn An';
'@
  Open-Page 'petshop.html'
  Test-Page 'Petshop: category illustrations load with sources and preserve placeholders' @'
const tiles = [...document.querySelectorAll('#shop-cats .cat-tile')];
const photos = tiles.flatMap(tile => [...tile.querySelectorAll('img')]);
const credits = [...document.querySelectorAll('#shop-category-credits li')];
const untouched = tiles.find(tile => tile.textContent.includes('Vitamin & bổ sung'));
return tiles.length === 10 && photos.length === 7 && photos.every(img => img.complete && img.naturalWidth > 0)
  && credits.length === photos.length && credits.every(credit => credit.querySelectorAll('a').length === 2)
  && document.querySelector('.shop-category-note').textContent.includes('không phải ảnh sản phẩm cụ thể')
  && !untouched.querySelector('img') && untouched.querySelector('.cat-tile__img').textContent === 'Ảnh';
'@
  Test-Page 'Petshop: a broken category illustration falls back' @'
const image = document.querySelector('#shop-cats img');
const frame = image.parentElement;
image.dispatchEvent(new Event('error'));
return !frame.querySelector('img') && frame.textContent === 'Ảnh';
'@
  $shopCategoriesMobile = (Send-Command 'WebDriver:ExecuteAsyncScript' @{ script = @'
const done = arguments[arguments.length - 1];
const frame = document.createElement('iframe');
frame.style = 'width:375px;height:800px;border:0;position:absolute;left:-10000px';
const timer = setTimeout(() => { frame.remove(); done(false); }, 7000);
frame.onload = () => {
  const doc = frame.contentDocument;
  const credits = doc.querySelector('.shop-category-credits');
  credits.open = true;
  const ok = doc.documentElement.scrollWidth <= frame.contentWindow.innerWidth
    && doc.querySelectorAll('#shop-cats img').length === 7
    && credits.getBoundingClientRect().right <= frame.contentWindow.innerWidth;
  clearTimeout(timer);
  frame.remove();
  done(ok);
};
frame.src = 'petshop.html';
document.body.appendChild(frame);
'@; args = @() }).value
  if (-not $shopCategoriesMobile) { throw 'FAIL: Petshop category illustrations at 375px' }
  Write-Output 'PASS: Petshop: category illustrations fit mobile'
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
  Wait-Element 'Veterinary results did not finish loading' '#vresults:not([aria-busy])'
  Test-Page 'Veterinary: filter and result list' @'
return !!document.querySelector('#vf-form') && document.querySelectorAll('#vgrid article').length > 0;
'@
  Test-Page 'Lost: prepare saved privacy settings and existing request' @'
localStorage.setItem('mypet_public_visibility_milo', JSON.stringify({name:false, breed:false, color:false, marks:false, chip:false}));
localStorage.setItem('mypet_found_requests', JSON.stringify([{id:'older', petid:'MP25000124', status:'pending'}]));
return true;
'@
  Open-Page 'petid-lookup.html' '?code=MP25000123'
  Wait-Element 'PetID lookup did not finish' '.petid-public-profile'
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
  Wait-Element 'PetID lookup did not finish' '#petid-search-submit:not(:disabled)'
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
const session = localStorage.getItem('mypet_session');
localStorage.setItem('mypet_session', JSON.stringify({ id: 'u2', name: 'Tài khoản khác' }));
document.querySelector('#btn-submit').click();
const switched = !document.querySelector('#btn-submit').disabled
  && document.querySelector('#toast').textContent.includes('Tài khoản đã thay đổi');
localStorage.setItem('mypet_session', session);
if (!switched) return false;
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
  Wait-Element 'Failed booking did not become retryable' '#btn-submit:not(:disabled)'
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
  Wait-Element 'Booking did not finish' '#booking-done:not([hidden])'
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
  && !document.querySelector('#knowledge-grid article .knowledge-image')
  && new URL(document.querySelector('#knowledge-grid article h3 a').href).searchParams.get('id')
    === JSON.parse(localStorage.getItem('mypet_knowledge_posts'))[0].id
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
  && !document.querySelector('#post-list article:first-child .knowledge-image')
  && new URL(document.querySelector('#post-list article h3 a').href).searchParams.get('id')
    === JSON.parse(localStorage.getItem('mypet_knowledge_posts'))[0].id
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
  Open-Page 'pet-profile.html' '?pet=milo#p-vac'
  Test-Page 'Profile: guest redirect preserves return URL' @'
return location.pathname.endsWith('/login.html')
  && localStorage.getItem('mypet_return_url') === 'pet-profile.html?pet=milo#p-vac';
'@
} finally {
  if ($sessionStarted -and $client -and $client.Connected) {
    try { $null = Send-Command 'WebDriver:DeleteSession' @{} }
    catch { Write-Warning "Could not close the Marionette session: $($_.Exception.Message)" }
  }
  if ($client) { $client.Dispose() }
  if ($browser) {
    try {
      if (-not $browser.HasExited -and -not $browser.WaitForExit(2000)) {
        Stop-Process -Id $browser.Id
        $browser.WaitForExit(5000) | Out-Null
      }
    } catch { Write-Warning "Could not stop the test Firefox process $($browser.Id): $($_.Exception.Message)" }
    $browser.Dispose()
  }
  if ($launcher) {
    try {
      if (-not $launcher.HasExited -and -not $launcher.WaitForExit(5000)) {
        Stop-Process -Id $launcher.Id
        $launcher.WaitForExit(5000) | Out-Null
      }
    } catch { Write-Warning "Could not stop the test Firefox process $($launcher.Id): $($_.Exception.Message)" }
    $launcher.Dispose()
  }
  if ($profileCreated -and (Test-Path -LiteralPath $profile)) {
    try { Remove-Item -LiteralPath $profile -Recurse -Force }
    catch { Write-Warning "Could not remove temporary Firefox profile ${profile}: $($_.Exception.Message)" }
  }
}
