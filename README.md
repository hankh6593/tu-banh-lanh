# Tủ Bánh Lành

Web giới thiệu bánh và mứt không đường / ít đường, với tủ bánh 3D tương tác. Web tĩnh, không cần cài đặt hay build.

## Sửa nội dung

Đăng nhập trang admin: https://hankh6593.github.io/tu-banh-lanh/admin.html

Nội dung và ảnh mới nằm trong Supabase. `data.json` là bản dự phòng, dùng khi không gọi được Supabase.

## Cài đặt Supabase

1. Tạo dự án mới, rồi tạo **một** tài khoản ở Authentication > Users.
2. Tắt đăng ký tài khoản mới ở Authentication > Sign In / Providers.
3. Chạy `supabase/setup.sql` trong SQL Editor.
4. Điền Project URL và publishable key vào `js/config.js`.

Mật khẩu do Supabase kiểm tra. Quyền sửa do cơ sở dữ liệu kiểm tra (Row Level Security), không dựa vào code trên trang. Không đưa secret key hay `service_role` key vào repo này.

## Chạy thử trên máy

```
python3 -m http.server 8000
```

Mở http://localhost:8000. Mở thẳng file `index.html` thì ảnh trong tủ 3D sẽ không hiện.

## Trước khi bán thật

- Ảnh hiện tại là ảnh mẫu từ Unsplash, cần thay bằng ảnh sản phẩm thật.
- Công thức, nhóm "Giảm cân" / "Kiêng đường" và mục "Phù hợp cho" là nội dung mẫu, cần kiểm chứng bằng số liệu dinh dưỡng thật.
- Giỏ hàng mới chỉ đếm số món, chưa đặt hàng được.

Tủ 3D dùng [three.js](https://threejs.org) (giấy phép MIT, xem `vendor/three.LICENSE`).
