-- A floor PIN the owner can read back and send on WhatsApp. Owners keep email login.
ALTER TABLE users ADD COLUMN IF NOT EXISTS pin TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS users_employee_pin_unique ON users (pin) WHERE pin IS NOT NULL AND role = 'employee';

UPDATE users SET pin = '2468' WHERE lower(email) = 'bilal@sample.pk' AND pin IS NULL;
UPDATE users SET pin = '1357' WHERE lower(email) = 'sana@sample.pk' AND pin IS NULL;

-- One open retry per person per scenario. It stays required until a score reaches 80.
CREATE TABLE IF NOT EXISTS practice_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scenario_id UUID NOT NULL REFERENCES scenarios(id) ON DELETE CASCADE,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (employee_id, scenario_id)
);
