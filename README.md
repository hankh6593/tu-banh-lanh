# Tủ Bánh Lành

Web giới thiệu bánh và mứt không đường / ít đường, với tủ bánh 3D tương tác. Web tĩnh, không cần cài đặt hay build.

## Sửa nội dung

Mở trang admin: https://hankh6593.github.io/tu-banh-lanh/admin.html

Lần lưu đầu tiên trang sẽ hỏi mã GitHub (fine-grained token, chỉ repo này, quyền **Contents: Read and write**). Mã chỉ nằm trong trình duyệt của bạn. Không ghi mã vào repo.

Dữ liệu nằm trong `data.json`, ảnh nằm trong `images/`. Mỗi lần lưu là một commit, nên lấy lại bản cũ được.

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
