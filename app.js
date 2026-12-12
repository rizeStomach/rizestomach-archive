const copy = {
  zh: {
    navHome:'首页', navArchive:'档案', navWorks:'作品',
    heroEyebrow:'个人档案 · 2026', heroTitle:'RizeStomach',
    explore:'浏览作品', heroCaption:'DESIGN · MUSIC · ME! · WRITING',
    stripLabel:'档案简介', stripText:'Design、ME!、Music 与 Writing，共同构成一份持续更新的个人档案。',
    worksTitle:'作品', worksSub:'来自文字、设计与收藏实践的代表性记录。',
    archiveTitle:'全部档案', archiveSub:'按内容、分类与年份浏览。',
    allCategories:'全部分类', writingCategory:'Writing', designCategory:'Design', meCategory:'ME!', musicCategory:'Music',
    loading:'正在载入档案…', search:'搜索档案…', empty:'暂时没有已发布的作品。',
    open:'查看项目', close:'关闭'
  },
  en: {
    navHome:'Home', navArchive:'Archive', navWorks:'Works',
    heroEyebrow:'PERSONAL ARCHIVE · 2026', heroTitle:'RizeStomach',
    explore:'Explore works', heroCaption:'DESIGN · MUSIC · ME! · WRITING',
    stripLabel:'ABOUT THIS ARCHIVE', stripText:'Design, ME!, Music and Writing, brought together as a growing personal archive.',
    worksTitle:'Works', worksSub:'Selected records across writing, design and collected practice.',
    archiveTitle:'Full archive', archiveSub:'Browse by title, category and year.',
    allCategories:'All categories', writingCategory:'Writing', designCategory:'Design', meCategory:'ME!', musicCategory:'Music',
    loading:'Loading archive…', search:'Search archive…', empty:'No published works yet.',
    open:'View project', close:'Close'
  }
};

let lang = localStorage.getItem('rize-lang') || 'zh';
let works = [];
let localContent = null;
let activeCategory = 'all';
const $ = selector => document.querySelector(selector);

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function title(work) {
  return lang === 'zh' ? (work.title_zh || work.title_en) : (work.title_en || work.title_zh);
}

function description(work) {
  return lang === 'zh' ? (work.description_zh || work.description_en) : (work.description_en || work.description_zh);
}

function resolveAssetUrl(value) {
  if (!value) return '';
  const raw = String(value).trim();
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (url.pathname.includes('/storage/v1/object/sign/')) {
        url.pathname = url.pathname.replace('/storage/v1/object/sign/', '/storage/v1/object/public/');
        url.search = '';
      }
      return url.href;
    } catch (_) {
      return raw;
    }
  }
  if (raw.startsWith('/')) return raw;
  return new URL(raw, document.baseURI).href;
}

function tr() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (copy[lang][key]) el.innerHTML = copy[lang][key];
  });
  $('#languageToggle').textContent = lang === 'zh' ? 'EN' : '中文';
  $('#searchInput').placeholder = copy[lang].search;
  $('#heroTagline').textContent = 'personal archive';
  render();
}

function workCard(work) {
  const coverUrl = resolveAssetUrl(work.cover_url);
  const media = work.category === 'Writing'
    ? ''
    : coverUrl
      ? `<img class="work-image" src="${esc(coverUrl)}" alt="" loading="lazy" decoding="async">`
      : `<div class="work-placeholder" data-category="${esc(work.category || '')}">${esc((work.category || 'ARCHIVE').toUpperCase())}</div>`;
  return `<article class="work-card${work.category === 'Writing' ? ' text-only-card' : ''}" tabindex="0" role="button" data-id="${esc(work.id)}">${media}
    <div class="work-info"><div><h3>${esc(title(work) || 'Untitled')}</h3><p>${esc((work.category || 'ARCHIVE').toUpperCase())}</p></div><span class="work-year">${esc(work.year || '—')}</span></div>
  </article>`;
}

function folderCard(category, subcategory, items) {
  const representative = items.find(item => item.cover_url) || items[0];
  const representativeCoverUrl = resolveAssetUrl(representative && representative.cover_url);
  const media = representativeCoverUrl
    ? `<img class="work-image" src="${esc(representativeCoverUrl)}" alt="" loading="lazy" decoding="async">`
    : `<div class="work-placeholder" data-category="${esc(category)}">${esc(category.toUpperCase())}</div>`;
  return `<article class="folder-card" tabindex="0" role="button" data-category="${esc(category)}" data-folder="${esc(subcategory)}">
    ${media}
    <div class="work-info"><div><h3>${esc(subcategory)}</h3><p>${esc(category.toUpperCase())} · ${items.length}</p></div><span class="work-year">FOLDER ↗</span></div>
  </article>`;
}

function bindCards() {
  document.querySelectorAll('.work-card').forEach(card => {
    const open = () => openDetail(works.find(work => String(work.id) === card.dataset.id));
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });
  document.querySelectorAll('.work-image, .detail-image').forEach(image => {
    image.addEventListener('error', () => {
      const fallback = document.createElement('div');
      fallback.className = 'work-placeholder';
      fallback.textContent = 'ARCHIVE';
      image.replaceWith(fallback);
    }, {once:true});
  });
  document.querySelectorAll('.folder-card').forEach(card => {
    const open = () => openFolder(card.dataset.category, card.dataset.folder);
    card.addEventListener('click', open);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        open();
      }
    });
  });
}

function initRevealAnimations() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.section-heading, .intro-strip, .work-card, .folder-card');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold:.12, rootMargin:'0px 0px -40px'});
  targets.forEach((target, index) => {
    if (!target.classList.contains('reveal-ready')) {
      target.classList.add('reveal-ready');
      target.style.transitionDelay = `${Math.min(index % 9, 5) * 45}ms`;
    }
    observer.observe(target);
  });
}

function initHeroMotion() {
  const hero = $('#home');
  const visual = hero && hero.querySelector('.hero-visual');
  const art = hero && hero.querySelector('.hero-art');
  if (!hero || !visual || !art) return;
  hero.querySelector('.hero-copy')?.classList.add('is-entered');
  visual.classList.add('is-entered');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches) return;
  let frame = null;
  hero.addEventListener('pointermove', event => {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = hero.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - .5;
      const y = (event.clientY - rect.top) / rect.height - .5;
      art.style.transform = `translate3d(${x * 8}px,${y * 6}px,0) scale(1.01)`;
      visual.style.transform = `translate3d(${x * -4}px,${y * -3}px,0)`;
    });
  });
  hero.addEventListener('pointerleave', () => {
    art.style.transform = '';
    visual.style.transform = '';
  });
}

function initImageLightbox() {
  const lightbox = $('#imageLightbox');
  const image = $('#lightboxImage');
  if (!lightbox || !image) return;
  document.querySelectorAll('.detail-image').forEach(detailImage => {
    detailImage.onclick = () => openImagePreview(detailImage.src, detailImage.alt);
  });
}

function openImagePreview(src, alt = '') {
  const lightbox = $('#imageLightbox');
  const image = $('#lightboxImage');
  if (!lightbox || !image || !src) return;
  image.src = src;
  image.alt = alt;
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
  $('.lightbox-close')?.focus();
}

function closeImagePreview() {
  const lightbox = $('#imageLightbox');
  if (!lightbox) return;
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden','true');
  if (!$('#detailModal').classList.contains('open')) document.body.style.overflow = '';
}

function filteredWorks(category = activeCategory) {
  const query = ($('#searchInput')?.value || '').trim().toLowerCase();
  return works.filter(work =>
    (category === 'all' || work.category === category) &&
    [work.title_en,work.title_zh,work.description_en,work.description_zh,work.category,work.subcategory,work.year]
      .join(' ').toLowerCase().includes(query)
  );
}

function render() {
  const allFolderGroups = getFolderGroups(activeCategory);
  const featured = allFolderGroups.slice(0, 9);
  $('#featuredWorks').innerHTML = featured.length
    ? featured.map(group => folderCard(group.category, group.subcategory, group.items)).join('')
    : `<div class="empty-state">${copy[lang].empty}</div>`;
  const query = ($('#searchInput')?.value || '').trim();
  if (query) {
    const filtered = filteredWorks();
    $('#archiveGrid').innerHTML = filtered.length
      ? filtered.map(workCard).join('')
      : `<div class="empty-state">${copy[lang].empty}</div>`;
  } else {
    const groups = getFolderGroups(activeCategory);
    const direct = works.filter(work =>
      (activeCategory === 'all' || work.category === activeCategory) &&
      !work.subcategory
    );
    const cards = [
      ...groups.map(group => folderCard(group.category, group.subcategory, group.items)),
      ...direct.map(workCard)
    ];
    $('#archiveGrid').innerHTML = cards.length
      ? cards.join('')
      : `<div class="empty-state">${copy[lang].empty}</div>`;
  }
  bindCards();
  updateCategoryFilter();
  initRevealAnimations();
}

function getFolderGroups(category = 'all') {
  const result = [];
  const categoryOrder = ['Design', 'Music', 'ME!', 'Writing'];
  const categories = category === 'all'
    ? categoryOrder.filter(name => works.some(work => work.category === name))
    : [category];
  for (const categoryName of categories) {
    const subcategories = [...new Set(
      works
        .filter(work => work.category === categoryName && work.subcategory)
        .map(work => work.subcategory)
    )];
    for (const subcategory of subcategories) {
      result.push({
        category: categoryName,
        subcategory,
        items: works.filter(work => work.category === categoryName && work.subcategory === subcategory)
      });
    }
  }
  return result;
}

function updateCategoryFilter() {
  const select = $('#categoryFilter');
  const current = select.value || 'all';
  const categories = [...new Set(works.map(work => work.category).filter(Boolean))];
  const categoryOrder = ['Design', 'Music', 'ME!', 'Writing'];
  const orderedCategories = categoryOrder.filter(category => categories.includes(category));
  const labels = {Writing: copy[lang].writingCategory, Design: copy[lang].designCategory, 'ME!': copy[lang].meCategory, Music: copy[lang].musicCategory};
  select.innerHTML = `<option value="all">${copy[lang].allCategories}</option>` +
    orderedCategories.map(category => `<option value="${esc(category)}">${esc(labels[category] || category)}</option>`).join('');
  select.value = categories.includes(current) ? current : 'all';
}

function openDetail(work) {
  if (!work) return;
  const coverUrl = resolveAssetUrl(work.cover_url);
  $('#detailContent').innerHTML = `${coverUrl ? `<img class="detail-image" src="${esc(coverUrl)}" alt="">` : ''}
    <div class="detail-copy">
      <p class="eyebrow">${esc(work.category || 'ARCHIVE')} / ${esc(work.year || '')}</p>
      <h2 id="detailTitle">${esc(title(work) || 'Untitled')}</h2>
      <p>${esc(description(work) || '')}</p>
      ${work.external_url ? `<a class="text-link" href="${esc(work.external_url)}" target="_blank" rel="noopener">${copy[lang].open} ↗</a>` : ''}
      ${work.file_url ? `<a class="text-link" href="${esc(work.file_url)}" target="_blank" rel="noopener">${lang === 'zh' ? '打开原始文件' : 'Open original'} ↗</a>` : ''}
    </div>`;
  $('#detailModal').classList.add('open');
  $('#detailModal').setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
  bindCards();
  initImageLightbox();
  $('.modal-close').focus();
}

function openFolder(category, subcategory) {
  const items = works.filter(work => work.category === category && work.subcategory === subcategory);
  $('#detailContent').innerHTML = `
    <div class="detail-copy folder-detail-heading">
      <p class="eyebrow">${esc(category)} / ${items.length} ITEMS</p>
      <h2 id="detailTitle">${esc(subcategory)}</h2>
    </div>
    <div class="folder-grid">${items.map(workCard).join('')}</div>`;
  $('#detailModal').classList.add('open');
  $('#detailModal').setAttribute('aria-hidden','false');
  document.body.style.overflow = 'hidden';
  $('.modal-close').focus();
  bindCards();
}

function closeDetail() {
  $('#detailModal').classList.remove('open');
  $('#detailModal').setAttribute('aria-hidden','true');
  document.body.style.overflow = '';
}

function loadLocalContent() {
  try {
    const request = new XMLHttpRequest();
    request.open('GET', 'content.json?v=20261213d', false);
    request.send(null);
    if (request.status < 200 || request.status >= 300) throw new Error('Could not load content.json');
    localContent = JSON.parse(request.responseText);
    works = (localContent.works || []).filter(work => work.published !== false);
  } catch (error) {
    localContent = {profile:{tagline:{en:'',zh:''},social:[]},about:{heading:{en:'',zh:''},text:{en:'',zh:''},details:[]}};
    works = [];
  }
}

async function load() {
  loadLocalContent();
  works = (localContent.works || []).filter(work => work.published !== false);
  tr();
}

$('#languageToggle').addEventListener('click', () => {
  lang = lang === 'en' ? 'zh' : 'en';
  localStorage.setItem('rize-lang',lang);
  tr();
});
$('#searchInput').addEventListener('input', render);
$('#categoryFilter').addEventListener('change', event => {
  activeCategory = event.target.value;
  $('#archiveGrid').classList.add('is-changing');
  render();
  setTimeout(() => $('#archiveGrid').classList.remove('is-changing'), 320);
});
document.querySelectorAll('[data-close]').forEach(el => el.addEventListener('click', closeDetail));
document.querySelectorAll('.category-pill').forEach(button => button.addEventListener('click', () => {
  activeCategory = button.dataset.category;
  document.querySelectorAll('.category-pill').forEach(pill => pill.classList.toggle('active', pill === button));
  $('#categoryFilter').value = activeCategory === 'all' ? 'all' : activeCategory;
  $('#archiveGrid').classList.add('is-changing');
  render();
  setTimeout(() => $('#archiveGrid').classList.remove('is-changing'), 320);
}));
$('#menuButton').addEventListener('click', () => {
  const open = $('#menuButton').classList.toggle('open');
  $('#menuButton').setAttribute('aria-expanded', String(open));
  $('#mainNav').classList.toggle('open', open);
});
document.querySelectorAll('.topnav a').forEach(link => link.addEventListener('click', () => {
  $('#menuButton').classList.remove('open');
  $('#menuButton').setAttribute('aria-expanded','false');
  $('#mainNav').classList.remove('open');
}));
document.querySelector('[data-lightbox-close]').addEventListener('click', closeImagePreview);
$('#imageLightbox').addEventListener('click', event => {
  if (event.target === $('#imageLightbox')) closeImagePreview();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if ($('#imageLightbox').classList.contains('open')) closeImagePreview();
    else closeDetail();
  }
});
$('#footerYear').textContent = new Date().getFullYear();
tr();
load();
window.addEventListener('load', () => {
  setTimeout(() => {
    if (localContent) tr();
    initHeroMotion();
    initRevealAnimations();
  }, 300);
});

const navSections = [...document.querySelectorAll('main section[id]')];
window.addEventListener('scroll', () => {
  const marker = window.scrollY + 180;
  let current = 'home';
  navSections.forEach(section => {
    if (section.offsetTop <= marker) current = section.id;
  });
  document.querySelectorAll('.topnav a').forEach(link => {
    link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
  });
}, {passive:true});
