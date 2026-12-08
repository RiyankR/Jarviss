/*
# Create Life Hub tables for money tracking and pantry planning

1. New Tables
- `money_transactions`
  - `id` (uuid, primary key)
  - `user_id` (uuid, authenticated owner, references auth.users)
  - `title` (text, required name of the income or expense)
  - `amount` (numeric, positive amount in the user's currency)
  - `type` (text, income or expense)
  - `category` (text, such as Food, Transport, Study, or Other)
  - `transaction_date` (date, defaults to today)
  - `created_at` (timestamp)
- `pantry_items`
  - `id` (uuid, primary key)
  - `user_id` (uuid, authenticated owner, references auth.users)
  - `name` (text, required ingredient name)
  - `quantity` (text, optional quantity or serving note)
  - `category` (text, defaults to Other)
  - `created_at` (timestamp)
2. Security
- Enable RLS on both tables.
- Grant CRUD access to authenticated users only.
- Add separate owner-scoped SELECT, INSERT, UPDATE, and DELETE policies for each table.
3. Important Notes
- Amounts are stored as positive values; `type` determines whether they add to income or expenses.
- Pantry records are private to the signed-in user and power the on-device recipe suggestions.
- All definitions are idempotent so this migration can be safely replayed.
*/

CREATE TABLE IF NOT EXISTS money_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  type text NOT NULL DEFAULT 'expense' CHECK (type IN ('income', 'expense')),
  category text NOT NULL DEFAULT 'Other',
  transaction_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS pantry_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  quantity text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Other',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE money_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pantry_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON money_transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON pantry_items TO authenticated;

DROP POLICY IF EXISTS "select_own_money_transactions" ON money_transactions;
CREATE POLICY "select_own_money_transactions" ON money_transactions FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_money_transactions" ON money_transactions;
CREATE POLICY "insert_own_money_transactions" ON money_transactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_money_transactions" ON money_transactions;
CREATE POLICY "update_own_money_transactions" ON money_transactions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_money_transactions" ON money_transactions;
CREATE POLICY "delete_own_money_transactions" ON money_transactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "select_own_pantry_items" ON pantry_items;
CREATE POLICY "select_own_pantry_items" ON pantry_items FOR SELECT TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "insert_own_pantry_items" ON pantry_items;
CREATE POLICY "insert_own_pantry_items" ON pantry_items FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "update_own_pantry_items" ON pantry_items;
CREATE POLICY "update_own_pantry_items" ON pantry_items FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "delete_own_pantry_items" ON pantry_items;
CREATE POLICY "delete_own_pantry_items" ON pantry_items FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_money_transactions_user_date ON money_transactions (user_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_pantry_items_user_name ON pantry_items (user_id, name);
