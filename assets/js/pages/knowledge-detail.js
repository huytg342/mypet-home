const id = new URLSearchParams(location.search).get('id');
const post = POSTS.find((item) => item.id === id);

if (!post) {
  $('#knowledge-article').hidden = true;
  $('#article-missing').hidden = false;
} else {
  document.title = `${post.title} – MyPet`;
  $('#article-crumb').textContent = post.title;
  $('#article-title').textContent = post.title;
  $('#article-summary').textContent = post.desc;
  $('#article-meta').textContent = `${post.author} · ${new Date(`${post.createdAt}T00:00:00`).toLocaleDateString('vi-VN')} · ${post.minutes} phút đọc`;
  $('#article-tags').innerHTML = (post.tags || [post.tag]).map((tag) =>
    `<a class="post-tag" href="knowledge.html?tags=${encodeURIComponent(tag)}">${esc(tag)}</a>`
  ).join('');
  $('#article-body').innerHTML = `
    ${post.content ? `<p>${esc(post.content)}</p>` : ''}
    <p>Bài viết này giúp chủ nuôi bắt đầu bằng những thao tác nhẹ nhàng, tránh ép thú cưng tiếp nhận quá nhanh. Quan sát trạng thái của bé và điều chỉnh nhịp độ theo phản ứng thực tế.</p>
    <h2>Chuẩn bị trước khi bắt đầu</h2>
    <ul>
      <li>Chọn nơi yên tĩnh, ít tiếng ồn.</li>
      <li>Chuẩn bị dụng cụ và phần thưởng phù hợp.</li>
      <li>Không ép bé nếu đang căng thẳng, đau hoặc né tránh.</li>
    </ul>
    <h2>Thực hiện từng bước</h2>
    <p>Bắt đầu với thời lượng ngắn, dừng lại nếu bé khó chịu và lặp lại vào thời điểm tiếp theo. Nếu mục tiêu liên quan sức khỏe hoặc thuốc, hãy hỏi bác sĩ thú y trước.</p>
    <div class="knowledge-article__callout">
      <strong>Cần tư vấn chuyên sâu?</strong>
      <span>Nếu bé bỏ ăn, nôn, khó thở hoặc thay đổi đột ngột, hãy liên hệ cơ sở thú y gần nhất.</span>
      <a class="btn btn--primary btn--sm" href="vets.html">Tìm cơ sở thú y</a>
    </div>`;
}
