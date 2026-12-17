-- ============================================================================
-- EventIn - Supabase Seed Data (Festival Seni Exhibition in Bandung)
-- Target schema: C:\laragon\www\simulasiLks\eventin-frontend\supabase-schema.sql
--
-- Prerequisites:
--   1. Run supabase-schema.sql first in the Supabase SQL Editor.
--   2. Ensure at least one user exists in auth.users / public.profiles.
--      Tip: To promote a registered account to organizer before/after seeding:
--      UPDATE public.profiles SET role = 'organizer' WHERE email = 'organizer@example.com';
-- ============================================================================

DO $$
DECLARE
  v_organizer_id uuid;
  v_event_id bigint;
  v_start_date date := (current_date + 7);
  v_end_date   date := (current_date + 8);
BEGIN
  -- 1. Resolve organizer_id: prefer an existing 'organizer' profile,
  --    otherwise fall back to any existing profile in public.profiles.
  SELECT id INTO v_organizer_id
  FROM public.profiles
  WHERE role = 'organizer'
  ORDER BY created_at ASC
  LIMIT 1;

  IF v_organizer_id IS NULL THEN
    SELECT id INTO v_organizer_id
    FROM public.profiles
    ORDER BY created_at ASC
    LIMIT 1;

    IF v_organizer_id IS NULL THEN
      RAISE EXCEPTION 'No profile found in public.profiles. Register at least one user in Supabase Auth first, then re-run this seed.';
    END IF;

    RAISE NOTICE 'No organizer profile found; falling back to profile id % (consider promoting its role to organizer).', v_organizer_id;
  END IF;

  -- 2. Insert dummy exhibition event ("Festival Seni" in Bandung) as draft first
  --    because validate_event_publish() requires >= 1 session before publishing.
  SELECT id INTO v_event_id
  FROM public.events
  WHERE slug = 'festival-seni-bandung';

  IF v_event_id IS NULL THEN
    INSERT INTO public.events (
      organizer_id,
      name,
      slug,
      description,
      city,
      start_date,
      end_date,
      banner,
      is_published
    )
    VALUES (
      v_organizer_id,
      'Festival Seni',
      'festival-seni-bandung',
      'Pameran seni rupa kontemporer, instalasi ruang publik, lokakarya cetak grafis, dan diskusi seniman lokal di Kota Bandung. Terbuka untuk mahasiswa, kolektor, dan masyarakat umum.',
      'Bandung',
      v_start_date,
      v_end_date,
      NULL,
      false
    )
    RETURNING id INTO v_event_id;
  END IF;

  -- 3. Insert 3 non-overlapping sessions (free exhibition, free talkshow, paid workshop)
  IF NOT EXISTS (
    SELECT 1 FROM public.sessions
    WHERE event_id = v_event_id AND title = 'Pembukaan & Tur Pameran Seni Rupa'
  ) THEN
    INSERT INTO public.sessions (
      event_id, title, speaker, room, start_time, end_time, quota, type, price
    ) VALUES (
      v_event_id,
      'Pembukaan & Tur Pameran Seni Rupa',
      'Raka Pratama (Kurator)',
      'Galeri Utama Braga',
      (v_start_date::text || ' 09:00:00+07')::timestamptz,
      (v_start_date::text || ' 12:00:00+07')::timestamptz,
      120,
      'free',
      0
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.sessions
    WHERE event_id = v_event_id AND title = 'Talkshow: Ekosistem Seni Kontemporer Bandung'
  ) THEN
    INSERT INTO public.sessions (
      event_id, title, speaker, room, start_time, end_time, quota, type, price
    ) VALUES (
      v_event_id,
      'Talkshow: Ekosistem Seni Kontemporer Bandung',
      'Nadia Kusuma & Kolektif Ruang',
      'Ruang Diskusi Dago',
      (v_start_date::text || ' 13:30:00+07')::timestamptz,
      (v_start_date::text || ' 16:30:00+07')::timestamptz,
      80,
      'free',
      0
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.sessions
    WHERE event_id = v_event_id AND title = 'Lokakarya Lukis & Cetak Grafis Eksperimental'
  ) THEN
    INSERT INTO public.sessions (
      event_id, title, speaker, room, start_time, end_time, quota, type, price
    ) VALUES (
      v_event_id,
      'Lokakarya Lukis & Cetak Grafis Eksperimental',
      'Dimas Ardiansyah',
      'Studio Kreatif Gedung Sate',
      (v_end_date::text || ' 10:00:00+07')::timestamptz,
      (v_end_date::text || ' 13:00:00+07')::timestamptz,
      35,
      'paid',
      75000.00
    );
  END IF;

  -- 4. Publish the event now that its sessions exist
  UPDATE public.events
  SET is_published = true
  WHERE id = v_event_id
    AND is_published = false;
END $$;
