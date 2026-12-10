/*
# Create user settings and alarms tables + wallpapers storage bucket

1. New Tables
- `user_settings` — one row per user for personalization:
  - `id` (uuid, primary key)
  - `user_id` (uuid, unique, defaults to the authenticated user)
  - `jarvis_name` (text) — the name JARVIS uses in the voice greeting
  - `voice_rate` (numeric) — speaking speed for the greeting voice
  - `voice_pitch` (numeric) — speaking tone/depth for the greeting voice
  - `wallpaper_path` (text, nullable) — path of the user's uploaded wallpaper inside the private `wallpapers` storage bucket
- `alarms` — user-created alarms:
  - `id` (uuid, primary key)
  - `user_id` (uuid, defaults to the authenticated user)
  - `label` (text) — alarm name shown in the notification
  - `alarm_time` (time) — time of day, HH:MM
  - `days` (integer array) — days of the week the alarm repeats (0 = Sunday)
  - `is_active` (boolean) — whether the alarm fires

2. Storage
- Creates the private `wallpapers` bucket (no public access).
- Policies on `storage.objects` so each authenticated user can only upload, read,
  change, and delete files inside their own folder: `wallpapers/<user_id>/...`.

3. Security
- RLS enabled on both new tables.
- Owner-scoped CRUD policies (auth.uid() = user_id), four separate policies per table.
- Grants to `authenticated` only for the columns and verbs the app uses.
- Wallpapers stay private: served through short-lived signed URLs only.

4. Notes
- Fully idempotent: safe to re-run on an existing database.
*/

CREATE TABLE IF NOT EXISTS user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  jarvis_name text NOT NULL DEFAULT '',
  voice_rate numeric NOT NULL DEFAULT 0.95 CHECK (voice_rate >= 0.5 AND voice_rate <= 2),
  voice_pitch numeric NOT NULL DEFAULT 0.8 CHECK (voice_pitch >= 0.5 AND voice_pitch <= 2),
  wallpaper_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alarms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL,
  alarm_time time NOT NULL,
  days int4[] NOT NULL DEFAULT ARRAY[0, 1, 2, 3, 4, 5, 6],
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alarms_user_active ON alarms (user_id) WHERE is_active;

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE alarms ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON user_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON alarms TO authenticated;

DROP POLICY IF EXISTS "select_own_user_settings" ON user_settings;
CREATE POLICY "select_own_user_settings" ON user_settings FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_user_settings" ON user_settings;
CREATE POLICY "insert_own_user_settings" ON user_settings FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_user_settings" ON user_settings;
CREATE POLICY "update_own_user_settings" ON user_settings FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_user_settings" ON user_settings;
CREATE POLICY "delete_own_user_settings" ON user_settings FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_alarms" ON alarms;
CREATE POLICY "select_own_alarms" ON alarms FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_alarms" ON alarms;
CREATE POLICY "insert_own_alarms" ON alarms FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_alarms" ON alarms;
CREATE POLICY "update_own_alarms" ON alarms FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_alarms" ON alarms;
CREATE POLICY "delete_own_alarms" ON alarms FOR DELETE
TO authenticated USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public)
VALUES ('wallpapers', 'wallpapers', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "wallpapers_select_own_folder" ON storage.objects;
CREATE POLICY "wallpapers_select_own_folder" ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'wallpapers' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "wallpapers_insert_own_folder" ON storage.objects;
CREATE POLICY "wallpapers_insert_own_folder" ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'wallpapers' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "wallpapers_update_own_folder" ON storage.objects;
CREATE POLICY "wallpapers_update_own_folder" ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'wallpapers' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'wallpapers' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "wallpapers_delete_own_folder" ON storage.objects;
CREATE POLICY "wallpapers_delete_own_folder" ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'wallpapers' AND (storage.foldername(name))[1] = auth.uid()::text);
