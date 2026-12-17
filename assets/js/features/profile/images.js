const PetDemoImages = (() => {
  const images = {
    milo: ['assets/images/knowledge/golden-retriever.jpg', 'Moli2023', 'https://commons.wikimedia.org/wiki/File:Golden_retriever,_Argentina.jpg', 'by-sa/4.0'],
    mochi: ['assets/images/knowledge/british-shorthair.jpg', 'George E. Koronaios', 'https://commons.wikimedia.org/wiki/File:Female_British_Shorthair_cat_on_January_24,_2021.jpg', 'by-sa/4.0'],
    bong: ['assets/images/pets/rabbit.jpg', 'Kippo44', 'https://commons.wikimedia.org/wiki/File:Black_white_domesticated_rabbit;_unknown_breed.jpg', 'by-sa/4.0'],
    nala: ['assets/images/pets/corgi.jpg', 'Mrkoww', 'https://commons.wikimedia.org/wiki/File:Tan_Pembroke_Welsh_Corgi.jpg', 'by/4.0'],
    luna: ['assets/images/knowledge/cat-drinking-water.jpg', 'Rosentron', 'https://commons.wikimedia.org/wiki/File:Sparks-water.jpg', 'by-sa/4.0'],
    leo: ['assets/images/pets/poodle.jpg', 'Tufacave', 'https://commons.wikimedia.org/wiki/File:Maisiepuppydog.jpg', 'by-sa/3.0'],
    coco: ['assets/images/pets/tabby.jpg', 'Alvesgaspar', 'https://commons.wikimedia.org/wiki/File:Cat_August_2010-4.jpg', 'by-sa/3.0'],
    tieu: ['assets/images/pets/white-pomeranian.jpg', 'Boredathome101', 'https://commons.wikimedia.org/wiki/File:White_Pomeranian.jpg', 'by-sa/4.0'],
    dau: ['assets/images/pets/lop-rabbit.jpg', 'Peter Jung', 'https://commons.wikimedia.org/wiki/File:Miniature_Lop_-_UK_NL.jpg', 'zero/1.0'],
    su: ['assets/images/pets/longhair-cat.jpg', 'Fanta3', 'https://commons.wikimedia.org/wiki/File:Katze_Britisch_Langhaar_%E2%80%93_Creme.jpg', 'by-sa/4.0']
  };
  const demoPets = [...DEFAULT_PETS, ...OWNER_DEMO_PETS];

  function get(pet) {
    const original = demoPets.find((item) => item.id === pet.id);
    const hasPhoto = Object.keys(pet).some((key) => /^(photo|image|avatar)(url|uri|src|data)?$/i.test(key) && pet[key]);
    if (!original || hasPhoto || !['name', 'species', 'breed', 'color'].every((key) => pet[key] === original[key])) return null;
    return images[pet.id] || null;
  }

  function image(photo) {
    return photo ? `<img src="${photo[0]}" alt="">` : '';
  }

  function credit(photo) {
    if (!photo) return '';
    const license = photo[3] === 'zero/1.0' ? 'CC0 1.0' : `CC ${photo[3].replace('/', ' ').toUpperCase()}`;
    const licenseUrl = photo[3] === 'zero/1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : `https://creativecommons.org/licenses/${photo[3]}/`;
    return `<p class="pet-photo-credit"><a href="${photo[2]}">${photo[1]} / Wikimedia Commons</a> · <a href="${licenseUrl}" title="Ảnh đã được thu nhỏ và cắt khung khi hiển thị" aria-label="${license}; ảnh đã được thu nhỏ và cắt khung khi hiển thị">${license}</a></p>`;
  }

  document.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.closest('.petc__img, .pet-head__photo, .petid-public-profile__image')) return;
    console.warn('[MyPet] Không thể tải ảnh minh họa thú cưng.', image.src);
    const container = image.closest('.petc, .pet-head__visual, .petid-public-profile__visual');
    const caption = container && container.querySelector('.pet-photo-credit');
    if (caption) caption.hidden = true;
    const note = container && container.querySelector('.petid-public-profile__photo-note');
    if (note) note.hidden = true;
    image.remove();
  }, true);

  return { get, image, credit };
})();
