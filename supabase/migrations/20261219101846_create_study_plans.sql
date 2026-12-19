/*
# Create study plans and checklist items tables

1. New Tables
- `study_plans` — a named range of days the user drags-select on the calendar (e.g. exam prep block):
  - `id` (uuid, primary key)
  - `user_id` (uuid, defaults to the authenticated user)
  - `title` (text) — plan name, e.g. "Physics finals prep"
  - `start_date` (date) — first day of the range
  - `end_date` (date) — last day of the range
  - `color` (text) — highlight color used on the calendar
  - `created_at` (timestamp)
- `study_plan_items` — checklist entries belonging to a plan:
  - `id` (uuid, primary key)
  - `user_id` (uuid, defaults to the authenticated user)
  - `plan_id` (uuid) — references study_plans, cascade-deleted with its plan
  - `label` (text) — the checklist task, e.g. "Chapter 1 review"
  - `is_done` (boolean) — checked off or not
  - `created_at` (timestamp)

2. Security
- RLS enabled on both tables.
- Four separate owner-scoped policies per table (auth.uid() = user_id), authenticated only.
- Grants to `authenticated` only, for the columns and verbs the app uses.
- Checklist items are double-scoped: policies verify both user_id ownership and
  that the parent plan belongs to the same user.

3. Notes
- Fully idempotent: safe to re-run on an existing database.
*/

CREATE TABLE IF NOT EXISTS study_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  color text NOT NULL DEFAULT '#00d4ff',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT study_plans_date_order CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS study_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES study_plans(id) ON DELETE CASCADE,
  label text NOT NULL,
  is_done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_study_plans_user_dates ON study_plans (user_id, start_date);
CREATE INDEX IF NOT EXISTS idx_study_plan_items_plan ON study_plan_items (plan_id);

ALTER TABLE study_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE study_plan_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON study_plans TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON study_plan_items TO authenticated;

DROP POLICY IF EXISTS "select_own_study_plans" ON study_plans;
CREATE POLICY "select_own_study_plans" ON study_plans FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_study_plans" ON study_plans;
CREATE POLICY "insert_own_study_plans" ON study_plans FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_study_plans" ON study_plans;
CREATE POLICY "update_own_study_plans" ON study_plans FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_study_plans" ON study_plans;
CREATE POLICY "delete_own_study_plans" ON study_plans FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_study_plan_items" ON study_plan_items;
CREATE POLICY "select_own_study_plan_items" ON study_plan_items FOR SELECT
TO authenticated USING (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_items.plan_id AND study_plans.user_id = auth.uid())
);

DROP POLICY IF EXISTS "insert_own_study_plan_items" ON study_plan_items;
CREATE POLICY "insert_own_study_plan_items" ON study_plan_items FOR INSERT
TO authenticated WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_items.plan_id AND study_plans.user_id = auth.uid())
);

DROP POLICY IF EXISTS "update_own_study_plan_items" ON study_plan_items;
CREATE POLICY "update_own_study_plan_items" ON study_plan_items FOR UPDATE
TO authenticated USING (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_items.plan_id AND study_plans.user_id = auth.uid())
) WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_items.plan_id AND study_plans.user_id = auth.uid())
);

DROP POLICY IF EXISTS "delete_own_study_plan_items" ON study_plan_items;
CREATE POLICY "delete_own_study_plan_items" ON study_plan_items FOR DELETE
TO authenticated USING (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM study_plans WHERE study_plans.id = study_plan_items.plan_id AND study_plans.user_id = auth.uid())
);
