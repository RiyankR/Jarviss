/*
# Create health_entries table (dashboard wellness log)

1. New Tables
- `health_entries`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to the authenticated user, references auth.users)
  - `date` (date, not null)
  - `sleep_hours` (integer, not null, default 7)
  - `water_glasses` (integer, not null, default 8)
  - `mood` (text, not null, default 'good', one of good/okay/bad)
  - `created_at` (timestamp)
2. Security
- Enable RLS on `health_entries`.
- Grant CRUD to `authenticated` only (the app requires sign-in).
- Owner-scoped CRUD: each authenticated user can only access their own entries.
3. Notes
- This table backs the Wellness card on the dashboard. It was referenced by the
  app but never created, which caused the dashboard's "data could not be loaded" warning.
*/

CREATE TABLE IF NOT EXISTS health_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  sleep_hours integer NOT NULL DEFAULT 7,
  water_glasses integer NOT NULL DEFAULT 8,
  mood text NOT NULL DEFAULT 'good' CHECK (mood IN ('good', 'okay', 'bad')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE health_entries ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON health_entries TO authenticated;

DROP POLICY IF EXISTS "select_own_health_entries" ON health_entries;
CREATE POLICY "select_own_health_entries" ON health_entries FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_health_entries" ON health_entries;
CREATE POLICY "insert_own_health_entries" ON health_entries FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_health_entries" ON health_entries;
CREATE POLICY "update_own_health_entries" ON health_entries FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_health_entries" ON health_entries;
CREATE POLICY "delete_own_health_entries" ON health_entries FOR DELETE
TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_health_entries_user_date ON health_entries (user_id, date DESC);
