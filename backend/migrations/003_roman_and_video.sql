-- Roman Urdu situation text, shown when the employee prefers Roman Urdu.
ALTER TABLE scenarios ADD COLUMN IF NOT EXISTS situation_roman TEXT NOT NULL DEFAULT '';

-- Video practice uses the same scored session as text and voice.
ALTER TABLE training_sessions DROP CONSTRAINT IF EXISTS training_sessions_input_mode_check;

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT con.conname
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    WHERE rel.relname = 'training_sessions'
      AND con.contype = 'c'
      AND pg_get_constraintdef(con.oid) ILIKE '%input_mode%'
  LOOP
    EXECUTE format('ALTER TABLE training_sessions DROP CONSTRAINT %I', r.conname);
  END LOOP;
END $$;

ALTER TABLE training_sessions
  ADD CONSTRAINT training_sessions_input_mode_check
  CHECK (input_mode IN ('text', 'voice', 'video'));

-- Sample rows created before this column existed. New seeds write these values directly.
UPDATE scenarios SET situation_roman = 'Ek purani customer teen suit kharid rahi hain aur 15 percent discount maang rahi hain. Aap akele counter par hain.'
 WHERE title = 'Regular customer wants 15% discount (Sample)' AND situation_roman = '';

UPDATE scenarios SET situation_roman = situation_ur
 WHERE type = 'english_conversation' AND situation_roman = '';
