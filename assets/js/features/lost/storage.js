const LostStorage = (() => {
  const requestsKey = 'mypet_found_requests';
  const defaultVisibility = { name: true, breed: true, color: true, marks: true, chip: false };

  function readPetVisibility(petId) {
    const stored = localStorage.getItem(`mypet_public_visibility_${petId}`);
    const visibility = stored === null ? null : JSON.parse(stored);
    if (visibility === null) return { ...defaultVisibility };
    if (typeof visibility !== 'object' || Array.isArray(visibility)) {
      throw new TypeError('Quyền hiển thị không hợp lệ.');
    }
    for (const key of Object.keys(defaultVisibility)) {
      if (key in visibility && typeof visibility[key] !== 'boolean') {
        throw new TypeError('Quyền hiển thị không hợp lệ.');
      }
    }
    return { ...defaultVisibility, ...visibility };
  }

  function readVisibility(code) {
    const match = PETID_LOOKUP.find((pet) => pet.code === code);
    return match && match.ownerPetId ? readPetVisibility(match.ownerPetId) : { ...defaultVisibility };
  }

  function savePetVisibility(petId, visibility) {
    localStorage.setItem(`mypet_public_visibility_${petId}`, JSON.stringify(visibility));
  }

  function loadRequests() {
    const stored = localStorage.getItem(requestsKey);
    const requests = stored === null ? [] : JSON.parse(stored);
    if (!Array.isArray(requests)) throw new TypeError('Danh sách báo tìm thấy không hợp lệ.');
    return requests;
  }

  function saveRequests(requests) {
    localStorage.setItem(requestsKey, JSON.stringify(requests));
  }

  function addRequest(request) {
    saveRequests([request, ...loadRequests()].slice(0, 20));
  }

  return { readVisibility, readPetVisibility, savePetVisibility, loadRequests, saveRequests, addRequest };
})();
