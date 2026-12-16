const AdoptionStorage = (() => {
  const postsKey = 'mypet_adoption_posts';
  const applicationsKey = 'mypet_adoption_applications';

  function readList(key) {
    const stored = localStorage.getItem(key);
    if (stored === null) return [];
    const items = JSON.parse(stored);
    if (!Array.isArray(items)) throw new TypeError('Dữ liệu nhận nuôi không hợp lệ.');
    return items;
  }

  function loadPosts() {
    const posts = loadSavedPosts();
    if (posts.length) return posts;
    localStorage.setItem(postsKey, JSON.stringify(DEFAULT_POSTS));
    return DEFAULT_POSTS.map((post) => ({ ...post }));
  }

  function loadSavedPosts() {
    return readList(postsKey);
  }

  function savePosts(posts) {
    localStorage.setItem(postsKey, JSON.stringify(posts));
  }

  function loadApplications() {
    return readList(applicationsKey);
  }

  function saveApplications(applications) {
    localStorage.setItem(applicationsKey, JSON.stringify(applications));
  }

  return { postsKey, applicationsKey, loadPosts, loadSavedPosts, savePosts, loadApplications, saveApplications };
})();
