-- Cafe Qasim Migration 002: Populate image_url for 56 Menu Items & 3 Deals
-- SAFE: Only updates rows where image_url IS NULL so custom admin photos are never overwritten.
-- Review before executing in Supabase SQL Editor.

UPDATE public.menu_items AS m
SET image_url = v.image_url
FROM (VALUES
  ('Aloo Paratha', '/images/menu/item-1-aloo-paratha.jpg'),
  ('Chicken Paratha', '/images/menu/item-2-chicken-paratha.jpg'),
  ('Sada Paratha', '/images/menu/item-3-sada-paratha.jpg'),
  ('Desi Omelette', '/images/menu/item-4-desi-omelette.jpg'),
  ('Fry Egg (Half Fry)', '/images/menu/item-5-fry-egg-half-fry.jpg'),
  ('Channay Plate', '/images/menu/item-6-channay-plate.jpg'),
  ('Halwa Puri Nashta', '/images/menu/item-7-halwa-puri-nashta.jpg'),
  ('Doodh Patti + Paratha', '/images/menu/item-8-doodh-patti-paratha.jpg'),
  ('Qeema Paratha', '/images/menu/item-9-qeema-paratha.jpg'),
  ('Chicken Salan (Half Plate)', '/images/menu/item-10-chicken-salan-half-plate.jpg'),
  ('Chicken Salan (Full Plate)', '/images/menu/item-11-chicken-salan-full-plate.jpg'),
  ('Daal Fry Tarka (Half Plate)', '/images/menu/item-12-daal-fry-tarka-half-plate.jpg'),
  ('Daal Fry Tarka (Full Plate)', '/images/menu/item-13-daal-fry-tarka-full-plate.jpg'),
  ('Mix Sabzi (Half Plate)', '/images/menu/item-14-mix-sabzi-half-plate.jpg'),
  ('Mix Sabzi (Full Plate)', '/images/menu/item-15-mix-sabzi-full-plate.jpg'),
  ('Aloo Gosht (Half Plate)', '/images/menu/item-16-aloo-gosht-half-plate.jpg'),
  ('Aloo Gosht (Full Plate)', '/images/menu/item-17-aloo-gosht-full-plate.jpg'),
  ('Palak Chicken (Half Plate)', '/images/menu/item-18-palak-chicken-half-plate.jpg'),
  ('Palak Chicken (Full Plate)', '/images/menu/item-19-palak-chicken-full-plate.jpg'),
  ('Chicken Qorma (Half Plate)', '/images/menu/item-20-chicken-qorma-half-plate.jpg'),
  ('Chicken Qorma (Full Plate)', '/images/menu/item-21-chicken-qorma-full-plate.jpg'),
  ('Daal Mash Fry (Half Plate)', '/images/menu/item-22-daal-mash-fry-half-plate.jpg'),
  ('Daal Mash Fry (Full Plate)', '/images/menu/item-23-daal-mash-fry-full-plate.jpg'),
  ('Bhindi Masala (Half Plate)', '/images/menu/item-24-bhindi-masala-half-plate.jpg'),
  ('Bhindi Masala (Full Plate)', '/images/menu/item-25-bhindi-masala-full-plate.jpg'),
  ('Chicken Biryani', '/images/menu/item-26-chicken-biryani.jpg'),
  ('Chicken Karahi (Half)', '/images/menu/item-27-chicken-karahi-half.jpg'),
  ('Chicken Karahi (Full)', '/images/menu/item-28-chicken-karahi-full.jpg'),
  ('Mutton Karahi (Half)', '/images/menu/item-29-mutton-karahi-half.jpg'),
  ('Mutton Karahi (Full)', '/images/menu/item-30-mutton-karahi-full.jpg'),
  ('White Chicken Karahi', '/images/menu/item-31-white-chicken-karahi.jpg'),
  ('Chicken Handi', '/images/menu/item-32-chicken-handi.jpg'),
  ('Tandoori Naan', '/images/menu/item-33-tandoori-naan.jpg'),
  ('Roti', '/images/menu/item-34-roti.jpg'),
  ('Chicken Seekh Kebab', '/images/menu/item-35-chicken-seekh-kebab.jpg'),
  ('Beef Seekh Kebab', '/images/menu/item-36-beef-seekh-kebab.jpg'),
  ('Chicken Tikka Leg', '/images/menu/item-37-chicken-tikka-leg.jpg'),
  ('Chicken Tikka Chest', '/images/menu/item-38-chicken-tikka-chest.jpg'),
  ('Malai Boti', '/images/menu/item-39-malai-boti.jpg'),
  ('Chicken Boti', '/images/menu/item-40-chicken-boti.jpg'),
  ('BBQ Wings (6 pc)', '/images/menu/item-41-bbq-wings-6-pc.jpg'),
  ('BBQ Platter', '/images/menu/item-42-bbq-platter.jpg'),
  ('Reshmi Kebab', '/images/menu/item-43-reshmi-kebab.jpg'),
  ('Zinger Burger', '/images/menu/item-44-zinger-burger.jpg'),
  ('Beef Burger', '/images/menu/item-45-beef-burger.jpg'),
  ('Chicken Shawarma', '/images/menu/item-46-chicken-shawarma.jpg'),
  ('Chicken Tikka Pizza (M)', '/images/menu/item-47-chicken-tikka-pizza-m.jpg'),
  ('French Fries', '/images/menu/item-48-french-fries.jpg'),
  ('Loaded Fries', '/images/menu/item-49-loaded-fries.jpg'),
  ('Chicken Nuggets (6 pc)', '/images/menu/item-50-chicken-nuggets-6-pc.jpg'),
  ('Kashmiri Chai', '/images/menu/item-51-kashmiri-chai.jpg'),
  ('Sweet Lassi', '/images/menu/item-52-sweet-lassi.jpg'),
  ('Mint Lemonade', '/images/menu/item-53-mint-lemonade.jpg'),
  ('Fresh Orange Juice', '/images/menu/item-54-fresh-orange-juice.jpg'),
  ('Cold Drink', '/images/menu/item-55-cold-drink.jpg'),
  ('Green Tea Qahwa', '/images/menu/item-56-green-tea-qahwa.jpg')
) AS v(name, image_url)
WHERE m.name = v.name
  AND m.image_url IS NULL;

UPDATE public.deals AS d
SET image_url = v.image_url
FROM (VALUES
  ('Family Deal', '/images/deals/deal-101-family-deal.jpg'),
  ('BBQ Platter Deal', '/images/deals/deal-102-bbq-platter-deal.jpg'),
  ('Student Deal', '/images/deals/deal-103-student-deal.jpg')
) AS v(name, image_url)
WHERE d.name = v.name
  AND d.image_url IS NULL;
