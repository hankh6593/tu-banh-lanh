-- Cài đặt cơ sở dữ liệu cho Tủ Bánh Lành. Chạy MỘT LẦN trong SQL Editor của dự án Supabase mới.
-- Trước khi chạy: tạo tài khoản của bạn ở Authentication > Users. Tài khoản đó sẽ thành admin.

begin;

do $$ begin
  if (select count(*) from auth.users) <> 1 then
    raise exception 'Cần có đúng 1 tài khoản trong Authentication > Users trước khi chạy (hiện có %).', (select count(*) from auth.users);
  end if;
end $$;

-- 1. Ai là admin. Không ai tự thêm mình được qua web: chỉ sửa được trong trang quản trị Supabase.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;
grant select on public.admins to authenticated;
create policy "xem quyen cua chinh minh" on public.admins for select to authenticated
  using (user_id = (select auth.uid()));
insert into public.admins select id from auth.users;

-- 2. Kiểm tra quyền: là admin, và đã qua xác minh 2 bước nếu tài khoản có bật.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()))
    and ((select auth.jwt()) ->> 'aal' = 'aal2'
      or not exists (select 1 from auth.mfa_factors where user_id = (select auth.uid()) and status = 'verified'));
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to authenticated;

-- 3. Nội dung web: ai cũng đọc được, chỉ admin sửa được.
create table public.site_content (
  id int primary key default 1 check (id = 1),
  data jsonb not null check (jsonb_typeof(data) = 'object' and jsonb_typeof(data -> 'products') = 'array' and length(data::text) < 500000),
  version int not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.site_content enable row level security;
revoke all on public.site_content from anon, authenticated;
grant select on public.site_content to anon, authenticated;
grant update (data) on public.site_content to authenticated;
create policy "ai cung doc duoc" on public.site_content for select to anon, authenticated using (true);
create policy "chi admin sua" on public.site_content for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- 4. Giữ 100 bản cũ gần nhất để lấy lại khi lỡ tay. Không ai đọc được qua web.
create table private.content_history (
  version int primary key,
  data jsonb not null,
  replaced_at timestamptz not null default now(),
  replaced_by uuid
);
create function private.on_content_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.content_history (version, data, replaced_by) values (old.version, old.data, auth.uid());
  delete from private.content_history where version <= old.version - 100;
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end $$;
revoke all on function private.on_content_update() from public;
create trigger content_update before update on public.site_content
  for each row execute function private.on_content_update();

-- 5. Kho ảnh: ai cũng xem được, chỉ admin tải lên được, chỉ nhận ảnh dưới 3 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('anh-mon', 'anh-mon', true, 3145728, array['image/webp', 'image/png']);
create policy "chi admin tai anh len" on storage.objects for insert to authenticated
  with check (bucket_id = 'anh-mon' and (select private.is_admin()));

-- 6. Nội dung ban đầu
insert into public.site_content (data) values ($tiem${
  "shop": {
    "zalo": "",
    "delivery": "",
    "facebook": ""
  },
  "products": [
    {
      "visible": true,
      "id": "mut-dau-cha-la",
      "name": "Mứt dâu chà là",
      "word": "DÂU TÂY",
      "image": "images/mut-dau-cha-la.webp",
      "desc": "Dâu tây Đà Lạt nấu cùng chà là xay, không đường cát, đặc sánh bằng hạt chia.",
      "sweet": "fruit",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Dâu tây Đà Lạt",
          "Nguyên liệu chính"
        ],
        [
          "Chà là xay",
          "Tạo ngọt"
        ],
        [
          "Hạt chia",
          "Hạt & ngũ cốc"
        ]
      ],
      "fit": [
        "Người ăn healthy"
      ],
      "theme": {
        "bg": "#F0B4C2",
        "ink": "#3A0F1C",
        "muted": "rgba(58,15,28,.82)",
        "line": "rgba(58,15,28,.16)",
        "card": "rgba(255,255,255,.36)",
        "word": "rgba(255,255,255,.34)"
      }
    },
    {
      "visible": true,
      "id": "mut-viet-quat-co-ngot",
      "name": "Mứt việt quất cỏ ngọt",
      "word": "VIỆT QUẤT",
      "image": "images/mut-viet-quat-co-ngot.webp",
      "desc": "Việt quất nấu với cỏ ngọt (stevia), vị chua ngọt nhẹ, rất ít carb.",
      "sweet": "diet",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Việt quất",
          "Nguyên liệu chính"
        ],
        [
          "Cỏ ngọt (stevia)",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy",
        "Mẹ bầu TĐTK",
        "Người tiểu đường"
      ],
      "theme": {
        "bg": "#4B3F8F",
        "ink": "#FFFFFF",
        "muted": "rgba(255,255,255,.82)",
        "line": "rgba(255,255,255,.24)",
        "card": "rgba(255,255,255,.12)",
        "word": "rgba(255,255,255,.09)"
      }
    },
    {
      "visible": true,
      "id": "mut-cam-mat-hoa-dua",
      "name": "Mứt cam mật hoa dừa",
      "word": "CAM",
      "image": "images/mut-cam-mat-hoa-dua.webp",
      "desc": "Cam sành nấu cả vỏ, ngọt nhẹ từ một ít mật hoa dừa, thơm vị caramel.",
      "sweet": "nectar",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Cam sành cả vỏ",
          "Nguyên liệu chính"
        ],
        [
          "Mật hoa dừa",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy"
      ],
      "theme": {
        "bg": "#F2B33D",
        "ink": "#2B2118",
        "muted": "rgba(43,33,24,.8)",
        "line": "rgba(43,33,24,.16)",
        "card": "rgba(255,255,255,.38)",
        "word": "rgba(255,255,255,.34)"
      }
    },
    {
      "visible": true,
      "id": "quy-yen-mach-chuoi",
      "name": "Quy yến mạch chuối",
      "word": "YẾN MẠCH",
      "image": "images/quy-yen-mach-chuoi.webp",
      "desc": "Yến mạch cán dẹt và chuối chín nướng giòn, ngọt hoàn toàn từ chuối.",
      "sweet": "fruit",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Yến mạch cán dẹt",
          "Hạt & ngũ cốc"
        ],
        [
          "Chuối chín",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy",
        "Mẹ bầu TĐTK"
      ],
      "theme": {
        "bg": "#C98B4E",
        "ink": "#2B1608",
        "muted": "rgba(43,22,8,.85)",
        "line": "rgba(43,22,8,.2)",
        "card": "rgba(255,255,255,.2)",
        "word": "rgba(255,255,255,.18)"
      }
    },
    {
      "visible": true,
      "id": "granola-mat-hoa-dua",
      "name": "Granola mật hoa dừa",
      "word": "GRANOLA",
      "image": "images/granola-mat-hoa-dua.webp",
      "desc": "Yến mạch, hạt bí, hạnh nhân, dừa sấy, nướng cùng chút mật hoa dừa.",
      "sweet": "nectar",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Yến mạch",
          "Hạt & ngũ cốc"
        ],
        [
          "Hạt bí",
          "Hạt & ngũ cốc"
        ],
        [
          "Hạnh nhân",
          "Hạt & ngũ cốc"
        ],
        [
          "Dừa sấy",
          "Hương vị"
        ],
        [
          "Mật hoa dừa",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy"
      ],
      "theme": {
        "bg": "#E9DCC4",
        "ink": "#2B2118",
        "muted": "rgba(43,33,24,.8)",
        "line": "rgba(43,33,24,.16)",
        "card": "rgba(255,255,255,.5)",
        "word": "rgba(120,80,40,.1)"
      }
    },
    {
      "visible": true,
      "id": "quy-socola-den",
      "name": "Quy socola đen",
      "word": "SOCOLA",
      "image": "images/quy-socola-den.webp",
      "desc": "Cacao nguyên chất và socola đen dùng đường la hán quả, vị đắng nhẹ.",
      "sweet": "diet",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Cacao nguyên chất",
          "Nguyên liệu chính"
        ],
        [
          "Socola đen",
          "Nguyên liệu chính"
        ],
        [
          "Đường la hán quả",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy",
        "Mẹ bầu TĐTK",
        "Người tiểu đường"
      ],
      "theme": {
        "bg": "#3A2419",
        "ink": "#F6E9DA",
        "muted": "rgba(246,233,218,.82)",
        "line": "rgba(246,233,218,.2)",
        "card": "rgba(255,255,255,.08)",
        "word": "rgba(255,255,255,.06)"
      }
    },
    {
      "visible": true,
      "id": "banh-mi-nguyen-cam-hat",
      "name": "Bánh mì nguyên cám hạt",
      "word": "NGUYÊN CÁM",
      "image": "images/banh-mi-nguyen-cam-hat.webp",
      "desc": "Bột mì nguyên cám, hạt lanh, hạt hướng dương. Không thêm đường.",
      "sweet": "none",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Bột mì nguyên cám",
          "Nguyên liệu chính"
        ],
        [
          "Hạt lanh",
          "Hạt & ngũ cốc"
        ],
        [
          "Hạt hướng dương",
          "Hạt & ngũ cốc"
        ]
      ],
      "fit": [
        "Người ăn healthy",
        "Mẹ bầu TĐTK",
        "Người tiểu đường"
      ],
      "theme": {
        "bg": "#5E6E3E",
        "ink": "#FFFFFF",
        "muted": "rgba(255,255,255,.82)",
        "line": "rgba(255,255,255,.24)",
        "card": "rgba(255,255,255,.12)",
        "word": "rgba(255,255,255,.08)"
      }
    },
    {
      "visible": true,
      "id": "banh-chuoi-yen-mach",
      "name": "Bánh chuối yến mạch",
      "word": "CHUỐI",
      "image": "images/banh-chuoi-yen-mach.webp",
      "desc": "Bánh chuối mềm ẩm, ngọt từ chuối chín và chà là.",
      "sweet": "fruit",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Chuối chín",
          "Nguyên liệu chính"
        ],
        [
          "Yến mạch",
          "Hạt & ngũ cốc"
        ],
        [
          "Chà là",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy"
      ],
      "theme": {
        "bg": "#F3E3A8",
        "ink": "#2B2118",
        "muted": "rgba(43,33,24,.8)",
        "line": "rgba(43,33,24,.16)",
        "card": "rgba(255,255,255,.45)",
        "word": "rgba(160,110,20,.12)"
      }
    },
    {
      "visible": true,
      "id": "bong-lan-hanh-nhan",
      "name": "Bông lan hạnh nhân",
      "word": "HẠNH NHÂN",
      "image": "images/bong-lan-hanh-nhan.webp",
      "desc": "Bông lan bột hạnh nhân, erythritol, kem sữa chua và mâm xôi — hợp làm bánh sinh nhật ít đường.",
      "sweet": "diet",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Bột hạnh nhân",
          "Nguyên liệu chính"
        ],
        [
          "Erythritol",
          "Tạo ngọt"
        ],
        [
          "Kem sữa chua",
          "Hương vị"
        ],
        [
          "Mâm xôi",
          "Hương vị"
        ]
      ],
      "fit": [
        "Người ăn healthy",
        "Mẹ bầu TĐTK",
        "Người tiểu đường"
      ],
      "theme": {
        "bg": "#CFE0D6",
        "ink": "#1F2B24",
        "muted": "rgba(31,43,36,.8)",
        "line": "rgba(31,43,36,.16)",
        "card": "rgba(255,255,255,.45)",
        "word": "rgba(30,70,50,.08)"
      }
    },
    {
      "visible": true,
      "id": "muffin-bi-do",
      "name": "Muffin bí đỏ",
      "word": "BÍ ĐỎ",
      "image": "images/muffin-bi-do.webp",
      "desc": "Bí đỏ nghiền, quế, hạt bí, ngọt nhẹ từ mật hoa dừa.",
      "sweet": "nectar",
      "price": null,
      "nutrition": {
        "sugar": null,
        "carb": null,
        "gi": null,
        "weight": null
      },
      "ingredients": [
        [
          "Bí đỏ nghiền",
          "Nguyên liệu chính"
        ],
        [
          "Quế",
          "Hương vị"
        ],
        [
          "Hạt bí",
          "Hạt & ngũ cốc"
        ],
        [
          "Mật hoa dừa",
          "Tạo ngọt"
        ]
      ],
      "fit": [
        "Người ăn healthy"
      ],
      "theme": {
        "bg": "#D9692E",
        "ink": "#2B1208",
        "muted": "rgba(43,18,8,.85)",
        "line": "rgba(43,18,8,.2)",
        "card": "rgba(255,255,255,.2)",
        "word": "rgba(255,255,255,.2)"
      }
    }
  ],
  "layouts": {
    "cat": [
      {
        "label": "Mứt trái cây",
        "ids": [
          "mut-dau-cha-la",
          "mut-viet-quat-co-ngot",
          "mut-cam-mat-hoa-dua"
        ]
      },
      {
        "label": "Bánh quy & granola",
        "ids": [
          "quy-yen-mach-chuoi",
          "granola-mat-hoa-dua",
          "quy-socola-den"
        ]
      },
      {
        "label": "Bánh nướng",
        "ids": [
          "banh-mi-nguyen-cam-hat",
          "banh-chuoi-yen-mach",
          "bong-lan-hanh-nhan",
          "muffin-bi-do"
        ]
      }
    ],
    "goal": [
      {
        "label": "Kiêng đường",
        "ids": [
          "mut-viet-quat-co-ngot",
          "quy-socola-den",
          "banh-mi-nguyen-cam-hat",
          "bong-lan-hanh-nhan"
        ]
      },
      {
        "label": "Giảm cân",
        "ids": [
          "quy-yen-mach-chuoi",
          "granola-mat-hoa-dua",
          "banh-chuoi-yen-mach"
        ]
      },
      {
        "label": "Ăn vặt healthy",
        "ids": [
          "mut-dau-cha-la",
          "mut-cam-mat-hoa-dua",
          "muffin-bi-do"
        ]
      }
    ],
    "sugar": [
      {
        "label": "Không đường",
        "ids": [
          "banh-mi-nguyen-cam-hat",
          "mut-viet-quat-co-ngot",
          "quy-socola-den",
          "bong-lan-hanh-nhan"
        ]
      },
      {
        "label": "Ít đường · mật hoa",
        "ids": [
          "mut-cam-mat-hoa-dua",
          "granola-mat-hoa-dua",
          "muffin-bi-do"
        ]
      },
      {
        "label": "Đường trái cây",
        "ids": [
          "mut-dau-cha-la",
          "quy-yen-mach-chuoi",
          "banh-chuoi-yen-mach"
        ]
      }
    ]
  }
}$tiem$);

commit;

select 'Xong. Web đã có ' || jsonb_array_length(data -> 'products') || ' món, ' || (select count(*) from public.admins) || ' admin.' as ket_qua from public.site_content;
