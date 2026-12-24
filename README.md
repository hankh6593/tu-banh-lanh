# Tủ Bánh Lành

Web giới thiệu bánh và mứt không đường / ít đường, với tủ bánh 3D tương tác. Web tĩnh, không cần cài đặt hay build.

## Sửa nội dung

Mọi thông tin nằm trong `js/data.js`:

- `SHOP`: Zalo, khu vực giao, Facebook
- `PRODUCTS`: tên, mô tả, giá, dinh dưỡng, nguyên liệu, màu nền từng món
- `LAYOUTS`: món nào nằm ở tầng nào khi xếp theo loại bánh / mục đích ăn / loại đường

Mục nào để `null` thì web hiện "Đang cập nhật".

**Đổi ảnh:** chép ảnh đã tách nền (`.webp` hoặc `.png` nền trong suốt, cạnh dài khoảng 760px) vào `images/`, rồi sửa `image` của món đó.

**Thêm món:** thêm một mục vào `PRODUCTS`, rồi thêm `id` của món vào một tầng trong **cả ba** kiểu xếp ở `LAYOUTS`.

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
