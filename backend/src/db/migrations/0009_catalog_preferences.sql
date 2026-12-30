ALTER TABLE profiles ADD COLUMN IF NOT EXISTS catalog_sort text NOT NULL DEFAULT 'newest';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS catalog_filters jsonb NOT NULL DEFAULT '{}'::jsonb;
