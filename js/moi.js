(async function () {
  const $ = (s) => document.querySelector(s);
  const SWEET = { none: 'Không đường', diet: 'Đường ăn kiêng', fruit: 'Đường trái cây', nectar: 'Mật hoa' };
  const MODES = { cat: 'Loại bánh', goal: 'Mục đích ăn', sugar: 'Loại đường' };
  const NUT = { sugar: ['Đường / 100g', ' g'], carb: ['Carb / phần ăn', ' g'], gi: ['Chỉ số GI', ''], weight: ['Khối lượng', ' g'] };
  function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }

  async function load() {
    const { url, key } = window.TIEM || {};
    if (url && key) {
      try {
        const r = await fetch(url + '/rest/v1/site_content?id=eq.1&select=data', { cache: 'no-store', signal: AbortSignal.timeout(5000), headers: { apikey: key, Accept: 'application/vnd.pgrst.object+json' } });
        if (r.ok) return (await r.json()).data;
      } catch (e) { console.warn('Dùng bản dự phòng', e); }
    }
    const r = await fetch('data.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }
  let data;
  try { data = await load(); } catch (e) {
    console.error(e); $('#sections').append(el('p', 'wrap', 'Chưa tải được danh sách món. Bạn tải lại trang giúp tiệm nhé.')); return;
  }
  const shop = data.shop, P = data.products.filter((p) => p.visible !== false), byId = (id) => P.find((p) => p.id === id);
  const state = { mode: 'cat', q: '', cart: 0, qty: 1, order: [] };
  const price = (p) => p.price == null ? 'Giá đang cập nhật' : p.price.toLocaleString('vi-VN') + ' đ';

  const norm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const index = new Map(P.map((p) => [p.id, norm([p.name, p.desc, SWEET[p.sweet], p.fit.join(' '), p.ingredients.map((g) => g[0]).join(' '),
    Object.values(data.layouts).flat().filter((t) => t.ids.includes(p.id)).map((t) => t.label).join(' ')].join(' '))]));
  const find = (q) => { const w = norm(q).split(/\s+/).filter(Boolean); return P.filter((p) => w.every((x) => index.get(p.id).includes(x))); };

  // ----- chữ khổng lồ: chọn cách ngắt dòng cho chữ to nhất mà vừa bề ngang
  const ruler = document.createElement('canvas').getContext('2d');
  function fitWord(box, label, width, max, maxLines) {
    const words = label.toUpperCase().split(/\s+/).filter((w) => w !== '·');
    ruler.font = "900 100px 'Work Sans', sans-serif";
    const w = (t) => ruler.measureText(t).width - 4 * t.length; // trừ khoảng cách chữ -.04em
    let best = null;
    const tryCuts = (lines, rest) => {
      if (!rest.length) {
        const size = Math.min(max, width / Math.max(...lines.map(w)) * 100);
        // nhiều dòng hơn chỉ đáng khi chữ to hơn hẳn
        const score = size / Math.pow(lines.length, 0.45) - Math.max(...lines.map(w)) / 1e4; // bằng nhau thì chọn dòng cân hơn
        if (!best || score > best.score) best = { lines, size, score };
        return;
      }
      if (lines.length === maxLines) return;
      for (let k = 1; k <= rest.length; k++) tryCuts([...lines, rest.slice(0, k).join(' ')], rest.slice(k));
    };
    tryCuts([], words);
    box.replaceChildren(...best.lines.map((t) => el('span', '', t)));
    box.style.fontSize = best.size + 'px';
    box.parentElement.style.setProperty('--fs', best.size + 'px');
    return best.size;
  }
  function fitAll() {
    const small = innerWidth <= 800, W = document.documentElement.clientWidth;
    document.querySelectorAll('.shelf .word').forEach((b) => {
      const w = (small ? W : Math.min(W, 1400)) - 16;
      if (small) return fitWord(b, b.dataset.label, w, 170, 2);
      // máy tính: ưu tiên một dòng để thấy bánh ngay màn hình đầu
      if (fitWord(b, b.dataset.label, w, 333, 1) < 150) fitWord(b, b.dataset.label, w, 180, 2);
    });
    const b = $('#i-word');
    if ($('#item').open) fitWord(b, b.dataset.label, b.parentElement.clientWidth, small ? 150 : 260, 3);
  }

  // ----- danh sách
  function card(p) {
    const img = el('img'); img.src = p.image; img.alt = ''; 
    const b = el('button', '', img, el('span', 'name', p.name), el('span', 'cap', SWEET[p.sweet]), el('span', 'cap', price(p)));
    b.type = 'button'; b.onclick = () => { location.hash = p.id; };
    return el('li', '', b);
  }
  function draw() {
    const hits = state.q ? find(state.q) : P, box = $('#sections');
    $('#modes').replaceChildren(...Object.entries(MODES).map(([k, l]) => {
      const b = el('button', '', l); b.type = 'button'; b.setAttribute('aria-pressed', k === state.mode);
      b.onclick = () => { state.mode = k; draw(); $('#modes').children[Object.keys(MODES).indexOf(k)].focus({ preventScroll: true }); };
      return b;
    }));
    $('#found').hidden = !state.q || !hits.length;
    $('#found-text').textContent = 'Tìm thấy ' + hits.length + ' món cho “' + state.q + '”.';
    if (!hits.length) {
      const b = el('button', 'btn', 'Xem tất cả món'); b.type = 'button'; b.onclick = clear;
      const n = el('div', 'wrap none', el('p', '', 'Chưa có món nào khớp với “' + state.q + '”'), b); n.setAttribute('role', 'status');
      box.replaceChildren(n); state.order = P; return;
    }
    const tiers = data.layouts[state.mode].map((t) => ({ label: t.label, items: t.ids.map(byId).filter((p) => p && hits.includes(p)) })).filter((t) => t.items.length);
    state.order = tiers.flatMap((t) => t.items);
    box.replaceChildren(...tiers.map((t, k) => {
      const word = el('div', 'word'); word.dataset.label = t.label; word.setAttribute('aria-hidden', 'true');
      const list = el('ul', 'items wrap', ...t.items.map(card));
      list.style.setProperty('--n', Math.max(3, Math.min(4, t.items.length)));
      return el('section', 'shelf', el('h2', 'sr', t.label), word, list);
    }));
    fitAll();
  }
  function clear() { state.q = ''; $('#q').value = ''; draw(); }
  $('#clear').onclick = clear;
  $('#search').onsubmit = (e) => {
    e.preventDefault(); state.q = $('#q').value.trim(); $('#q').blur(); draw();
    const h = state.q ? find(state.q) : [];
    if (h.length === 1) location.hash = h[0].id; // chỉ một món thì mở luôn
  };
  $('#q').addEventListener('input', () => { if (!$('#q').value && state.q) clear(); });

  // ----- chi tiết món (địa chỉ có #ten-mon nên nút Back của điện thoại đóng được)
  const dlg = $('#item');
  function show() {
    const p = byId(decodeURIComponent(location.hash.slice(1)));
    if (!p) { if (dlg.open) dlg.close(); document.body.style.overflow = ''; return; }
    state.qty = 1; $('#i-qty').textContent = 1; $('#i-add').textContent = 'Thêm vào giỏ';
    $('#i-word').dataset.label = p.word || p.name;
    $('#i-word').style.color = Math.max(0, data.layouts.cat.findIndex((t) => t.ids.includes(p.id))) % 2 ? 'var(--butter)' : 'var(--teal)';
    $('#i-img').src = p.image; $('#i-img').alt = p.name;
    $('#i-sweet').textContent = SWEET[p.sweet]; $('#i-name').textContent = p.name; $('#i-desc').textContent = p.desc; $('#i-price').textContent = price(p);
    $('#i-ing').replaceChildren(...p.ingredients.map(([n, r]) => el('li', '', n, el('small', '', r))));
    $('#i-nut').replaceChildren(...Object.entries(NUT).map(([k, [l, u]]) => el('div', '', el('dt', '', l), el('dd', '', p.nutrition[k] == null ? 'Đang cập nhật' : String(p.nutrition[k]).replace('.', ',') + u))));
    $('#i-fit').textContent = p.fit.join(', ') || 'Đang cập nhật';
    if (!dlg.open) dlg.showModal();
    document.body.style.overflow = 'hidden'; dlg.scrollTop = 0; fitAll();
  }
  const close = () => { history.pushState(null, '', location.pathname + location.search); show(); };
  const step = (d) => {
    const list = state.order.length ? state.order : P, k = list.findIndex((p) => p.id === decodeURIComponent(location.hash.slice(1)));
    history.replaceState(null, '', '#' + list[(k + d + list.length) % list.length].id); show();
  };
  $('#i-close').onclick = close; dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  $('#i-prev').onclick = () => step(-1); $('#i-next').onclick = () => step(1);
  $('#i-inc').onclick = () => { $('#i-qty').textContent = ++state.qty; };
  $('#i-dec').onclick = () => { state.qty = Math.max(1, state.qty - 1); $('#i-qty').textContent = state.qty; };
  $('#i-add').onclick = () => { state.cart += state.qty; $('#cart').textContent = state.cart; $('#i-add').textContent = 'Đã thêm ' + state.qty + ' món'; };
  addEventListener('hashchange', show); addEventListener('popstate', show);

  const contact = [];
  if (shop.zalo) { const a = el('a', '', 'Zalo ' + shop.zalo); a.href = 'https://zalo.me/' + shop.zalo.replace(/\D/g, ''); contact.push(a); }
  if (shop.delivery) contact.push('Giao ' + shop.delivery);
  if (/^https?:\/\//.test(shop.facebook)) { const a = el('a', '', 'Facebook'); a.href = shop.facebook; contact.push(a); }
  contact.forEach((x, k) => $('#contact').append(k ? ', ' : '', x));

  draw(); show();
  let last = innerWidth; addEventListener('resize', () => { if (innerWidth !== last) { last = innerWidth; fitAll(); } });
  if (document.fonts) document.fonts.load("900 100px 'Work Sans'", 'MỨT BÁNH NƯỚNG').then(fitAll, () => {});
})();
