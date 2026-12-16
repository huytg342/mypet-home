const AccountStorage = (() => {
  const sessionKey = 'mypet_session';
  const usersKey = 'mypet_users';

  function readSession() {
    const raw = localStorage.getItem(sessionKey);
    if (raw === null) return null;
    const session = JSON.parse(raw);
    if (!session || typeof session !== 'object' || Array.isArray(session)
      || typeof session.id !== 'string' || !session.id) {
      throw new TypeError('Phiên đăng nhập không hợp lệ.');
    }
    return session;
  }

  function readUsers() {
    const raw = localStorage.getItem(usersKey);
    const users = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(users) || users.some((user) => !user || typeof user !== 'object'
      || Array.isArray(user) || typeof user.id !== 'string' || !user.id)
      || new Set(users.map((user) => user.id)).size !== users.length) {
      throw new TypeError('Danh sách tài khoản không hợp lệ.');
    }
    return users;
  }

  function saveProfile(userId, originalAccount, changes) {
    const session = readSession();
    if (!session || session.id !== userId) return { status: 'session-changed' };
    const users = readUsers();
    const index = users.findIndex((item) => item.id === userId);
    const currentAccount = index < 0 ? null : users[index];
    if (JSON.stringify(currentAccount) !== JSON.stringify(originalAccount)) return { status: 'conflict' };
    if (users.some((item) => item.id !== userId && typeof item.email === 'string'
      && item.email.trim().toLocaleLowerCase() === changes.email.toLocaleLowerCase())) {
      return { status: 'duplicate-email' };
    }
    const savedAccount = { ...(currentAccount || session), ...changes };
    if (index < 0) users.push(savedAccount);
    else users[index] = savedAccount;
    localStorage.setItem(usersKey, JSON.stringify(users));

    const updatedSession = { ...session, ...changes };
    delete updatedSession.demoPassword;
    try {
      localStorage.setItem(sessionKey, JSON.stringify(updatedSession));
    } catch (error) {
      console.error('[MyPet] Đã lưu tài khoản nhưng không thể cập nhật phiên.', error);
      return { status: 'partial', account: savedAccount };
    }
    return { status: 'saved', account: savedAccount, session: updatedSession };
  }

  return { readSession, readUsers, saveProfile, sessionKey, usersKey };
})();
