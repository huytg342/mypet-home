(() => {
  const section = $('#activity');
  const groups = $('#activity-groups');
  const sessionMessage = $('#activity-session-message');
  let userId;
  try {
    userId = AccountStorage.readSession()?.id;
  } catch (error) {
    console.error('[MyPet] Không thể đọc phiên để tải hoạt động.', error);
    section.hidden = false;
    groups.hidden = true;
    sessionMessage.hidden = false;
    sessionMessage.textContent = 'Không thể đọc phiên đăng nhập để tải hoạt động.';
    return;
  }
  if (!userId) return;
  section.hidden = false;

  function renderGroup(id, label, load, toItem) {
    const container = $(id);
    container.replaceChildren();
    try {
      const items = load().map(toItem).filter(Boolean);
      if (!items.length) {
        const empty = document.createElement('p');
        empty.textContent = `Chưa có ${label}.`;
        container.appendChild(empty);
        return;
      }
      const list = document.createElement('ul');
      items.forEach(({ text, href }) => {
        const item = document.createElement('li');
        if (href) {
          const link = document.createElement('a');
          link.href = href;
          link.textContent = text;
          item.appendChild(link);
        } else {
          item.textContent = text;
        }
        list.appendChild(item);
      });
      container.appendChild(list);
    } catch (error) {
      console.error(`[MyPet] Không thể tải ${label}.`, error);
      const notice = document.createElement('p');
      notice.setAttribute('role', 'alert');
      notice.textContent = `Không thể tải ${label}. Hãy kiểm tra dữ liệu trình duyệt.`;
      container.appendChild(notice);
    }
  }

  function readItems(load) {
    const items = load();
    if (items.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
      throw new TypeError('Dữ liệu hoạt động không hợp lệ.');
    }
    return items;
  }

  function render() {
    try {
      if (AccountStorage.readSession()?.id !== userId) {
        groups.hidden = true;
        sessionMessage.hidden = false;
        sessionMessage.textContent = 'Tài khoản đã thay đổi. Hãy tải lại trang để xem hoạt động.';
        return;
      }
    } catch (error) {
      console.error('[MyPet] Không thể kiểm tra phiên để tải hoạt động.', error);
      groups.hidden = true;
      sessionMessage.hidden = false;
      sessionMessage.textContent = 'Không thể kiểm tra phiên đăng nhập. Hãy tải lại trang.';
      return;
    }
    groups.hidden = false;
    sessionMessage.hidden = true;
    sessionMessage.textContent = '';
    renderGroup('#activity-articles', 'bài viết', KnowledgeStorage.loadLocalPosts, (post) =>
      post.authorId === userId ? { text: post.title, href: `knowledge-detail.html?id=${encodeURIComponent(post.id)}` } : null);
    renderGroup('#activity-posts', 'tin cho nhận nuôi', () => readItems(AdoptionStorage.loadSavedPosts), (post) => {
      if (post.ownerId !== userId) return null;
      if (typeof post.id !== 'string' || !post.id || typeof post.name !== 'string' || !post.name.trim()) {
        throw new TypeError('Tin nhận nuôi không hợp lệ.');
      }
      return { text: post.name, href: `adoption-detail.html?id=${encodeURIComponent(post.id)}` };
    });
    renderGroup('#activity-applications', 'đơn nhận nuôi', () => readItems(AdoptionStorage.loadApplications), (application) => {
      if (application.applicantId !== userId) return null;
      if (typeof application.petName !== 'string' || !application.petName.trim()) {
        throw new TypeError('Đơn nhận nuôi không hợp lệ.');
      }
      const status = Object.hasOwn(ADOPTION_STATUSES, application.status)
        ? ADOPTION_STATUSES[application.status] : 'Trạng thái chưa xác định';
      return { text: `${application.petName} · ${status}` };
    });
  }

  render();
  window.addEventListener('storage', (event) => {
    if (event.key === null || [AccountStorage.sessionKey, KnowledgeStorage.storageKey, AdoptionStorage.postsKey, AdoptionStorage.applicationsKey].includes(event.key)) render();
  });
})();
