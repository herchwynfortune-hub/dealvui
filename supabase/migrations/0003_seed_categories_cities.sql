insert into cities (name, slug) values
  ('Hà Nội', 'ha-noi'),
  ('TP. Hồ Chí Minh', 'tp-ho-chi-minh'),
  ('Đà Nẵng', 'da-nang'),
  ('Hải Phòng', 'hai-phong'),
  ('Cần Thơ', 'can-tho'),
  ('Nha Trang', 'nha-trang')
on conflict (slug) do nothing;

insert into categories (name, slug, icon) values
  ('Ẩm thực', 'am-thuc', 'utensils'),
  ('Làm đẹp & Spa', 'lam-dep-spa', 'sparkles'),
  ('Giải trí', 'giai-tri', 'ticket'),
  ('Du lịch & Khách sạn', 'du-lich-khach-san', 'plane'),
  ('Mua sắm', 'mua-sam', 'shopping-bag'),
  ('Sức khỏe', 'suc-khoe', 'heart-pulse')
on conflict (slug) do nothing;
