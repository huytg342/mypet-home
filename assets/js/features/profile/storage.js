const ProfileStorage = (() => {
  const petsKey = (userId) => `mypet_pets_${userId}`;
  const migrationKey = 'mypet_demo_pets_v2_u1';

  function readPets(user) {
    const stored = localStorage.getItem(petsKey(user.id));
    const pets = stored === null
      ? [...DEFAULT_PETS, ...(user.id === 'u1' ? OWNER_DEMO_PETS : [])].map((pet) => ({ ...pet }))
      : JSON.parse(stored);
    if (!Array.isArray(pets)) throw new TypeError('Danh sách thú cưng không hợp lệ.');
    return { pets, isNew: stored === null };
  }

  function initializePets(user, data) {
    const migrate = user.id === 'u1' && localStorage.getItem(migrationKey) !== '1';
    if (migrate && !data.isNew) {
      const existingIds = new Set(data.pets.map((pet) => pet.id));
      data.pets.push(...OWNER_DEMO_PETS.filter((pet) => !existingIds.has(pet.id)).map((pet) => ({ ...pet })));
    }
    if (data.isNew || migrate) localStorage.setItem(petsKey(user.id), JSON.stringify(data.pets));
    if (migrate) localStorage.setItem(migrationKey, '1');
  }

  function savePets(user, pets) {
    localStorage.setItem(petsKey(user.id), JSON.stringify(pets));
  }

  return { readPets, initializePets, savePets };
})();
