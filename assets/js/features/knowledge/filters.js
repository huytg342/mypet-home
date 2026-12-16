const KnowledgeFilters = (() => {
  const getPostTags = (post) => {
    if (Array.isArray(post.tags)) return post.tags;
    return post.tag ? [post.tag] : [];
  };

  function normalizeText(value) {
    return String(value || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function normalizeTagSearch(value) {
    return normalizeText(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }

  function cleanTag(value) {
    return value.normalize('NFC').trim().replace(/\s+/g, ' ');
  }

  function tagIdentity(value) {
    return cleanTag(value).toLocaleLowerCase('vi');
  }

  function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }

  function getDateRangeError(state) {
    if (state.time !== 'custom') return '';
    if (!state.from && !state.to) return 'Chọn ít nhất một ngày để lọc khoảng thời gian.';
    if (state.from && state.to && state.from > state.to) return 'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.';
    return '';
  }

  function matchesTime(post, state) {
    if (state.time === 'all') return true;
    if (state.time === 'custom') {
      if (getDateRangeError(state)) return false;
      if (state.from && post.createdAt < state.from) return false;
      if (state.to && post.createdAt > state.to) return false;
      return true;
    }

    const published = new Date(`${post.createdAt}T00:00:00`);
    if (Number.isNaN(published.getTime())) return false;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysAgo = Math.floor((today - published) / 86400000);
    if (daysAgo < 0) return false;
    if (state.time === '7d') return daysAgo < 7;
    if (state.time === '30d') return daysAgo < 30;
    if (state.time === 'year') return published.getFullYear() === now.getFullYear();
    return true;
  }

  function matchesSearch(post, state) {
    const query = normalizeText(state.q);
    if (!query) return true;

    const title = normalizeText(post.title);
    const content = normalizeText(`${post.desc || ''} ${post.content || ''}`);
    const searchableText = state.scope === 'title' ? title : `${title} ${content}`;
    if (state.exact) return searchableText.includes(query);
    return query.split(' ').every((word) => searchableText.includes(word));
  }

  function matchesTags(post, state) {
    if (!state.tags.length) return true;
    const postTags = new Set(getPostTags(post));
    if (state.tagMode === 'AND') return state.tags.every((tag) => postTags.has(tag));
    return state.tags.some((tag) => postTags.has(tag));
  }

  function getRelevanceScore(post, state) {
    const query = normalizeText(state.q);
    const title = normalizeText(post.title);
    const content = normalizeText(`${post.desc || ''} ${post.content || ''}`);
    if (title === query) return 4;
    if (title.includes(query)) return 3;
    if (query.split(' ').every((word) => title.includes(word))) return 2;
    if (content.includes(query)) return 1;
    return 0;
  }

  function filterPosts(posts, state) {
    const filtered = posts.filter((post) =>
      matchesSearch(post, state)
      && matchesTags(post, state)
      && matchesTime(post, state)
      && (!state.author || post.author === state.author)
    );
    filtered.sort((a, b) => {
      if (state.sort === 'oldest') return a.createdAt.localeCompare(b.createdAt);
      if (state.sort === 'relevance') {
        const scoreDifference = getRelevanceScore(b, state) - getRelevanceScore(a, state);
        if (scoreDifference) return scoreDifference;
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
    return filtered;
  }

  return { getPostTags, normalizeText, normalizeTagSearch, cleanTag, tagIdentity, isValidDate, getDateRangeError, filterPosts };
})();
