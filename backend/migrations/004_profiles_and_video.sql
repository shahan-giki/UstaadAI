-- Shop logo, people photos, and the practice clip the owner can watch later.
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS logo_key TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_key TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE training_sessions ADD COLUMN IF NOT EXISTS video_key TEXT;

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    WHERE rel.relname = 'businesses'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%industry%'
  LOOP
    EXECUTE format('ALTER TABLE businesses DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE businesses
  ADD CONSTRAINT businesses_industry_check
  CHECK (industry IN ('retail_clothing', 'electronics', 'restaurant', 'pharmacy', 'salon', 'general'));
