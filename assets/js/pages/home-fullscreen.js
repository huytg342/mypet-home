/* =========================================================
   BANNER PHỦ KÍN MÀN HÌNH + CHUYỂN CẢNH BẰNG GSAP (bản thử)
   Dùng ở: trang chủ (index.html) và trang Đại sứ (ambassadors.html).
   Trang nào muốn dùng cần có: .first-screen .hero, .hero__shade, .quick-wrap, #home-rest (bao phần nội dung còn lại).
   Dùng GSAP + plugin Observer (miễn phí, nạp từ CDN ở cuối mỗi trang).
   - Observer: gộp tín hiệu cuộn của chuột, bàn di, màn hình cảm ứng thành 1 "ý định" lên / xuống,
     bỏ qua cú cuộn quá nhỏ (tolerance) → không bị kích hoạt nhầm.
   - gsap.timeline: chạy hiệu ứng chuyển cảnh (nội dung mờ → rõ, nhích lên; banner tối dần).

   2 trạng thái:
   - Ở BANNER: chỉ thấy banner, trang đứng yên. Cuộn / vuốt xuống, phím ↓ PageDown Space
     → nội dung hiện ngay tại chỗ banner, rồi banner được GỠ khỏi trang.
   - Ở NỘI DUNG: trang cuộn bình thường. Banner đã gỡ nên cuộn lên không lộ một phần banner.
     Đã ở đầu trang mà cuộn / vuốt lên tiếp, phím ↑ PageUp Home → banner hiện lại.

   Gỡ bản thử ở 1 trang: xóa script nhỏ trong <head>, 3 thẻ <script> GSAP + file này ở cuối trang đó
   (CSS html.home-fs trong style.css không còn tác dụng khi không có class home-fs).
   ========================================================= */
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('home-fs')) return;                       // máy bật "giảm chuyển động": giữ trang như cũ
  if (!window.gsap || !window.Observer) { root.classList.remove('home-fs'); return; }   // không tải được GSAP: về như cũ
  gsap.registerPlugin(Observer);

  const DURATION = 0.8;   // giây: nội dung nhích lên
  const FADE = 0.5;       // giây: nội dung mờ → rõ (nhanh hơn để gần như không thấy banner)
  const RISE = 40;        // px: quãng nhích lên
  const QUIET_MS = 250;   // sau khi chuyển: bỏ qua phần cuộn "trôi theo quán tính" của bàn di

  const hero = $('.first-screen .hero');
  const shade = $('.hero__shade');
  const cover = [$('.quick-wrap'), $('#home-rest')];   // phần nội dung hiện lên phủ chỗ banner
  const IGNORE = '.mega, .dropdown__menu, input, textarea, select';
  let heroMode = true;
  let animating = false;
  let quietUntil = 0;
  let disabled = false;
  let transition;

  // Ở banner: cuộn / vuốt xuống → sang nội dung. (wheelSpeed -1 để chuột và vuốt cùng chiều: "lên" = đi tiếp)
  const heroObs = Observer.create({
    target: window, type: 'wheel,touch', wheelSpeed: -1, tolerance: 10, ignore: IGNORE,
    onUp: () => showContent()
  });
  // Ở nội dung: chỉ khi đang ở đầu trang mà cuộn / vuốt lên → banner hiện lại
  const topObs = Observer.create({
    target: window, type: 'wheel,touch', wheelSpeed: -1, tolerance: 10, ignore: IGNORE,
    onDown: () => { if (window.scrollY <= 0 && performance.now() > quietUntil) showHero(); }
  });
  topObs.disable();

  function setMode(onHero) {
    heroMode = onHero;
    if (onHero) { topObs.disable(); heroObs.enable(); } else { heroObs.disable(); topObs.enable(); }
  }

  // Banner → nội dung
  function showContent() {
    if (disabled || !heroMode || animating) return;
    animating = true;
    root.classList.add('home-locked');
    const h = hero.offsetHeight;
    gsap.set(cover, { y: RISE - h, opacity: 0 });        // đặt sẵn nội dung đúng chỗ banner (thấp hơn 40px), trong suốt
    transition = gsap.timeline({
      onComplete: () => {
        hero.hidden = true;                                // gỡ banner…
        gsap.set(cover, { clearProps: 'transform,opacity' });   // …bỏ dịch chuyển cùng lúc → màn hình không đổi
        gsap.set(shade, { opacity: 0 });
        window.scrollTo(0, 0);
        root.classList.remove('home-locked');
        animating = false;
        quietUntil = performance.now() + QUIET_MS;
        setMode(false);
      }
    })
      .to(cover, { y: -h, duration: DURATION, ease: 'power3.out' }, 0)
      .to(cover, { opacity: 1, duration: FADE, ease: 'power2.out' }, 0)
      .to(shade, { opacity: 0.5, duration: DURATION, ease: 'power2.out' }, 0);
  }

  // Nội dung → banner
  function showHero() {
    if (disabled || heroMode || animating) return;
    animating = true;
    root.classList.add('home-locked');
    window.scrollTo(0, 0);
    hero.hidden = false;                                   // đặt banner lại phía trên…
    const h = hero.offsetHeight;
    gsap.set(cover, { y: -h, opacity: 1 });               // …nội dung vẫn phủ đúng chỗ → màn hình chưa đổi gì
    gsap.set(shade, { opacity: 0.5 });
    transition = gsap.timeline({
      onComplete: () => {
        gsap.set(cover, { clearProps: 'transform,opacity' });   // đưa nội dung về chỗ cũ (dưới banner)
        root.classList.remove('home-locked');
        animating = false;
        setMode(true);
      }
    })
      .to(cover, { y: RISE - h, duration: DURATION, ease: 'power3.out' }, 0)
      .to(cover, { opacity: 0, duration: FADE, ease: 'power2.out' }, 0)
      .to(shade, { opacity: 0, duration: DURATION, ease: 'power2.out' }, 0);
  }

  // Gỡ banner ngay (không hiệu ứng), giữ nguyên chỗ đang xem
  function dropHero(scrollY) {
    const h = hero.offsetHeight;
    hero.hidden = true;
    window.scrollTo(0, Math.max(0, scrollY - h));
    setMode(false);
  }

  window.addEventListener('mypet-motion-change', () => {
    if (disabled || !UserSettings.prefersReducedMotion()) return;
    disabled = true;
    const previousTop = cover[1].getBoundingClientRect().top;
    if (transition) transition.kill();
    heroObs.disable();
    topObs.disable();
    hero.hidden = false;
    gsap.set([...cover, shade], { clearProps: 'transform,opacity' });
    root.classList.remove('home-fs', 'home-locked');
    window.scrollBy(0, cover[1].getBoundingClientRect().top - previousTop);
  });

  // Chặn trang tự cuộn khi đang ở banner / đang chuyển / vừa chuyển xong.
  // Tự chặn wheel + touchmove (không chặn touchstart) để vẫn bấm được nút trên banner bằng điện thoại.
  const blockScroll = (e) => {
    if (disabled) return;
    if (e.target.closest && e.target.closest(IGNORE)) return;
    if ((heroMode || animating || performance.now() < quietUntil) && e.cancelable) e.preventDefault();
  };
  window.addEventListener('wheel', blockScroll, { passive: false });
  window.addEventListener('touchmove', blockScroll, { passive: false });

  // Bàn phím
  window.addEventListener('keydown', (e) => {
    if (disabled) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t.closest && t.closest(IGNORE)) return;
    if (e.key === ' ' && t.closest && t.closest('a, button, [role="tab"]')) return;   // Space trên nút là để bấm nút
    const down = ['ArrowDown', 'PageDown', 'End'].includes(e.key) || (e.key === ' ' && !e.shiftKey);
    const up = ['ArrowUp', 'PageUp', 'Home'].includes(e.key) || (e.key === ' ' && e.shiftKey);
    if (!down && !up) return;
    if (animating) { e.preventDefault(); return; }
    if (heroMode && down) { e.preventDefault(); showContent(); }
    else if (!heroMode && up && window.scrollY <= 0) { e.preventDefault(); showHero(); }
  });

  // Đang ở banner mà trang vẫn bị cuộn (kéo thanh cuộn, Tab tới nút bên dưới, Ctrl+F…) → chuyển hẳn sang nội dung
  window.addEventListener('scroll', () => {
    if (!disabled && heroMode && !animating && window.scrollY > 0) dropHero(window.scrollY);
  });

  // Mở trang: luôn bắt đầu ở banner; riêng link có #… tới một khối nội dung (VD index.html#blog) thì vào thẳng nội dung
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const anchor = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (anchor && !anchor.contains(hero) && !hero.contains(anchor)) {
    dropHero(0);
    anchor.scrollIntoView();
  } else {
    window.scrollTo(0, 0);
  }

  // Để file thử nghiệm đọc được trạng thái (không ảnh hưởng gì tới trang)
  window.homeFullscreen = { get heroMode() { return heroMode; }, get animating() { return animating; }, showContent, showHero };
})();
