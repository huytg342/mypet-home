const KnowledgeStorage = (() => {
  const key = 'mypet_knowledge_posts';

  function isValidPost(post) {
    if (!post || post.source !== 'local' || typeof post.id !== 'string' || !post.id.startsWith('local-')) return false;
    if (!['title', 'desc', 'content', 'author', 'authorId', 'createdAt'].every((field) =>
      typeof post[field] === 'string' && post[field].trim())) return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(post.createdAt)) return false;
    const date = new Date(`${post.createdAt}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== post.createdAt) return false;
    return Array.isArray(post.tags) && post.tags.length > 0
      && post.tags.every((tag) => typeof tag === 'string' && tag.trim() && !tag.includes(','))
      && post.tag === post.tags[0] && Number.isInteger(post.minutes) && post.minutes > 0;
  }

  function loadLocalPosts() {
    const stored = localStorage.getItem(key);
    if (stored === null) return [];
    const posts = JSON.parse(stored);
    if (!Array.isArray(posts) || !posts.every(isValidPost)) throw new TypeError('Dữ liệu bài viết không hợp lệ.');
    const ids = new Set(POSTS.map((post) => post.id));
    for (const post of posts) {
      if (ids.has(post.id)) throw new TypeError('Mã bài viết bị trùng.');
      ids.add(post.id);
    }
    return posts;
  }

  function loadAll() {
    return [...loadLocalPosts(), ...POSTS];
  }

  function addPost(post) {
    if (!isValidPost(post)) throw new TypeError('Bài viết không hợp lệ.');
    const posts = loadLocalPosts();
    if (posts.some((item) => item.id === post.id) || POSTS.some((item) => item.id === post.id)) {
      throw new TypeError('Mã bài viết bị trùng.');
    }
    localStorage.setItem(key, JSON.stringify([post, ...posts]));
  }

  return { storageKey: key, loadLocalPosts, loadAll, addPost };
})();
