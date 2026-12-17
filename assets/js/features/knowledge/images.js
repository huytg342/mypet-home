const KnowledgeImages = (() => {
  const images = {
    water: {
      src: 'assets/images/knowledge/cat-drinking-water.jpg',
      author: 'Rosentron',
      source: 'https://commons.wikimedia.org/wiki/File:Sparks-water.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    veterinary: {
      src: 'assets/images/knowledge/veterinarian-examining-dog.jpg',
      author: 'Shixart1985',
      source: 'https://commons.wikimedia.org/wiki/File:Close-up_of_a_veterinarian_examining_a_maltese_dog.jpg',
      license: 'CC BY 2.0',
      licenseUrl: 'https://creativecommons.org/licenses/by/2.0/'
    },
    dog: {
      src: 'assets/images/knowledge/golden-retriever.jpg',
      author: 'Moli2023',
      source: 'https://commons.wikimedia.org/wiki/File:Golden_retriever,_Argentina.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    cat: {
      src: 'assets/images/knowledge/british-shorthair.jpg',
      author: 'George E. Koronaios',
      source: 'https://commons.wikimedia.org/wiki/File:Female_British_Shorthair_cat_on_January_24,_2021.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    puppy: {
      src: 'assets/images/knowledge/sleeping-puppy.jpg',
      author: 'Jami430',
      source: 'https://commons.wikimedia.org/wiki/File:A_puppy_sleeps.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/'
    },
    hamster: {
      src: 'assets/images/knowledge/hamster.jpg',
      author: 'Madison Roy',
      source: 'https://commons.wikimedia.org/wiki/File:Burrowing_Hamster.jpg',
      license: 'CC BY-SA 4.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
      original: true
    },
    training: {
      src: 'assets/images/knowledge/dog-training.jpg',
      author: 'Elf tại English Wikipedia (Ellen Levy Finch)',
      source: 'https://commons.wikimedia.org/wiki/File:Dog_clicker_training.jpg',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/'
    }
  };
  const postImages = new Map([
    ['chai-long', images.dog],
    ['cho-con-moi', images.puppy],
    ['goc-ngu', images.puppy],
    ['meo-moi-ve-nha', images.cat],
    ['khai-bao-thu-cung', images.dog],
    ['lich-tiem-phong', images.veterinary],
    ['petid-la-gi', images.dog],
    ['the-qr-deo-o-dau', images.dog],
    ['mat-the-thi-sao', images.dog],
    ['dinh-duong-thu-cung', images.dog],
    ['huuan-luyen-thu-cung', images.training],
    ['vaccin-nhac-lich', images.veterinary],
    ['meo-uong-nuoc', images.water],
    ['tieu-chay-thu-cung', images.veterinary],
    ['ve-sinh-rang-meo', images.cat],
    ['hamster-an-gi', images.hamster],
    ['can-nang-meo', images.cat],
    ['cho-so-hai-tieng-on', images.dog],
    ['soc-nhiet-thu-cung', images.dog]
  ]);

  function render(post) {
    const image = post.source === 'local' ? null : postImages.get(post.id);
    if (!image) return '<div class="card__img card__img--warm">Ảnh minh họa</div>';
    const changes = image.original ? 'Ảnh được cắt khung khi hiển thị' : 'Ảnh đã được thu nhỏ và cắt khung khi hiển thị';
    return `<figure class="knowledge-image">
      <div class="card__img card__img--warm knowledge-image__frame">
        <span aria-hidden="true">Ảnh minh họa</span>
        <img src="${image.src}" alt="" loading="lazy">
      </div>
      <figcaption><a href="${image.source}">${image.author} / Wikimedia Commons</a> · <a href="${image.licenseUrl}" title="${changes}" aria-label="${image.license}; ${changes}">${image.license}</a></figcaption>
    </figure>`;
  }

  document.addEventListener('error', (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.closest('.knowledge-image__frame')) return;
    console.warn('[MyPet] Không thể tải ảnh minh họa.', image.src);
    image.remove();
  }, true);

  return { render };
})();
