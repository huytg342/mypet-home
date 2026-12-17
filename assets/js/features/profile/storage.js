const ProfileStorage = (() => {
  const petsKey = (userId) => `mypet_pets_${userId}`;
  const migrationKey = 'mypet_demo_pets_v2_u1';
  const petIdMigrationKey = 'mypet_demo_petids_v1_u1';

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
    const migratePetIds = user.id === 'u1' && localStorage.getItem(petIdMigrationKey) !== '1';
    if (migrate && !data.isNew) {
      const existingIds = new Set(data.pets.map((pet) => pet.id));
      data.pets.push(...OWNER_DEMO_PETS.filter((pet) => !existingIds.has(pet.id)).map((pet) => ({ ...pet })));
    }
    if (migratePetIds && !data.isNew) {
      for (const sample of OWNER_DEMO_PETS.filter((pet) => pet.hasId)) {
        const oldSample = { ...sample, code: 'Chưa kích hoạt', hasId: false, cta: 'Đăng ký PetID', ctaHref: 'add-pet.html' };
        const pet = data.pets.find((item) => item && item.id === sample.id);
        const unchanged = pet && Object.keys(oldSample).every((key) => pet[key] === oldSample[key]);
        if (unchanged && !data.pets.some((item) => item && item !== pet && item.code === sample.code)) {
          Object.assign(pet, { code: sample.code, hasId: true, cta: sample.cta, ctaHref: sample.ctaHref });
        }
      }
    }
    if (data.isNew || migrate || migratePetIds) localStorage.setItem(petsKey(user.id), JSON.stringify(data.pets));
    if (migrate) localStorage.setItem(migrationKey, '1');
    if (migratePetIds) localStorage.setItem(petIdMigrationKey, '1');
  }

  function savePets(user, pets) {
    localStorage.setItem(petsKey(user.id), JSON.stringify(pets));
  }

  return { readPets, initializePets, savePets };
})();
