// ===== FILE BẠN SỬA THƯỜNG XUYÊN =====
// Để null (hoặc '') nếu chưa có thông tin: web sẽ hiện "Đang cập nhật" hoặc ẩn đi.

const SHOP = {
  zalo: '',      // ví dụ '0901234567'
  delivery: '',  // ví dụ 'Nội thành TP.HCM'
  facebook: ''   // ví dụ 'https://facebook.com/ten-trang'
};

// price: số tiền VNĐ, ví dụ 85000
// nutrition: sugar = g đường/100g, carb = g carb/phần ăn, gi = chỉ số GI, weight = khối lượng (g)
// sweet: 'none' | 'diet' | 'fruit' | 'nectar'
// ingredients: [tên, vai trò]; vai trò: 'Tạo ngọt' | 'Nguyên liệu chính' | 'Hạt & ngũ cốc' | 'Hương vị'
const PRODUCTS = [
  {
    id: 'mut-dau-cha-la',
    name: 'Mứt dâu chà là',
    word: 'DÂU TÂY',
    image: 'images/mut-dau-cha-la.webp',
    desc: 'Dâu tây Đà Lạt nấu cùng chà là xay, không đường cát, đặc sánh bằng hạt chia.',
    sweet: 'fruit',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Dâu tây Đà Lạt', 'Nguyên liệu chính'], ['Chà là xay', 'Tạo ngọt'], ['Hạt chia', 'Hạt & ngũ cốc']],
    fit: ['Người ăn healthy'],
    theme: { bg: '#F0B4C2', ink: '#3A0F1C', muted: 'rgba(58,15,28,.82)', line: 'rgba(58,15,28,.16)', card: 'rgba(255,255,255,.36)', word: 'rgba(255,255,255,.34)' }
  },
  {
    id: 'mut-viet-quat-co-ngot',
    name: 'Mứt việt quất cỏ ngọt',
    word: 'VIỆT QUẤT',
    image: 'images/mut-viet-quat-co-ngot.webp',
    desc: 'Việt quất nấu với cỏ ngọt (stevia), vị chua ngọt nhẹ, rất ít carb.',
    sweet: 'diet',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Việt quất', 'Nguyên liệu chính'], ['Cỏ ngọt (stevia)', 'Tạo ngọt']],
    fit: ['Người ăn healthy', 'Mẹ bầu TĐTK', 'Người tiểu đường'],
    theme: { bg: '#4B3F8F', ink: '#FFFFFF', muted: 'rgba(255,255,255,.82)', line: 'rgba(255,255,255,.24)', card: 'rgba(255,255,255,.12)', word: 'rgba(255,255,255,.09)' }
  },
  {
    id: 'mut-cam-mat-hoa-dua',
    name: 'Mứt cam mật hoa dừa',
    word: 'CAM',
    image: 'images/mut-cam-mat-hoa-dua.webp',
    desc: 'Cam sành nấu cả vỏ, ngọt nhẹ từ một ít mật hoa dừa, thơm vị caramel.',
    sweet: 'nectar',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Cam sành cả vỏ', 'Nguyên liệu chính'], ['Mật hoa dừa', 'Tạo ngọt']],
    fit: ['Người ăn healthy'],
    theme: { bg: '#F2B33D', ink: '#2B2118', muted: 'rgba(43,33,24,.8)', line: 'rgba(43,33,24,.16)', card: 'rgba(255,255,255,.38)', word: 'rgba(255,255,255,.34)' }
  },
  {
    id: 'quy-yen-mach-chuoi',
    name: 'Quy yến mạch chuối',
    word: 'YẾN MẠCH',
    image: 'images/quy-yen-mach-chuoi.webp',
    desc: 'Yến mạch cán dẹt và chuối chín nướng giòn, ngọt hoàn toàn từ chuối.',
    sweet: 'fruit',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Yến mạch cán dẹt', 'Hạt & ngũ cốc'], ['Chuối chín', 'Tạo ngọt']],
    fit: ['Người ăn healthy', 'Mẹ bầu TĐTK'],
    theme: { bg: '#C98B4E', ink: '#2B1608', muted: 'rgba(43,22,8,.85)', line: 'rgba(43,22,8,.2)', card: 'rgba(255,255,255,.2)', word: 'rgba(255,255,255,.18)' }
  },
  {
    id: 'granola-mat-hoa-dua',
    name: 'Granola mật hoa dừa',
    word: 'GRANOLA',
    image: 'images/granola-mat-hoa-dua.webp',
    desc: 'Yến mạch, hạt bí, hạnh nhân, dừa sấy, nướng cùng chút mật hoa dừa.',
    sweet: 'nectar',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Yến mạch', 'Hạt & ngũ cốc'], ['Hạt bí', 'Hạt & ngũ cốc'], ['Hạnh nhân', 'Hạt & ngũ cốc'], ['Dừa sấy', 'Hương vị'], ['Mật hoa dừa', 'Tạo ngọt']],
    fit: ['Người ăn healthy'],
    theme: { bg: '#E9DCC4', ink: '#2B2118', muted: 'rgba(43,33,24,.8)', line: 'rgba(43,33,24,.16)', card: 'rgba(255,255,255,.5)', word: 'rgba(120,80,40,.1)' }
  },
  {
    id: 'quy-socola-den',
    name: 'Quy socola đen',
    word: 'SOCOLA',
    image: 'images/quy-socola-den.webp',
    desc: 'Cacao nguyên chất và socola đen dùng đường la hán quả, vị đắng nhẹ.',
    sweet: 'diet',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Cacao nguyên chất', 'Nguyên liệu chính'], ['Socola đen', 'Nguyên liệu chính'], ['Đường la hán quả', 'Tạo ngọt']],
    fit: ['Người ăn healthy', 'Mẹ bầu TĐTK', 'Người tiểu đường'],
    theme: { bg: '#3A2419', ink: '#F6E9DA', muted: 'rgba(246,233,218,.82)', line: 'rgba(246,233,218,.2)', card: 'rgba(255,255,255,.08)', word: 'rgba(255,255,255,.06)' }
  },
  {
    id: 'banh-mi-nguyen-cam-hat',
    name: 'Bánh mì nguyên cám hạt',
    word: 'NGUYÊN CÁM',
    image: 'images/banh-mi-nguyen-cam-hat.webp',
    desc: 'Bột mì nguyên cám, hạt lanh, hạt hướng dương. Không thêm đường.',
    sweet: 'none',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Bột mì nguyên cám', 'Nguyên liệu chính'], ['Hạt lanh', 'Hạt & ngũ cốc'], ['Hạt hướng dương', 'Hạt & ngũ cốc']],
    fit: ['Người ăn healthy', 'Mẹ bầu TĐTK', 'Người tiểu đường'],
    theme: { bg: '#5E6E3E', ink: '#FFFFFF', muted: 'rgba(255,255,255,.82)', line: 'rgba(255,255,255,.24)', card: 'rgba(255,255,255,.12)', word: 'rgba(255,255,255,.08)' }
  },
  {
    id: 'banh-chuoi-yen-mach',
    name: 'Bánh chuối yến mạch',
    word: 'CHUỐI',
    image: 'images/banh-chuoi-yen-mach.webp',
    desc: 'Bánh chuối mềm ẩm, ngọt từ chuối chín và chà là.',
    sweet: 'fruit',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Chuối chín', 'Nguyên liệu chính'], ['Yến mạch', 'Hạt & ngũ cốc'], ['Chà là', 'Tạo ngọt']],
    fit: ['Người ăn healthy'],
    theme: { bg: '#F3E3A8', ink: '#2B2118', muted: 'rgba(43,33,24,.8)', line: 'rgba(43,33,24,.16)', card: 'rgba(255,255,255,.45)', word: 'rgba(160,110,20,.12)' }
  },
  {
    id: 'bong-lan-hanh-nhan',
    name: 'Bông lan hạnh nhân',
    word: 'HẠNH NHÂN',
    image: 'images/bong-lan-hanh-nhan.webp',
    desc: 'Bông lan bột hạnh nhân, erythritol, kem sữa chua và mâm xôi — hợp làm bánh sinh nhật ít đường.',
    sweet: 'diet',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Bột hạnh nhân', 'Nguyên liệu chính'], ['Erythritol', 'Tạo ngọt'], ['Kem sữa chua', 'Hương vị'], ['Mâm xôi', 'Hương vị']],
    fit: ['Người ăn healthy', 'Mẹ bầu TĐTK', 'Người tiểu đường'],
    theme: { bg: '#CFE0D6', ink: '#1F2B24', muted: 'rgba(31,43,36,.8)', line: 'rgba(31,43,36,.16)', card: 'rgba(255,255,255,.45)', word: 'rgba(30,70,50,.08)' }
  },
  {
    id: 'muffin-bi-do',
    name: 'Muffin bí đỏ',
    word: 'BÍ ĐỎ',
    image: 'images/muffin-bi-do.webp',
    desc: 'Bí đỏ nghiền, quế, hạt bí, ngọt nhẹ từ mật hoa dừa.',
    sweet: 'nectar',
    price: null,
    nutrition: { sugar: null, carb: null, gi: null, weight: null },
    ingredients: [['Bí đỏ nghiền', 'Nguyên liệu chính'], ['Quế', 'Hương vị'], ['Hạt bí', 'Hạt & ngũ cốc'], ['Mật hoa dừa', 'Tạo ngọt']],
    fit: ['Người ăn healthy'],
    theme: { bg: '#D9692E', ink: '#2B1208', muted: 'rgba(43,18,8,.85)', line: 'rgba(43,18,8,.2)', card: 'rgba(255,255,255,.2)', word: 'rgba(255,255,255,.2)' }
  }
];

// Các kiểu xếp tủ. Mỗi dòng là một tầng, từ trên xuống dưới.
const LAYOUTS = {
  cat: [
    { label: 'Mứt trái cây', ids: ['mut-dau-cha-la', 'mut-viet-quat-co-ngot', 'mut-cam-mat-hoa-dua'] },
    { label: 'Bánh quy & granola', ids: ['quy-yen-mach-chuoi', 'granola-mat-hoa-dua', 'quy-socola-den'] },
    { label: 'Bánh nướng', ids: ['banh-mi-nguyen-cam-hat', 'banh-chuoi-yen-mach', 'bong-lan-hanh-nhan', 'muffin-bi-do'] }
  ],
  goal: [
    { label: 'Kiêng đường', ids: ['mut-viet-quat-co-ngot', 'quy-socola-den', 'banh-mi-nguyen-cam-hat', 'bong-lan-hanh-nhan'] },
    { label: 'Giảm cân', ids: ['quy-yen-mach-chuoi', 'granola-mat-hoa-dua', 'banh-chuoi-yen-mach'] },
    { label: 'Ăn vặt healthy', ids: ['mut-dau-cha-la', 'mut-cam-mat-hoa-dua', 'muffin-bi-do'] }
  ],
  sugar: [
    { label: 'Không đường', ids: ['banh-mi-nguyen-cam-hat', 'mut-viet-quat-co-ngot', 'quy-socola-den', 'bong-lan-hanh-nhan'] },
    { label: 'Ít đường · mật hoa', ids: ['mut-cam-mat-hoa-dua', 'granola-mat-hoa-dua', 'muffin-bi-do'] },
    { label: 'Đường trái cây', ids: ['mut-dau-cha-la', 'quy-yen-mach-chuoi', 'banh-chuoi-yen-mach'] }
  ]
};
