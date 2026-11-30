-- =====================================================
-- Supabase хүснэгтийн эрхүүд
-- Supabase → SQL Editor дээр ажиллуулна.
-- Хүснэгтүүд үүссэний дараа нэг удаа ажиллуулахад хангалттай.
-- =====================================================

-- Зочид аяллыг зөвхөн уншина. RLS policy нь харагдах мөрүүдийг хязгаарлана.
grant select on table public.trips to anon, authenticated;

-- Серверийн secret түлхүүр аялал нэмэх, засах, устгахдаа ашиглана.
grant all privileges on table public.trips to service_role;
grant usage, select on sequence public.trips_id_seq to service_role;

-- Админы бүртгэлд зөвхөн серверийн secret түлхүүр хандана.
grant all privileges on table public.admins to service_role;
grant usage, select on sequence public.admins_id_seq to service_role;
