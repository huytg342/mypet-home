const writeForm = $('#knowledge-write-form');
const writeLogin = $('#knowledge-write-login');
const writeError = $('#knowledge-write-error');
const writeSuccess = $('#knowledge-write-success');
const writeTagInput = $('#knowledge-write-tags');
const writeTagOptions = $('#knowledge-write-tags-options');
const writeTagSelected = $('#knowledge-write-tags-selected');
const writeTagCount = $('#knowledge-write-tags-count');
const writeTagMessage = $('#knowledge-write-tags-message');
const writeTagCreate = $('#knowledge-write-tags-create');
const writeTagError = $('#knowledge-write-tags-error');
const { getPostTags, normalizeTagSearch, cleanTag, tagIdentity } = KnowledgeFilters;
const selectedWriteTags = [];
let writeTagCatalog = [];
let initialAuthor;

function updateWriteTagCatalog(posts) {
  const tags = new Map();
  [...POSTS, ...posts].flatMap(getPostTags).forEach((tag) => {
    const key = tagIdentity(tag);
    if (!tags.has(key)) tags.set(key, { name: cleanTag(tag) });
  });
  writeTagCatalog = [...tags.values()].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
}

function refreshWriteTagCatalog() {
  try {
    updateWriteTagCatalog(KnowledgeStorage.loadAll());
    writeTagError.hidden = true;
  } catch (error) {
    console.error('[MyPet] Không thể tải tag đã lưu.', error);
    if (!writeTagCatalog.length) updateWriteTagCatalog(POSTS);
    writeTagError.textContent = 'Không thể tải đầy đủ tag đã lưu. Hãy kiểm tra dữ liệu và quyền lưu trữ trước khi lưu bài.';
    writeTagError.hidden = false;
  }
  renderWriteTags();
}

function similarWriteTag(name, query) {
  const tag = normalizeTagSearch(name);
  if (tag.includes(query) || (tag.length >= 3 && query.includes(tag))) return true;
  const words = query.split(' ').filter((word) => word.length >= 3);
  return words.some((word) => tag.split(' ').includes(word));
}

function renderWriteTags(message = '') {
  const input = cleanTag(writeTagInput.value);
  const query = normalizeTagSearch(input);
  const matching = writeTagCatalog.filter((item) => !query || similarWriteTag(item.name, query));
  const selected = new Set(selectedWriteTags.map(tagIdentity));
  const exact = writeTagCatalog.some((item) => tagIdentity(item.name) === tagIdentity(input))
    || selected.has(tagIdentity(input));
  const canCreate = Boolean(input) && !exact && !input.includes(',') && input.length <= 40;
  writeTagSelected.innerHTML = selectedWriteTags.map((tag) => `
    <button type="button" class="knowledge-filter-chip" data-remove-write-tag="${esc(tag)}" aria-label="Bỏ tag ${esc(tag)}">
      <span>${esc(tag)}</span><span aria-hidden="true">×</span>
    </button>
  `).join('');
  writeTagCount.textContent = selectedWriteTags.length ? `${selectedWriteTags.length} / 10 tag đã chọn` : 'Chưa chọn tag';
  writeTagOptions.innerHTML = matching.map((item) => `
    <button type="button" class="chip" data-write-tag="${esc(item.name)}" aria-pressed="${selected.has(tagIdentity(item.name))}">
      <span>${esc(item.name)}</span>
    </button>
  `).join('');
  writeTagCreate.hidden = !canCreate;
  writeTagCreate.textContent = canCreate ? `Tạo tag “${input}”` : '';
  if (!message && input.includes(',')) message = 'Tìm hoặc tạo từng tag một, không dùng dấu phẩy.';
  else if (!message && canCreate && matching.length) message = 'Có tag tương tự bên dưới; hãy xem trước khi tạo tag mới.';
  else if (!message && query && !matching.length) message = 'Không tìm thấy tag có sẵn.';
  writeTagMessage.textContent = message;
}

function toggleWriteTag(tag) {
  const key = tagIdentity(tag);
  const index = selectedWriteTags.findIndex((item) => tagIdentity(item) === key);
  if (index >= 0) selectedWriteTags.splice(index, 1);
  else if (selectedWriteTags.length < 10) selectedWriteTags.push(tag);
  else {
    renderWriteTags('Chỉ có thể chọn tối đa 10 tag.');
    return;
  }
  writeTagInput.value = '';
  renderWriteTags();
  writeTagInput.focus();
}

writeTagInput.addEventListener('input', () => renderWriteTags());
writeTagInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  const tag = cleanTag(writeTagInput.value);
  const existing = writeTagCatalog.find((item) => tagIdentity(item.name) === tagIdentity(tag));
  if (existing && !selectedWriteTags.some((item) => tagIdentity(item) === tagIdentity(tag))) {
    toggleWriteTag(existing.name);
  } else {
    renderWriteTags(tag ? 'Chọn tag có sẵn hoặc bấm “Tạo tag” để xác nhận.' : 'Chọn tag từ danh sách bên dưới.');
  }
});
writeTagOptions.addEventListener('click', (event) => {
  const button = event.target.closest('[data-write-tag]');
  if (button && writeTagOptions.contains(button)) toggleWriteTag(button.dataset.writeTag);
});
writeTagSelected.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-write-tag]');
  if (button && writeTagSelected.contains(button)) toggleWriteTag(button.dataset.removeWriteTag);
});
writeTagCreate.addEventListener('click', () => {
  const tag = cleanTag(writeTagInput.value);
  if (!tag || tag.includes(',') || tag.length > 40) {
    renderWriteTags('Nhập một tag không quá 40 ký tự và không chứa dấu phẩy.');
    return;
  }
  const existing = writeTagCatalog.find((item) => tagIdentity(item.name) === tagIdentity(tag));
  if (existing || selectedWriteTags.some((item) => tagIdentity(item) === tagIdentity(tag))) {
    renderWriteTags('Tag này đã có; hãy chọn trong danh sách.');
    return;
  }
  toggleWriteTag(tag);
});
window.addEventListener('storage', (event) => {
  if (event.key === KnowledgeStorage.storageKey || event.key === null) refreshWriteTagCatalog();
});
window.addEventListener('focus', refreshWriteTagCatalog);
refreshWriteTagCatalog();

function showWriteError(message) {
  writeError.textContent = message;
  writeError.hidden = !message;
}

function readWriteAuthor() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (raw === null) return null;
  const user = JSON.parse(raw);
  if (!user || typeof user.id !== 'string' || !user.id.trim()
    || typeof user.name !== 'string' || !user.name.trim()) {
    throw new TypeError('Phiên đăng nhập không hợp lệ.');
  }
  return user;
}

try {
  initialAuthor = readWriteAuthor();
  if (initialAuthor) {
    $('#knowledge-write-author').textContent = initialAuthor.name;
    writeForm.hidden = false;
  } else {
    writeLogin.hidden = false;
  }
} catch (error) {
  console.error('[MyPet] Không thể đọc phiên đăng nhập.', error);
  showWriteError('Không thể đọc phiên đăng nhập. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.');
}

$('#knowledge-write-login-button').addEventListener('click', () => {
  try {
    localStorage.setItem('mypet_return_url', 'knowledge-write.html');
    location.href = 'login.html';
  } catch (error) {
    console.error('[MyPet] Không thể lưu trang trở lại.', error);
    showWriteError('Không thể lưu trang trở lại. Hãy kiểm tra quyền lưu trữ của trình duyệt.');
  }
});

writeForm.addEventListener('submit', (event) => {
  event.preventDefault();
  showWriteError('');
  const title = writeForm.elements.title.value.trim();
  const desc = writeForm.elements.summary.value.trim();
  const content = writeForm.elements.content.value.trim();
  if (!title || !desc || !content || !selectedWriteTags.length) {
    showWriteError('Vui lòng nhập tiêu đề, tóm tắt, nội dung và ít nhất một tag.');
    return;
  }
  if (cleanTag(writeTagInput.value)) {
    showWriteError('Hãy chọn tag có sẵn hoặc xác nhận tạo tag trước khi lưu bài.');
    writeTagInput.focus();
    return;
  }

  let author;
  let existingPosts;
  try {
    author = readWriteAuthor();
    existingPosts = KnowledgeStorage.loadAll();
  } catch (error) {
    console.error('[MyPet] Không thể đọc dữ liệu để lưu bài viết.', error);
    showWriteError('Không thể đọc dữ liệu hoặc phiên đăng nhập. Bài viết chưa được lưu; hãy kiểm tra quyền lưu trữ.');
    return;
  }
  if (!author || author.id !== initialAuthor.id) {
    showWriteError('Tài khoản đã thay đổi hoặc đăng xuất. Hãy sao chép nội dung và tải lại trang trước khi lưu.');
    return;
  }

  const knownTags = new Map();
  [...POSTS, ...existingPosts].flatMap(getPostTags).forEach((tag) => {
    const key = tagIdentity(tag);
    if (!knownTags.has(key)) knownTags.set(key, cleanTag(tag));
  });
  const tags = [...new Map(selectedWriteTags.map((tag) => {
    const key = tagIdentity(tag);
    return [key, knownTags.get(key) || tag];
  })).values()];
  const now = new Date();
  const localDate = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const post = {
    id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
    source: 'local',
    title,
    desc,
    content,
    tags,
    tag: tags[0],
    author: author.name.trim(),
    authorId: author.id,
    createdAt: localDate,
    minutes: Math.max(1, Math.ceil(content.split(/\s+/).length / 200))
  };
  try {
    KnowledgeStorage.addPost(post);
  } catch (error) {
    console.error('[MyPet] Không thể lưu bài viết.', error);
    showWriteError('Không thể lưu bài viết. Nội dung vẫn còn trong biểu mẫu; hãy kiểm tra dữ liệu và quyền lưu trữ rồi thử lại.');
    return;
  }

  $('#knowledge-write-view').href = `knowledge-detail.html?id=${encodeURIComponent(post.id)}`;
  writeForm.hidden = true;
  writeSuccess.hidden = false;
  writeSuccess.querySelector('h2').setAttribute('tabindex', '-1');
  writeSuccess.querySelector('h2').focus();
});
