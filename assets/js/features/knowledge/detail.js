const id = new URLSearchParams(location.search).get('id');
let knowledgePosts;
let storageFailed = false;
try {
  knowledgePosts = KnowledgeStorage.loadAll();
} catch (error) {
  console.error('[MyPet] Không thể tải bài viết đã lưu.', error);
  const notice = $('#knowledge-storage-error');
  notice.textContent = 'Không thể tải bài viết đã lưu. Hãy kiểm tra dữ liệu và quyền lưu trữ của trình duyệt.';
  notice.hidden = false;
  storageFailed = true;
  knowledgePosts = POSTS;
}
const post = knowledgePosts.find((item) => item.id === id);

if (!post) {
  $('#knowledge-article').hidden = true;
  $('#article-missing').hidden = storageFailed;
} else {
  document.title = `${post.title} – MyPet`;
  $('#article-crumb').textContent = post.title;
  $('#article-title').textContent = post.title;
  $('#article-summary').textContent = post.desc;
  $('#article-meta').textContent = `${post.author} · ${new Date(`${post.createdAt}T00:00:00`).toLocaleDateString('vi-VN')} · ${post.minutes} phút đọc`;
  $('#article-tags').innerHTML = (post.tags || [post.tag]).map((tag) =>
    `<a class="post-tag" href="knowledge.html?tags=${encodeURIComponent(tag)}">${esc(tag)}</a>`
  ).join('');
  $('#article-body').innerHTML = post.source === 'local'
    ? `<p class="knowledge-local-label">Bài viết demo, chỉ lưu trên trình duyệt này và không thể chia sẻ sang thiết bị khác.</p><div class="knowledge-user-content">${esc(post.content)}</div>`
    : post.content
      ? post.content.split(/\n{2,}/).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')
      : '<p>Bài viết mẫu này chưa có nội dung chi tiết.</p>';
}
