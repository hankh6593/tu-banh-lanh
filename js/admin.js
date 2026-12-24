(function () {
  const REPO = 'hankh6593/tu-banh-lanh', BRANCH = 'main', API = 'https://api.github.com/repos/' + REPO;
  const SWEET = { none: 'Không đường', diet: 'Đường ăn kiêng', fruit: 'Đường trái cây', nectar: 'Mật hoa' };
  const ROLES = ['Nguyên liệu chính', 'Tạo ngọt', 'Hạt & ngũ cốc', 'Hương vị'];
  const FITS = ['Người ăn healthy', 'Mẹ bầu TĐTK', 'Người tiểu đường'];
  const MODES = { cat: 'Loại bánh', goal: 'Mục đích ăn', sugar: 'Loại đường' };
  const NUT = { sugar: 'Đường / 100g (g)', carb: 'Carb / phần ăn (g)', gi: 'Chỉ số GI', weight: 'Khối lượng (g)' };
  const DRAFT = 'tbl-draft', TOKEN = 'tbl-token';
  const $ = (s) => document.querySelector(s), view = $('#view');
  // images: ảnh mới chưa lưu, đường dẫn -> dataURL. baseSha: phiên bản data.json lúc mở, để phát hiện sửa trùng.
  let data, images = {}, baseSha = '', savedJson = '', saving = false, askDraft = null;

  const store = {
    get: (s, k) => { try { return s().getItem(k); } catch (e) { return null; } },
    set: (s, k, v) => { try { v == null ? s().removeItem(k) : s().setItem(k, v); return true; } catch (e) { return false; } }
  };
  const local = () => localStorage, session = () => sessionStorage;
  const toJson = (d) => JSON.stringify(d, null, 2) + '\n';
  const dirty = () => toJson(data) !== savedJson;

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k in e && k !== 'list' && k !== 'style') e[k] = v;
      else if (v != null && v !== false) e.setAttribute(k, v);
    });
    e.append(...kids.flat().filter((x) => x != null && x !== false));
    return e;
  }
  function status(text, cls) { $('#status').textContent = text; $('#status').className = cls || ''; }
  function changed() {
    const ok = store.set(local, DRAFT, dirty() ? JSON.stringify({ data, images, baseSha }) : null);
    if (saving) return;
    status(!dirty() ? 'Mọi thứ đã được lưu' : ok ? 'Có thay đổi chưa lưu lên web' : 'Có thay đổi chưa lưu. Đừng đóng trang này.');
    $('#save').disabled = !dirty();
  }

  // ----- tiện ích
  const plain = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  function newId(name) {
    const base = plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mon';
    let id = base, n = 2;
    while (data.products.some((p) => p.id === id)) id = base + '-' + n++;
    return id;
  }
  function theme(bg) {
    const c = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
    const lum = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    return lum < 0.179
      ? { bg, ink: '#FFFFFF', muted: 'rgba(255,255,255,.82)', line: 'rgba(255,255,255,.24)', card: 'rgba(255,255,255,.12)', word: 'rgba(255,255,255,.09)' }
      : { bg, ink: '#1F1610', muted: 'rgba(31,22,16,.85)', line: 'rgba(31,22,16,.18)', card: 'rgba(255,255,255,.36)', word: 'rgba(255,255,255,.3)' };
  }
  const money = (v) => v == null ? 'Chưa có giá' : v.toLocaleString('vi-VN') + ' đ';
  const src = (p) => images[p.image] || p.image;
  function missing(p) {
    const m = [];
    if (p.price == null) m.push('giá');
    if (Object.values(p.nutrition).some((v) => v == null)) m.push('dinh dưỡng');
    if (!p.image) m.push('ảnh');
    return m;
  }
  async function gitSha(text) {
    const b = new TextEncoder().encode(text), head = new TextEncoder().encode('blob ' + b.length + '\0');
    const all = new Uint8Array(head.length + b.length); all.set(head); all.set(b, head.length);
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1', all)), (x) => x.toString(16).padStart(2, '0')).join('');
  }

  // ----- ô nhập
  let uid = 0;
  function field(label, input) { return h('label', { className: 'f' }, h('span', {}, label), input); }
  const text = (obj, key, attrs) => h('input', { value: obj[key] || '', ...attrs, oninput: (e) => { obj[key] = e.target.value; changed(); } });
  function number(obj, key, label, whole) {
    const err = h('p', { className: 'err', id: 'e' + ++uid, role: 'alert' });
    const show = (v) => v == null ? '' : whole ? v.toLocaleString('vi-VN') : String(v).replace('.', ',');
    const input = h('input', { value: show(obj[key]), inputMode: whole ? 'numeric' : 'decimal', placeholder: 'Chưa có', 'aria-describedby': err.id,
      oninput: (e) => {
        const raw = e.target.value.trim(), clean = whole ? raw.replace(/[.,\s]|đ$/g, '') : raw.replace(',', '.');
        const ok = !raw || (whole ? /^\d+$/ : /^\d+(\.\d+)?$/).test(clean);
        err.textContent = ok ? '' : 'Chỉ nhập số, ví dụ ' + (whole ? '85.000' : '12,5');
        input.toggleAttribute('data-bad', !ok);
        if (ok) { obj[key] = raw ? Number(clean) : null; changed(); }
      },
      onblur: (e) => { if (!err.textContent) e.target.value = show(obj[key]); } });
    return h('div', {}, field(label, input), err);
  }
  const select = (value, options, onpick, attrs) => h('select', { ...attrs, onchange: (e) => { onpick(e.target.value); changed(); } },
    options.map(([v, l]) => h('option', { value: v, selected: v === value }, l)));

  // ----- màn hình: danh sách món
  function viewList() {
    return [
      h('h1', {}, 'Món trong tủ'),
      h('p', { className: 'hint' }, 'Chạm vào món để sửa giá, công thức và ảnh.'),
      h('button', { type: 'button', className: 'main', onclick: addProduct }, '+ Thêm món'),
      h('ul', { className: 'list' }, data.products.map((p) => {
        const m = missing(p), hidden = p.visible === false;
        return h('li', {}, h('a', { href: '#mon/' + p.id, className: hidden ? 'off' : '' },
          h('span', { className: 'thumb', style: 'background:' + p.theme.bg }, p.image ? h('img', { src: src(p), alt: '' }) : null),
          h('span', {}, h('b', {}, p.name || 'Chưa đặt tên'), h('small', { className: m.length && !hidden ? 'todo' : '' }, hidden ? 'Đang ẩn' : m.length ? 'Thiếu ' + m.join(', ') : 'Đủ thông tin')),
          h('span', { className: 'price' }, p.price == null ? '' : money(p.price))));
      }))
    ];
  }
  function addProduct() {
    const name = (prompt('Tên món mới:') || '').trim();
    if (!name) return;
    const id = newId(name);
    data.products.push({ visible: false, id, name, word: name.split(' ').slice(-2).join(' ').toUpperCase(), image: '', desc: '', sweet: 'none', price: null,
      nutrition: { sugar: null, carb: null, gi: null, weight: null }, ingredients: [], fit: [], theme: theme('#E9DCC4') });
    Object.values(data.layouts).forEach((tiers) => tiers[0].ids.push(id));
    changed();
    location.hash = 'mon/' + id;
  }

  // ----- màn hình: sửa món
  function viewProduct(id) {
    const p = data.products.find((x) => x.id === id);
    if (!p) { location.hash = ''; return []; }
    const showErr = h('p', { className: 'err', role: 'alert' });
    const show = h('input', { type: 'checkbox', checked: p.visible !== false, onchange: (e) => {
      if (e.target.checked && !p.image) { e.target.checked = false; showErr.textContent = 'Món cần có ảnh trước khi hiện trên web.'; return; }
      showErr.textContent = ''; p.visible = e.target.checked; changed();
    } });
    const ingBox = h('div', {});
    function drawIngs() {
      ingBox.replaceChildren(...p.ingredients.map((g, k) => h('div', { className: 'ing' },
        h('input', { value: g[0], placeholder: 'Tên nguyên liệu', 'aria-label': 'Nguyên liệu ' + (k + 1), oninput: (e) => { g[0] = e.target.value; changed(); } }),
        h('button', { type: 'button', className: 'icon danger', 'aria-label': 'Xóa nguyên liệu ' + (k + 1), onclick: () => { p.ingredients.splice(k, 1); drawIngs(); changed(); } }, '✕'),
        select(g[1], ROLES.map((r) => [r, r]), (v) => { g[1] = v; }, { 'aria-label': 'Vai trò nguyên liệu ' + (k + 1) }))),
      h('button', { type: 'button', onclick: () => { p.ingredients.push(['', ROLES[0]]); drawIngs(); changed(); ingBox.querySelectorAll('input')[p.ingredients.length - 1].focus(); } }, '+ Thêm nguyên liệu'));
    }
    drawIngs();
    return [
      h('p', {}, h('a', { href: '#' }, '← Tất cả món')),
      h('h1', {}, p.name || 'Chưa đặt tên'),
      h('label', { className: 'check' }, show, 'Hiện trên web'), showErr,
      photo(p),
      h('h2', {}, 'Giá và khối lượng'),
      h('div', { className: 'grid2' }, number(p, 'price', 'Giá (đồng)', true), number(p.nutrition, 'weight', NUT.weight)),
      h('h2', {}, 'Giới thiệu'),
      field('Tên món', text(p, 'name')),
      field('Mô tả ngắn', h('textarea', { value: p.desc, oninput: (e) => { p.desc = e.target.value; changed(); } })),
      field('Chữ lớn phía sau ảnh', text(p, 'word', { maxLength: 14 })),
      h('h2', {}, 'Dinh dưỡng'),
      h('p', { className: 'hint' }, 'Ô nào để trống thì web ghi “Đang cập nhật”.'),
      h('div', { className: 'grid2' }, ['sugar', 'carb', 'gi'].map((k) => number(p.nutrition, k, NUT[k]))),
      field('Vị ngọt từ', select(p.sweet, Object.entries(SWEET), (v) => { p.sweet = v; })),
      h('h2', {}, 'Nguyên liệu'), ingBox,
      h('h2', {}, 'Phù hợp cho'),
      h('p', { className: 'hint' }, 'Chỉ chọn mẹ bầu và người tiểu đường khi đã có số liệu đường, carb thật của món.'),
      FITS.map((f) => h('label', { className: 'check' }, h('input', { type: 'checkbox', checked: p.fit.includes(f), onchange: (e) => { p.fit = FITS.filter((x) => x === f ? e.target.checked : p.fit.includes(x)); changed(); } }), f)),
      h('h2', {}, 'Vị trí trong tủ'),
      Object.entries(MODES).map(([m, label]) => {
        const tiers = data.layouts[m];
        return field('Khi xếp theo ' + label.toLowerCase(), select(String(tiers.findIndex((t) => t.ids.includes(id))), tiers.map((t, k) => [String(k), t.label]), (v) => {
          tiers.forEach((t) => { t.ids = t.ids.filter((x) => x !== id); }); tiers[v].ids.push(id);
        }));
      }),
      h('h2', {}, 'Xóa món'),
      h('button', { type: 'button', className: 'danger', onclick: () => {
        if (!confirm('Xóa “' + p.name + '” khỏi danh sách? Muốn tạm ngưng bán thì chỉ cần bỏ chọn “Hiện trên web”.')) return;
        data.products = data.products.filter((x) => x !== p);
        Object.values(data.layouts).flat().forEach((t) => { t.ids = t.ids.filter((x) => x !== id); });
        delete images[p.image]; changed(); location.hash = '';
      } }, 'Xóa món này')
    ];
  }

  // ----- ảnh: thu nhỏ, xóa nền trơn
  function photo(p) {
    const img = h('img', { alt: 'Ảnh ' + p.name, src: p.image ? src(p) : '', hidden: !p.image }), box = h('div', { style: 'background:' + p.theme.bg }, img);
    const err = h('p', { className: 'err', role: 'alert' });
    let source = null;
    const cut = h('input', { type: 'checkbox', onchange: apply }), tol = h('input', { type: 'range', min: 5, max: 120, value: 40, onchange: apply });
    const tolF = field('Mức xóa nền: kéo sang phải nếu còn sót nền, sang trái nếu bị mất hình', tol);
    const tools = h('div', { hidden: true }, h('label', { className: 'check' }, cut, 'Xóa nền trơn'), tolF);
    function apply() {
      tolF.hidden = !cut.checked;
      const c = cut.checked ? cutout(source, +tol.value) : source;
      if (!c) { err.textContent = 'Xóa hết cả hình rồi. Bạn kéo thanh sang trái nhé.'; return; }
      err.textContent = '';
      const url = c.toDataURL('image/webp', 0.88), ext = url.startsWith('data:image/webp') ? 'webp' : 'png';
      delete images[p.image];
      p.image = 'images/' + p.id + '-' + Date.now().toString(36) + '.' + ext;
      images[p.image] = url;
      img.src = url; img.hidden = false; changed();
    }
    const file = h('input', { type: 'file', accept: 'image/*', onchange: async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const b = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(b.width, b.height));
        source = document.createElement('canvas'); source.width = Math.round(b.width * k); source.height = Math.round(b.height * k);
        source.getContext('2d').drawImage(b, 0, 0, source.width, source.height);
        cut.checked = source.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 250; // ảnh đã trong suốt thì giữ nguyên
        tools.hidden = false; apply();
      } catch (x) { err.textContent = 'Không đọc được ảnh này. Bạn thử ảnh JPG hoặc PNG.'; }
      e.target.value = '';
    } });
    const color = h('input', { type: 'color', value: p.theme.bg.toLowerCase(), oninput: (e) => { p.theme = theme(e.target.value.toUpperCase()); box.style.background = p.theme.bg; changed(); } });
    return h('div', {}, h('div', { className: 'photo' }, box, h('div', {}, h('label', { className: 'btn' }, file, p.image ? 'Đổi ảnh' : 'Chọn ảnh'),
      h('label', { className: 'check' }, color, 'Màu nền'))),
      h('p', { className: 'hint' }, 'Ảnh đẹp nhất khi chụp trên nền trơn một màu, khác màu với món.'), err, tools);
  }
  function cutout(source, tol) {
    const w = source.width, hh = source.height, n = w * hh, d = source.getContext('2d').getImageData(0, 0, w, hh), a = d.data;
    const edge = [];
    for (let x = 0; x < w; x++) edge.push(x, n - 1 - x);
    for (let y = 0; y < hh; y++) edge.push(y * w, y * w + w - 1);
    const ref = [0, 1, 2].map((c) => edge.map((i) => a[i * 4 + c]).sort((p, q) => p - q)[edge.length >> 1]);
    const isBg = (i) => Math.hypot(a[i * 4] - ref[0], a[i * 4 + 1] - ref[1], a[i * 4 + 2] - ref[2]) < tol;
    const gone = new Uint8Array(n), stack = [];
    const push = (i) => { if (!gone[i] && isBg(i)) { gone[i] = 1; stack.push(i); } };
    edge.forEach(push);
    while (stack.length) {
      const i = stack.pop(), x = i % w;
      if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < n - w) push(i + w);
    }
    let x0 = w, y0 = hh, x1 = -1, y1 = -1;
    for (let i = 0; i < n; i++) {
      if (gone[i]) { a[i * 4 + 3] = 0; continue; }
      const x = i % w, y = (i / w) | 0;
      const near = (x && gone[i - 1]) + (x < w - 1 && gone[i + 1]) + (y && gone[i - w]) + (y < hh - 1 && gone[i + w]);
      if (near) a[i * 4 + 3] = near > 2 ? 0 : 150; // làm mềm viền
      if (near < 3) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    if (x1 - x0 < 20 || y1 - y0 < 20) return null;
    const t = document.createElement('canvas'); t.width = w; t.height = hh; t.getContext('2d').putImageData(d, 0, 0);
    const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(t, -x0, -y0);
    return o;
  }

  // ----- màn hình: các tầng
  function viewTiers() {
    return [h('h1', {}, 'Các tầng trong tủ'), h('p', { className: 'hint' }, 'Đổi tên, thêm hoặc sắp thứ tự tầng, từ trên xuống dưới. Muốn chuyển món sang tầng khác thì vào món đó. Tầng chưa có món sẽ không hiện.'),
      Object.entries(MODES).map(([m, label]) => {
        const tiers = data.layouts[m];
        const move = (k, d) => { [tiers[k], tiers[k + d]] = [tiers[k + d], tiers[k]]; changed(); draw(); };
        return [h('h2', {}, 'Xếp theo ' + label.toLowerCase()),
          tiers.map((t, k) => h('div', { className: 'row' }, text(t, 'label', { 'aria-label': 'Tên tầng ' + (k + 1) }),
            h('button', { type: 'button', className: 'icon', 'aria-label': 'Chuyển tầng lên', disabled: !k, onclick: () => move(k, -1) }, '↑'),
            h('button', { type: 'button', className: 'icon', 'aria-label': 'Chuyển tầng xuống', disabled: k === tiers.length - 1, onclick: () => move(k, 1) }, '↓'),
            h('button', { type: 'button', className: 'icon danger', 'aria-label': 'Xóa tầng', disabled: tiers.length < 2, onclick: () => {
              if (t.ids.length) { alert('Tầng “' + t.label + '” còn ' + t.ids.length + ' món. Bạn chuyển các món sang tầng khác trước nhé.'); return; }
              tiers.splice(k, 1); changed(); draw();
            } }, '✕'))),
          h('button', { type: 'button', onclick: () => { tiers.push({ label: 'Tầng mới', ids: [] }); changed(); draw(); } }, '+ Thêm tầng')];
      })].flat(3);
  }

  // ----- màn hình: thông tin tiệm
  function viewShop() {
    const has = store.get(local, TOKEN) || store.get(session, TOKEN);
    return [h('h1', {}, 'Thông tin tiệm'), h('p', { className: 'hint' }, 'Hiện ở cuối trang web. Ô để trống sẽ được ẩn.'),
      field('Số Zalo', text(data.shop, 'zalo', { type: 'tel', placeholder: '0901 234 567' })),
      field('Khu vực giao hàng', text(data.shop, 'delivery', { placeholder: 'Nội thành TP.HCM' })),
      field('Link Facebook', text(data.shop, 'facebook', { type: 'url', placeholder: 'https://facebook.com/…' })),
      h('h2', {}, 'Kết nối GitHub'),
      h('p', { className: 'hint' }, has ? 'Máy này đã kết nối.' : 'Chưa kết nối. Trang sẽ hỏi mã khi bạn bấm Lưu lần đầu.'),
      has && h('button', { type: 'button', className: 'danger', onclick: () => { store.set(local, TOKEN, null); store.set(session, TOKEN, null); draw(); } }, 'Ngắt kết nối trên máy này')];
  }

  function draw() {
    const [page, id] = decodeURIComponent(location.hash.slice(1)).split('/');
    const tab = page === 'tang' || page === 'tiem' ? page : '';
    $('#tabs').replaceChildren(...[['', 'Món'], ['tang', 'Các tầng'], ['tiem', 'Thông tin tiệm']].map(([k, l]) => h('a', { href: '#' + k, 'aria-current': k === tab ? 'page' : null }, l)));
    const body = tab === 'tang' ? viewTiers() : tab === 'tiem' ? viewShop() : page === 'mon' ? viewProduct(id) : viewList();
    const notice = askDraft && h('div', { className: 'notice', role: 'status' }, 'Có bản nháp lần trước chưa lưu lên web.', h('div', { className: 'row' },
      h('button', { type: 'button', className: 'main', onclick: () => { ({ data, images, baseSha } = askDraft); askDraft = null; changed(); draw(); } }, 'Sửa tiếp bản nháp'),
      h('button', { type: 'button', onclick: () => { askDraft = null; changed(); draw(); } }, 'Bỏ bản nháp')));
    view.replaceChildren(...[notice, body].flat(3).filter(Boolean));
    view.inert = false;
    if (askDraft) Array.from(view.children).slice(1).forEach((e) => { e.inert = true; e.style.opacity = 0.4; });
  }

  // ----- kiểm tra và lưu
  function check() {
    const names = new Set();
    for (const p of data.products) {
      const n = p.name.trim();
      if (!n) return ['Có món chưa đặt tên.', p.id];
      if (names.has(n.toLowerCase())) return ['Có hai món cùng tên “' + n + '”.', p.id];
      names.add(n.toLowerCase());
      if (p.ingredients.some((g) => !g[0].trim())) return ['“' + n + '” có nguyên liệu để trống.', p.id];
    }
    if (!data.products.some((p) => p.visible !== false)) return ['Cần ít nhất một món hiện trên web.'];
    if (Object.values(data.layouts).flat().some((t) => !t.label.trim())) return ['Có tầng chưa đặt tên.'];
    if (data.shop.zalo && !/^\d{9,11}$/.test(data.shop.zalo.replace(/[\s.]/g, ''))) return ['Số Zalo chưa đúng, chỉ gồm 9 đến 11 chữ số.'];
    if (data.shop.facebook && !/^https?:\/\/\S+$/.test(data.shop.facebook)) return ['Link Facebook cần bắt đầu bằng https://'];
    return null;
  }
  async function gh(token, path, opt) {
    const r = await fetch(API + path, { cache: 'no-store', ...opt, headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: 'Bearer ' + token }) } });
    if (r.ok) return r.json();
    const e = new Error('GitHub ' + r.status); e.code = r.status; throw e;
  }
  const post = (body, method) => ({ method: method || 'POST', body: JSON.stringify(body) });
  async function commit(token) {
    const json = toJson(data), head = (await gh(token, '/git/ref/heads/' + BRANCH)).object.sha;
    const base = await gh(token, '/git/commits/' + head), tree = await gh(token, '/git/trees/' + base.tree.sha + '?recursive=1');
    const cur = tree.tree.find((f) => f.path === 'data.json');
    if (cur && cur.sha !== baseSha) { const e = new Error('conflict'); e.code = 'conflict'; throw e; }
    const used = new Set(data.products.map((p) => p.image)), files = [{ path: 'data.json', mode: '100644', type: 'blob', content: json }];
    for (const [path, url] of Object.entries(images)) {
      if (!used.has(path)) continue;
      const blob = await gh(token, '/git/blobs', post({ content: url.split(',')[1], encoding: 'base64' }));
      files.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
    }
    // dọn ảnh cũ không còn món nào dùng
    JSON.parse(savedJson).products.forEach((p) => {
      if (p.image && !used.has(p.image) && tree.tree.some((f) => f.path === p.image)) files.push({ path: p.image, mode: '100644', type: 'blob', sha: null });
    });
    const t = await gh(token, '/git/trees', post({ base_tree: base.tree.sha, tree: files }));
    const c = await gh(token, '/git/commits', post({ message: 'Cập nhật nội dung từ trang admin', tree: t.sha, parents: [head] }));
    await gh(token, '/git/refs/heads/' + BRANCH, post({ sha: c.sha, force: false }, 'PATCH'));
    return json;
  }
  async function save() {
    if (saving || askDraft) return;
    const wrong = view.querySelector('[data-bad]');
    if (wrong) { status('Có ô số nhập chưa đúng.', 'bad'); wrong.focus(); return; }
    const bad = check();
    if (bad) { status(bad[0], 'bad'); if (bad[1]) location.hash = 'mon/' + bad[1]; return; }
    const token = store.get(local, TOKEN) || store.get(session, TOKEN);
    if (!token) { openConnect(''); return; }
    saving = true; $('#save').disabled = true; view.inert = true; status('Đang lưu…');
    try {
      const json = await commit(token);
      savedJson = json; baseSha = await gitSha(json); saving = false; changed();
      status('Đã lưu. Web sẽ cập nhật sau 1–2 phút.', 'good');
      watch(json);
    } catch (e) {
      saving = false; $('#save').disabled = false;
      if (e.code === 401) { store.set(local, TOKEN, null); store.set(session, TOKEN, null); openConnect('Mã không đúng hoặc đã hết hạn. Bạn tạo mã mới nhé.'); status('Chưa lưu được', 'bad'); }
      else if (e.code === 403 || e.code === 404) { store.set(local, TOKEN, null); store.set(session, TOKEN, null); openConnect('Mã này chưa có quyền ghi. Kiểm tra lại bước 2 và bước 3.'); status('Chưa lưu được', 'bad'); }
      else if (e.code === 'conflict' || e.code === 409 || e.code === 422) status('Web đã được sửa từ nơi khác sau khi bạn mở trang này. Tải lại trang rồi nhập lại để không ghi đè.', 'bad');
      else status('Chưa lưu được, có thể do mạng. Bản nháp vẫn còn, bạn thử lại nhé.', 'bad');
    }
    view.inert = false;
  }
  function watch(json, n = 0) { // báo khi web thật đã đổi
    if (n > 30) return;
    setTimeout(async () => {
      if (savedJson !== json) return;
      try {
        const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
        if (r.ok && await r.text() === json) { if (!dirty()) status('Web đã cập nhật xong', 'good'); return; }
      } catch (e) { /* thử lại */ }
      watch(json, n + 1);
    }, 10000);
  }
  function openConnect(msg) { $('#connect-err').textContent = msg; $('#token').value = ''; $('#connect').showModal(); }
  $('#connect-cancel').onclick = () => $('#connect').close();
  $('#connect-form').addEventListener('submit', (e) => {
    const t = $('#token').value.trim();
    if (!/^(github_pat_|ghp_)\w+$/.test(t)) { e.preventDefault(); $('#connect-err').textContent = 'Mã GitHub thường bắt đầu bằng github_pat_. Bạn chép lại đủ mã nhé.'; return; }
    store.set($('#remember').checked ? local : session, TOKEN, t);
    setTimeout(save);
  });
  $('#save').onclick = save;
  $('#preview').onclick = () => {
    if (askDraft) return;
    if (dirty() && !store.get(local, DRAFT)) { status('Máy không đủ chỗ để xem thử. Bạn lưu lên web rồi xem nhé.', 'bad'); return; }
    window.open(dirty() ? './?preview' : './', '_blank');
  };
  window.addEventListener('hashchange', () => { draw(); scrollTo(0, 0); });
  window.addEventListener('beforeunload', (e) => { if (saving || (dirty() && !store.get(local, DRAFT))) e.preventDefault(); });

  (async function start() {
    try {
      let raw;
      try { // GitHub luôn có bản mới nhất, web thật có thể chậm vài phút
        const r = await fetch(API + '/contents/data.json?ref=' + BRANCH, { cache: 'no-store', headers: { Accept: 'application/vnd.github.raw+json' } });
        if (!r.ok) throw new Error(r.status);
        raw = await r.text();
      } catch (e) {
        const r = await fetch('data.json', { cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        raw = await r.text();
      }
      baseSha = await gitSha(raw); data = JSON.parse(raw); savedJson = toJson(data);
      try { askDraft = JSON.parse(store.get(local, DRAFT)); } catch (e) { askDraft = null; }
      if (askDraft && toJson(askDraft.data) === savedJson) askDraft = null;
      if (askDraft) { status('Chọn bản để sửa'); $('#save').disabled = true; } else changed();
      draw();
    } catch (e) { console.error(e); view.replaceChildren(h('p', {}, 'Chưa tải được dữ liệu. Bạn kiểm tra mạng rồi tải lại trang nhé.')); }
  })();
})();
