insert into amenities (name) values
  ('Air conditioning'),
  ('CCTV'),
  ('Furnished'),
  ('Kitchen'),
  ('Laundry area'),
  ('Parking'),
  ('Pet-friendly'),
  ('Private bathroom'),
  ('Water included'),
  ('Wi-Fi')
on conflict (name) do nothing;
