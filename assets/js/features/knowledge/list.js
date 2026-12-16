const searchInput = $('#knowledge-search-input');
const exactButton = $('#knowledge-exact');
const exactState = $('.knowledge-exact__state');
const advancedToggle = $('#knowledge-advanced-toggle');
const advancedPanel = $('#knowledge-advanced');
const tagToggle = $('#knowledge-tag-toggle');
const tagPicker = $('#knowledge-tag-picker');
const tagSearchInput = $('#knowledge-tag-search');
const tagEmpty = $('#knowledge-tag-empty');
const selectedTagCount = $('#knowledge-tag-count');
const pickerCount = $('#knowledge-picker-count');
const tagClose = $('#knowledge-tag-close');
const tagDone = $('#knowledge-tag-done');
const chips = $('#knowledge-chips');
const activeFiltersSection = $('#knowledge-active-filters');
const activeChips = $('#knowledge-active-chips');
const clearAllButton = $('#knowledge-clear-all');
const timeSelect = $('#knowledge-time');
const authorSelect = $('#knowledge-author');
const tagModeSelect = $('#knowledge-tag-mode');
const scopeSelect = $('#knowledge-scope');
const dateRange = $('#knowledge-date-range');
const dateFromInput = $('#knowledge-date-from');
const dateToInput = $('#knowledge-date-to');
const dateError = $('#knowledge-date-error');
const sortSelect = $('#knowledge-sort');
const resultCount = $('#knowledge-result-count');
const grid = $('#knowledge-grid');

let knowledgePosts;
try {
  knowledgePosts = KnowledgeStorage.loadAll();
} catch (error) {
  console.error('[MyPet] Không thể tải bài viết đã lưu.', error);
  const notice = $('#knowledge-storage-error');
  notice.textContent = 'Không thể tải bài viết đã lưu. Danh sách chỉ hiển thị bài mẫu; hãy kiểm tra dữ liệu và quyền lưu trữ.';
  notice.hidden = false;
  knowledgePosts = [...POSTS];
}

const { getPostTags, normalizeText, normalizeTagSearch, isValidDate } = KnowledgeFilters;
let allTags = [];
let tagSet = new Set();
let authorSet = new Set();
let knowledgeSnapshot = JSON.stringify(knowledgePosts);
const selectedTags = new Set();
const validTimes = new Set(['all', '7d', '30d', 'year', 'custom']);
const validSorts = new Set(['newest', 'oldest', 'relevance']);
const mobilePicker = window.matchMedia('(max-width: 760px)');
let defaultSort = 'newest';
let rememberedUserId = null;
let rememberedRaw = null;
let initialRememberedSearch = '';
const filterStorageError = $('#knowledge-filter-storage-error');

function reportFilterStorageError(error) {
  console.error('[MyPet] Không thể sử dụng bộ lọc đã lưu.', error);
  filterStorageError.textContent = 'Không thể sử dụng bộ lọc đã lưu. Bạn vẫn có thể lọc trong trang này; hãy kiểm tra dữ liệu và tải lại trang.';
  filterStorageError.hidden = false;
  rememberedUserId = null;
}

try {
  const userId = UserSettings.sessionId();
  if (userId) {
    const settings = UserSettings.read(userId).settings;
    defaultSort = settings.knowledgeSort;
    if (settings.rememberKnowledgeFilters) {
      rememberedUserId = userId;
      rememberedRaw = localStorage.getItem(`mypet_knowledge_filters_${userId}`);
      if (rememberedRaw !== null) {
        const saved = JSON.parse(rememberedRaw);
        if (!saved || typeof saved !== 'object' || Array.isArray(saved) || saved.version !== 1
          || !Array.isArray(saved.tags) || saved.tags.some((tag) => typeof tag !== 'string' || !tag.trim() || tag.includes(','))
          || !['OR', 'AND'].includes(saved.tagMode) || !validTimes.has(saved.time)
          || typeof saved.from !== 'string' || (saved.from && !isValidDate(saved.from))
          || typeof saved.to !== 'string' || (saved.to && !isValidDate(saved.to))
          || typeof saved.author !== 'string' || !['all', 'title'].includes(saved.scope)
          || !['newest', 'oldest'].includes(saved.sort)) {
          throw new TypeError('Bộ lọc đã lưu không hợp lệ.');
        }
        const params = new URLSearchParams();
        if (saved.tags.length) params.set('tags', saved.tags.join(','));
        if (saved.tagMode === 'AND') params.set('tagMode', 'AND');
        if (saved.time !== 'all') params.set('time', saved.time);
        if (saved.from) params.set('from', saved.from);
        if (saved.to) params.set('to', saved.to);
        if (saved.author) params.set('author', saved.author);
        if (saved.scope !== 'all') params.set('scope', saved.scope);
        params.set('sort', saved.sort);
        initialRememberedSearch = params.toString();
      }
    }
  }
} catch (error) {
  reportFilterStorageError(error);
}

let state = {
  q: '',
  exact: false,
  tags: [],
  tagMode: 'OR',
  time: 'all',
  from: '',
  to: '',
  author: '',
  scope: 'all',
  sort: defaultSort
};
let searchHistoryEntryOpen = false;

function rebuildKnowledgeCatalog() {
  allTags = [...new Set(knowledgePosts.flatMap(getPostTags))].sort((a, b) => a.localeCompare(b, 'vi'));
  const authors = [...new Set(knowledgePosts.map((post) => post.author).filter(Boolean))];
  if (state.author && !authors.includes(state.author)) authors.push(state.author);
  authors.sort((a, b) => a.localeCompare(b, 'vi'));
  tagSet = new Set(allTags);
  authorSet = new Set(authors);
  authorSelect.innerHTML = '<option value="">Tất cả tác giả</option>' + authors.map((author) =>
    `<option value="${esc(author)}">${esc(author)}</option>`
  ).join('');
}

function refreshKnowledgeCatalog() {
  let posts;
  const notice = $('#knowledge-storage-error');
  try {
    posts = KnowledgeStorage.loadAll();
  } catch (error) {
    console.error('[MyPet] Không thể cập nhật bài viết đã lưu.', error);
    notice.textContent = 'Không thể cập nhật bài viết đã lưu. Danh sách có thể chưa đầy đủ; hãy kiểm tra dữ liệu và quyền lưu trữ.';
    notice.hidden = false;
    return;
  }
  notice.hidden = true;
  const snapshot = JSON.stringify(posts);
  if (snapshot === knowledgeSnapshot) return;
  const focusedTag = chips.contains(document.activeElement) ? document.activeElement.dataset.tag : null;
  knowledgePosts = posts;
  knowledgeSnapshot = snapshot;
  rebuildKnowledgeCatalog();
  renderTagFilters();
  render();
  if (focusedTag) {
    const button = $$('[data-tag]', chips).find((item) => item.dataset.tag === focusedTag);
    if (button) button.focus();
    else tagSearchInput.focus();
  }
}

function hasSearchQuery() {
  return Boolean(normalizeText(state.q));
}

function canRememberFilters() {
  if (!rememberedUserId) return false;
  if (UserSettings.sessionId() !== rememberedUserId
    || !UserSettings.read(rememberedUserId).settings.rememberKnowledgeFilters) {
    rememberedUserId = null;
    initialRememberedSearch = '';
    return false;
  }
  return true;
}

function loadStateFromURL() {
  let rememberedSearch = '';
  if (!location.search && !history.state?.mypetKnowledgeFiltersExplicit) {
    try {
      if (canRememberFilters()) rememberedSearch = initialRememberedSearch;
    } catch (error) {
      reportFilterStorageError(error);
    }
  }
  const params = new URLSearchParams(location.search || rememberedSearch);
  const query = params.get('q') || '';
  const rawTime = params.get('time') || 'all';
  const rawSort = params.get('sort') || defaultSort;
  const rawTags = params.get('tags') || params.get('tag') || '';

  state = {
    q: query,
    exact: params.get('exact') === '1' && Boolean(normalizeText(query)),
    tags: [...new Set(rawTags.split(',').filter((tag) => tagSet.has(tag)))],
    tagMode: params.get('tagMode') === 'AND' ? 'AND' : 'OR',
    time: validTimes.has(rawTime) ? rawTime : 'all',
    from: isValidDate(params.get('from')) ? params.get('from') : '',
    to: isValidDate(params.get('to')) ? params.get('to') : '',
    author: authorSet.has(params.get('author')) ? params.get('author') : '',
    scope: params.get('scope') === 'title' ? 'title' : 'all',
    sort: validSorts.has(rawSort) ? rawSort : 'newest'
  };

  if (state.time !== 'custom') {
    state.from = '';
    state.to = '';
  }
  if (state.sort === 'relevance' && !normalizeText(state.q)) state.sort = defaultSort;
  selectedTags.clear();
  state.tags.forEach((tag) => selectedTags.add(tag));
}

function rememberFilters() {
  if (!rememberedUserId) return;
  try {
    if (!canRememberFilters()) return;
    const key = `mypet_knowledge_filters_${rememberedUserId}`;
    if (localStorage.getItem(key) !== rememberedRaw) throw new Error('Bộ lọc đã thay đổi ở tab khác.');
    const next = JSON.stringify({
      version: 1, tags: state.tags, tagMode: state.tagMode, time: state.time,
      from: state.from, to: state.to, author: state.author, scope: state.scope,
      sort: state.sort === 'relevance' ? defaultSort : state.sort
    });
    if (next !== rememberedRaw) {
      localStorage.setItem(key, next);
      rememberedRaw = next;
    }
  } catch (error) {
    reportFilterStorageError(error);
  }
}

function writeURL(method = 'replaceState') {
  const params = new URLSearchParams();
  if (hasSearchQuery()) params.set('q', state.q);
  if (state.exact) params.set('exact', '1');
  if (state.tags.length) params.set('tags', state.tags.join(','));
  if (state.tagMode === 'AND') params.set('tagMode', 'AND');
  if (state.time !== 'all') params.set('time', state.time);
  if (state.from) params.set('from', state.from);
  if (state.to) params.set('to', state.to);
  if (state.author) params.set('author', state.author);
  if (state.scope !== 'all') params.set('scope', state.scope);
  if (state.sort !== 'newest' || defaultSort !== 'newest') params.set('sort', state.sort);

  const query = params.toString();
  const url = `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
  history[method]({ ...history.state, mypetKnowledgeFiltersExplicit: true }, '', url);
  rememberFilters();
}

function commitState() {
  searchHistoryEntryOpen = false;
  writeURL('pushState');
  render();
}

function setAdvancedOpen(open) {
  advancedPanel.hidden = !open;
  advancedToggle.setAttribute('aria-expanded', String(open));
}

function positionTagPicker() {
  if (!tagPicker.open || mobilePicker.matches) return;
  const rect = tagToggle.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - 16;
  const above = rect.top - 16;
  const showAbove = below < 400 && above > below;
  tagPicker.classList.toggle('is-above', showAbove);
  tagPicker.style.setProperty('--knowledge-picker-space', `${Math.max(0, showAbove ? above : below)}px`);
}

function setTagPickerOpen(open, focusSearch = false, restoreFocus = true) {
  if (open && !tagPicker.open) {
    if (mobilePicker.matches) {
      tagPicker.showModal();
      document.body.classList.add('knowledge-tag-modal-open');
    } else tagPicker.show();
    tagToggle.setAttribute('aria-expanded', 'true');
    positionTagPicker();
    if (focusSearch) tagSearchInput.focus();
    positionTagPicker();
  } else if (!open && tagPicker.open) {
    tagPicker.close();
    document.body.classList.remove('knowledge-tag-modal-open');
    tagToggle.setAttribute('aria-expanded', 'false');
    if (restoreFocus) tagToggle.focus();
  }
}

function hasAdvancedFilters() {
  return state.time !== 'all'
    || state.exact
    || Boolean(state.author)
    || state.tagMode === 'AND'
    || state.scope === 'title';
}

function getTimeLabel() {
  const labels = {
    '7d': '7 ngày qua',
    '30d': '30 ngày qua',
    year: 'Năm nay'
  };
  if (state.time === 'custom') return `Khoảng ngày: ${state.from || '…'} – ${state.to || '…'}`;
  return labels[state.time] || '';
}

function renderTagFilters() {
  const query = normalizeTagSearch(tagSearchInput.value);
  const visibleTags = allTags.filter((tag) => normalizeTagSearch(tag).includes(query));
  chips.innerHTML = visibleTags.map((tag) => `
    <button type="button" class="chip" data-tag="${esc(tag)}" aria-pressed="false">
      <span>${esc(tag)}</span>
    </button>
  `).join('');
  tagEmpty.hidden = visibleTags.length > 0;
  $$('[data-tag]', chips).forEach((button) => {
    button.setAttribute('aria-pressed', String(selectedTags.has(button.dataset.tag)));
  });
}

function renderSelectedTags() {
  selectedTagCount.textContent = String(state.tags.length);
  pickerCount.textContent = `${state.tags.length} tag đã chọn`;
}

function syncControls() {
  if (searchInput.value !== state.q) searchInput.value = state.q;
  exactButton.disabled = !hasSearchQuery();
  exactButton.setAttribute('aria-pressed', String(state.exact));
  exactState.textContent = state.exact ? 'Bật' : 'Tắt';
  timeSelect.value = state.time;
  authorSelect.value = state.author;
  tagModeSelect.value = state.tagMode;
  scopeSelect.value = state.scope;
  dateFromInput.value = state.from;
  dateToInput.value = state.to;
  dateRange.hidden = state.time !== 'custom';
  dateFromInput.max = state.to;
  dateToInput.min = state.from;

  let relevanceOption = sortSelect.querySelector('option[value="relevance"]');
  if (hasSearchQuery() && !relevanceOption) {
    relevanceOption = new Option('Liên quan nhất', 'relevance');
    sortSelect.append(relevanceOption);
  } else if (!hasSearchQuery() && relevanceOption) {
    relevanceOption.remove();
  }
  if (!hasSearchQuery() && state.sort === 'relevance') state.sort = defaultSort;
  sortSelect.value = state.sort;

  renderSelectedTags();
  $$('[data-tag]', chips).forEach((button) => {
    button.setAttribute('aria-pressed', String(selectedTags.has(button.dataset.tag)));
  });
}

function renderActiveFilters() {
  const filters = [];
  if (hasSearchQuery()) filters.push({ label: `Từ khóa: ${state.q}`, key: 'q' });
  if (state.exact && hasSearchQuery()) filters.push({ label: 'Khớp chính xác', key: 'exact' });
  state.tags.forEach((tag) => filters.push({ label: `Tag: ${tag}`, key: 'tag', value: tag }));
  if (state.tagMode === 'AND' && state.tags.length) filters.push({ label: 'Khớp tất cả tag', key: 'tagMode' });
  if (state.time !== 'all') filters.push({ label: getTimeLabel(), key: 'time' });
  if (state.author) filters.push({ label: `Tác giả: ${state.author}`, key: 'author' });
  if (state.scope === 'title') filters.push({ label: 'Chỉ tiêu đề', key: 'scope' });
  if (state.sort !== defaultSort) {
    const sortLabels = { newest: 'Mới nhất', oldest: 'Cũ nhất', relevance: 'Liên quan nhất' };
    filters.push({ label: `Sắp xếp: ${sortLabels[state.sort]}`, key: 'sort' });
  }

  activeFiltersSection.hidden = !filters.length;
  activeChips.innerHTML = filters.map((filter) => `
    <button type="button" class="knowledge-filter-chip" data-remove-filter="${filter.key}" ${filter.value ? `data-value="${esc(filter.value)}"` : ''} ${filter.key === 'tag' ? `data-remove-selected-tag="${esc(filter.value)}"` : ''} aria-label="Bỏ ${esc(filter.label)}">
      <span>${esc(filter.label)}</span><span aria-hidden="true">×</span>
    </button>
  `).join('');
}

function renderPostTags(post) {
  return getPostTags(post).map((tag) =>
    `<a class="post-tag" href="knowledge.html?tags=${encodeURIComponent(tag)}">${esc(tag)}</a>`
  ).join('');
}

function render() {
  syncControls();
  const dateRangeError = KnowledgeFilters.getDateRangeError(state);
  dateError.textContent = dateRangeError;
  dateError.hidden = !dateRangeError;

  const posts = KnowledgeFilters.filterPosts(knowledgePosts, state);

  resultCount.textContent = `${posts.length} / ${knowledgePosts.length} bài viết`;
  const emptyHint = dateRangeError
    || (state.exact ? 'Thử tắt chế độ khớp chính xác hoặc xóa bớt bộ lọc.' : 'Thử từ khóa khác hoặc bỏ chọn một số bộ lọc.');
  grid.innerHTML = posts.length
    ? posts.map((post) => `
      <article class="card">
        <div class="card__img card__img--warm">Ảnh minh họa</div>
        <div class="card__body">
          <div class="knowledge-card__tags">${renderPostTags(post)}</div>
          <h3 class="card__title">${esc(post.title)}</h3>
          <p class="post-desc">${esc(post.desc)}</p>
          <div class="knowledge-card__meta">${esc(post.author)} · ${new Date(`${post.createdAt}T00:00:00`).toLocaleDateString('vi-VN')} · ${post.minutes} phút đọc</div>
          ${post.source === 'local' ? '<span class="knowledge-local-label">Bài viết demo · Chỉ trên trình duyệt này</span>' : ''}
          <a class="link-strong" href="knowledge-detail.html?id=${encodeURIComponent(post.id)}">Đọc tiếp →</a>
        </div>
      </article>`).join('')
    : `<div class="empty-state knowledge-empty"><strong>Không tìm thấy bài viết phù hợp</strong><p class="muted">${esc(emptyHint)}</p><button type="button" class="btn btn--outline btn--sm" data-clear-all>Xóa bộ lọc</button></div>`;

  renderActiveFilters();
  clearAllButton.disabled = !hasSearchQuery()
    && !state.exact
    && !state.tags.length
    && state.time === 'all'
    && !state.author
    && state.scope === 'all'
    && state.sort === defaultSort
    && state.tagMode === 'OR';
}

function clearAllFilters() {
  state = {
    q: '',
    exact: false,
    tags: [],
    tagMode: 'OR',
    time: 'all',
    from: '',
    to: '',
    author: '',
    scope: 'all',
    sort: defaultSort
  };
  selectedTags.clear();
  searchHistoryEntryOpen = false;
  writeURL('pushState');
  render();
}

function removeFilter(key, value) {
  if (key === 'q') state.q = '';
  else if (key === 'exact') state.exact = false;
  else if (key === 'tag') {
    selectedTags.delete(value);
    state.tags = [...selectedTags];
  } else if (key === 'tagMode') state.tagMode = 'OR';
  else if (key === 'time') {
    state.time = 'all';
    state.from = '';
    state.to = '';
  } else if (key === 'author') state.author = '';
  else if (key === 'scope') state.scope = 'all';
  else if (key === 'sort') state.sort = defaultSort;
  commitState();
}

rebuildKnowledgeCatalog();
renderTagFilters();
loadStateFromURL();
setAdvancedOpen(hasAdvancedFilters());
render();

advancedToggle.addEventListener('click', () => {
  setAdvancedOpen(advancedPanel.hidden);
});
tagToggle.addEventListener('click', () => {
  setTagPickerOpen(!tagPicker.open, true);
});
tagClose.addEventListener('click', () => setTagPickerOpen(false));
tagDone.addEventListener('click', () => setTagPickerOpen(false));
tagPicker.addEventListener('close', () => {
  if (!tagPicker.open) {
    document.body.classList.remove('knowledge-tag-modal-open');
    tagToggle.setAttribute('aria-expanded', 'false');
  }
});
document.addEventListener('click', (event) => {
  if (!tagPicker.open || tagToggle.contains(event.target)) return;
  if (!tagPicker.contains(event.target)) setTagPickerOpen(false, false, false);
  else if (event.target === tagPicker) {
    const rect = tagPicker.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
      setTagPickerOpen(false);
    }
  }
});
mobilePicker.addEventListener('change', () => setTagPickerOpen(false, false, false));
window.addEventListener('scroll', positionTagPicker, { passive: true });
window.addEventListener('resize', positionTagPicker);
tagSearchInput.addEventListener('input', renderTagFilters);
tagPicker.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    setTagPickerOpen(false);
  }
});

chips.addEventListener('click', (event) => {
  const button = event.target.closest('[data-tag]');
  if (!button || !chips.contains(button)) return;
  if (selectedTags.has(button.dataset.tag)) selectedTags.delete(button.dataset.tag);
  else selectedTags.add(button.dataset.tag);
  state.tags = [...selectedTags];
  commitState();
});

searchInput.addEventListener('focus', () => {
  searchHistoryEntryOpen = false;
});
searchInput.addEventListener('input', () => {
  if (!searchHistoryEntryOpen) {
    writeURL('pushState');
    searchHistoryEntryOpen = true;
  }
  state.q = searchInput.value;
  if (!hasSearchQuery()) {
    state.exact = false;
    if (state.sort === 'relevance') state.sort = defaultSort;
  }
  writeURL('replaceState');
  render();
});
searchInput.addEventListener('blur', () => {
  searchHistoryEntryOpen = false;
});

exactButton.addEventListener('click', () => {
  state.exact = !state.exact;
  commitState();
});
timeSelect.addEventListener('change', () => {
  state.time = timeSelect.value;
  if (state.time !== 'custom') {
    state.from = '';
    state.to = '';
  }
  commitState();
});
dateFromInput.addEventListener('change', () => {
  state.from = dateFromInput.value;
  commitState();
});
dateToInput.addEventListener('change', () => {
  state.to = dateToInput.value;
  commitState();
});
authorSelect.addEventListener('change', () => {
  state.author = authorSelect.value;
  commitState();
});
tagModeSelect.addEventListener('change', () => {
  state.tagMode = tagModeSelect.value;
  commitState();
});
scopeSelect.addEventListener('change', () => {
  state.scope = scopeSelect.value;
  commitState();
});
sortSelect.addEventListener('change', () => {
  state.sort = sortSelect.value;
  commitState();
});

activeChips.addEventListener('click', (event) => {
  const button = event.target.closest('[data-remove-filter]');
  if (button) removeFilter(button.dataset.removeFilter, button.dataset.value);
});
clearAllButton.addEventListener('click', clearAllFilters);
grid.addEventListener('click', (event) => {
  if (event.target.closest('[data-clear-all]')) clearAllFilters();
});

window.addEventListener('popstate', () => {
  searchHistoryEntryOpen = false;
  loadStateFromURL();
  setAdvancedOpen(hasAdvancedFilters());
  render();
  rememberFilters();
});
window.addEventListener('storage', (event) => {
  if (event.key === KnowledgeStorage.storageKey || event.key === null) refreshKnowledgeCatalog();
});
window.addEventListener('focus', refreshKnowledgeCatalog);
