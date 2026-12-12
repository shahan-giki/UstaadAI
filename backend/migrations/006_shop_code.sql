-- A shop code the staff type with their PIN. The PIN is unique inside one shop, not across every shop.
ALTER TABLE businesses ADD COLUMN IF NOT EXISTS code TEXT;

UPDATE businesses
   SET code = upper(substr(md5(id::text), 1, 6))
 WHERE code IS NULL OR code = '';

CREATE UNIQUE INDEX IF NOT EXISTS businesses_code_lower ON businesses (lower(code));

DROP INDEX IF EXISTS users_employee_pin_unique;
CREATE UNIQUE INDEX IF NOT EXISTS users_employee_pin_business
  ON users (business_id, pin)
  WHERE pin IS NOT NULL AND role = 'employee';
