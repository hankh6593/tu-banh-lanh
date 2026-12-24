// Nội dung nằm trong data.json. Mở index.html?preview để xem bản nháp chưa lưu của trang admin.
async function loadData() {
  if (new URLSearchParams(location.search).has('preview')) {
    try {
      const d = JSON.parse(localStorage.getItem('tbl-draft'));
      d.data.products.forEach((p) => { if (d.images[p.image]) p.image = d.images[p.image]; });
      const note = document.createElement('div');
      note.textContent = 'Bản xem thử, chưa lưu lên web';
      note.style.cssText = 'position:sticky;top:0;z-index:9;padding:10px;text-align:center;background:#2B2118;color:#fff;font:600 13px sans-serif';
      document.body.prepend(note);
      return d.data;
    } catch (e) { console.warn('Không có bản nháp', e); }
  }
  const { url, key } = window.TIEM || {};
  if (url && key) {
    try {
      const r = await fetch(url + '/rest/v1/site_content?id=eq.1&select=data', {
        cache: 'no-store', signal: AbortSignal.timeout(5000), headers: { apikey: key, Accept: 'application/vnd.pgrst.object+json' }
      });
      if (r.ok) return (await r.json()).data;
      console.warn('Supabase ' + r.status);
    } catch (e) { console.warn('Không gọi được Supabase, dùng bản dự phòng', e); }
  }
  const r = await fetch('data.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('data.json ' + r.status);
  return r.json();
}
loadData().then(({ shop: SHOP, products, layouts }) => {
  const PRODUCTS = products.filter((p) => p.visible !== false);
  if (!PRODUCTS.length) throw new Error('Chưa có món nào đang hiện');
  // bỏ món đang ẩn và các tầng trống
  const LAYOUTS = Object.fromEntries(Object.entries(layouts).map(([k, tiers]) => [k, tiers
    .map((t) => ({ label: t.label, ids: t.ids.filter((id) => PRODUCTS.some((p) => p.id === id)) }))
    .filter((t) => t.ids.length)]));
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const SWEET = { none: ['Không đường', '#7FB069'], diet: ['Đường ăn kiêng', '#8FB3E8'], fruit: ['Đường trái cây', '#E0735A'], nectar: ['Mật hoa', '#E7B04A'] };
  const ROLE = { 'Tạo ngọt': '#E7B04A', 'Nguyên liệu chính': '#E0735A', 'Hạt & ngũ cốc': '#7FB069', 'Hương vị': '#8FB3E8' };
  const MODES = [['cat', 'Loại bánh'], ['goal', 'Mục đích ăn'], ['sugar', 'Loại đường']];
  const PENDING = 'Đang cập nhật';
  const P = PRODUCTS, indexOf = (id) => P.findIndex((p) => p.id === id);
  const state = { i: 0, qty: 1, cart: 0, mode: 'cat', applied: '' };
  let cab = null, builtKey = '', ready = false;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ----- tìm kiếm (không phân biệt dấu)
  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const INDEX = P.map((p) => {
    const groups = Object.values(LAYOUTS).flat().filter((t) => t.ids.includes(p.id)).map((t) => t.label);
    return norm([p.name, p.desc, p.word, SWEET[p.sweet][0], p.fit.join(' '), groups.join(' '), p.ingredients.map((g) => g[0]).join(' ')].join(' '));
  });
  function find(q) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    return P.map((p, k) => k).filter((k) => words.every((w) => INDEX[k].includes(w)));
  }

  // ----- tủ bánh
  function currentLayout(hits) {
    const base = LAYOUTS[state.mode];
    if (!hits || !hits.length) return base;
    return base.map((t) => ({ label: t.label, ids: t.ids.filter((id) => hits.includes(indexOf(id))) })).filter((t) => t.ids.length);
  }
  function buildCabinet(layout) {
    const list = $('#item-list');
    list.replaceChildren();
    layout.forEach((t) => t.ids.forEach((id) => {
      const k = indexOf(id), b = el('button', '', t.label + ': ' + P[k].name);
      b.type = 'button'; b.dataset.k = k;
      b.onclick = () => select(k, true);
      list.append(b);
    }));
    if (document.body.classList.contains('no-3d')) return;
    // canvas mới cho mỗi lần xếp lại, để giải phóng hết bộ nhớ của tủ cũ
    const old = $('.cab3d');
    if (cab) { cab.dispose(); cab = null; }
    const canvas = old.cloneNode(false);
    canvas.style.opacity = '0';
    old.replaceWith(canvas);
    const n = layout.length, items = [];
    layout.forEach((t, d) => t.ids.forEach((id, c) => { const k = indexOf(id); items.push({ k, img: P[k].image, name: P[k].name, tier: n - 1 - d, col: c }); }));
    try {
      cab = makeCab(window.THREE, canvas, { tiers: layout.slice().reverse().map((t) => ({ label: t.label, count: t.ids.length })), items }, (k) => select(k, true));
      requestAnimationFrame(() => { canvas.style.opacity = '1'; });
    } catch (e) {
      console.error(e);
      document.body.classList.add('no-3d');
      list.classList.remove('sr-only');
    }
  }

  // ----- hiển thị
  function render() {
    const p = P[state.i], root = document.documentElement.style, sweet = SWEET[p.sweet];
    ['bg', 'ink', 'muted', 'line', 'card', 'word'].forEach((k) => root.setProperty('--' + k, p.theme[k]));
    root.setProperty('--dot', sweet[1]);
    $('#sweet').textContent = sweet[0];
    $('#name').textContent = p.name;
    $('#desc').textContent = p.desc;
    $('#price').textContent = p.price == null ? 'Giá đang cập nhật' : p.price.toLocaleString('vi-VN') + ' đ';
    $('#price').style.fontSize = p.price == null ? '26px' : '42px';
    $('#qty').textContent = state.qty;
    $('#cart').textContent = state.cart;
    $('#add').textContent = state.added ? 'Đã thêm ✓' : 'Thêm vào giỏ';
    $$('[data-t=name]').forEach((e) => { e.textContent = p.name; });
    $$('[data-t=ing-count]').forEach((e) => { e.textContent = p.ingredients.length; });
    $$('[data-nut]').forEach((e) => {
      const v = p.nutrition[e.dataset.nut];
      e.textContent = v == null ? PENDING : String(v).replace('.', ',') + (e.dataset.nut === 'gi' ? '' : ' g');
    });
    $$('.ings').forEach((box) => box.replaceChildren(...p.ingredients.map(([name, role], k) => {
      const c = el('div', 'ing'), r = el('small', '', role);
      r.style.setProperty('--role', ROLE[role]);
      c.append(el('i', '', String(k + 1).padStart(2, '0')), el('b', '', name), r);
      return c;
    })));
    $('#fit').replaceChildren(...p.fit.map((f) => {
      const e = el('span', 'fit');
      e.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10"></path></svg>';
      e.append(f);
      return e;
    }));
    $$('.word').forEach((e, k) => e.classList.toggle('on', k === state.i));
    $$('.slide').forEach((e, k) => {
      e.classList.toggle('on', k === state.i);
      e.classList.toggle('before', k < state.i);
      e.setAttribute('aria-hidden', k !== state.i);
    });
    $$('.mode').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === state.mode));

    const hits = state.applied ? find(state.applied) : null;
    $('#q-clear').hidden = !$('#q').value;
    $('#result').hidden = !(hits && hits.length);
    $('#no-result').hidden = !(hits && !hits.length);
    $('#applied').textContent = state.applied;
    if (hits) $('#result-text').textContent = 'Tìm thấy ' + hits.length + ' món cho “' + state.applied + '”' + (hits.length === 1 ? ' · xem chi tiết bên dưới' : '');

    if (!ready) return;
    const key = state.mode + '|' + (hits || []).join(',');
    if (key !== builtKey) { builtKey = key; buildCabinet(currentLayout(hits)); }
    if (cab) cab.setActive(state.i);
    $$('#item-list button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.k === state.i));
  }
  function set(patch) { Object.assign(state, patch); render(); }
  function toDetail() { $('#mon').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function select(k, scroll) {
    set({ i: (k + P.length) % P.length, qty: 1, added: false });
    if (scroll && window.innerWidth <= 900) toDetail();
  }

  // ----- khởi tạo
  P.forEach((p) => {
    $('#words').append(el('div', 'word', p.word));
    const img = el('img', 'slide');
    img.crossOrigin = 'anonymous'; img.src = p.image; img.alt = p.name;
    $('#slides').append(img);
  });
  MODES.forEach(([id, label]) => {
    const b = el('button', 'mode', label);
    b.type = 'button'; b.dataset.mode = id;
    b.onclick = () => set({ mode: id });
    $('#modes').append(b);
  });
  const contact = $('#contact'), parts = [];
  if (SHOP.zalo) { const a = el('a', '', 'Zalo: ' + SHOP.zalo); a.href = 'https://zalo.me/' + SHOP.zalo.replace(/\D/g, ''); parts.push(a); }
  if (SHOP.delivery) parts.push('Giao: ' + SHOP.delivery);
  if (/^https?:\/\//.test(SHOP.facebook)) { const a = el('a', '', 'Facebook'); a.href = SHOP.facebook; parts.push(a); }
  if (!parts.length) parts.push('Thông tin liên hệ đang cập nhật');
  parts.forEach((x, k) => { if (k) contact.append(' · '); contact.append(x); });

  const ACT = {
    clear: () => { $('#q').value = ''; set({ applied: '' }); },
    'pan-left': () => cab && cab.panBy(-1),
    'pan-right': () => cab && cab.panBy(1),
    inc: () => set({ qty: state.qty + 1 }),
    dec: () => set({ qty: Math.max(1, state.qty - 1) }),
    add: () => set({ cart: state.cart + state.qty, added: true }),
    prev: () => select(state.i - 1),
    next: () => select(state.i + 1)
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](); });
  $('#q').addEventListener('input', () => { $('#q-clear').hidden = !$('#q').value; });
  $('#search').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = $('#q').value.trim();
    $('#q').blur();
    if (!q) { set({ applied: '' }); return; }
    const hits = find(q), patch = { applied: q };
    if (hits.length && !hits.includes(state.i)) Object.assign(patch, { i: hits[0], qty: 1, added: false });
    set(patch);
    if (hits.length === 1) setTimeout(toDetail, 350);
  });

  render();
  // chờ font tải xong (tối đa 2,5 giây) rồi mới vẽ chữ lên tủ
  const fonts = document.fonts ? Promise.all([600, 700, 800].map((w) => document.fonts.load(w + " 20px 'Be Vietnam Pro'", 'Bánh nướng đường'))) : Promise.resolve();
  Promise.race([fonts.catch(() => {}), new Promise((r) => setTimeout(r, 2500))]).then(() => { ready = true; render(); });
}).catch((e) => {
  console.error(e);
  const m = document.createElement('p');
  m.textContent = 'Chưa tải được danh sách món. Bạn tải lại trang giúp tiệm nhé.';
  m.style.cssText = 'text-align:center;padding:24px';
  document.querySelector('#cab-box').replaceWith(m);
});
