const VetsStorage = (() => {
  const appointmentsKey = 'mypet_appointments';

  function loadAppointments() {
    const stored = localStorage.getItem(appointmentsKey);
    const appointments = stored === null ? [] : JSON.parse(stored);
    if (!Array.isArray(appointments)) throw new TypeError('Danh sách lịch hẹn không hợp lệ.');
    return appointments;
  }

  function saveAppointments(appointments) {
    localStorage.setItem(appointmentsKey, JSON.stringify(appointments));
  }

  function addAppointment(appointment) {
    saveAppointments([appointment, ...loadAppointments()].slice(0, 50));
  }

  function loadOwner() {
    const stored = localStorage.getItem('mypet_owner');
    const owner = stored === null ? {} : JSON.parse(stored);
    if (!owner || typeof owner !== 'object' || Array.isArray(owner)) {
      throw new TypeError('Thông tin chủ nuôi không hợp lệ.');
    }
    return owner;
  }

  return { loadAppointments, saveAppointments, addAppointment, loadOwner };
})();
