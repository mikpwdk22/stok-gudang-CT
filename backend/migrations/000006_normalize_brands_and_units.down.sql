r -- 000006_normalize_brands_and_units.down.sql

-- 1. Re-add plain-text columns
ALTER TABLE products
    ADD COLUMN IF NOT EXISTS brand VARCHAR(100),
    ADD COLUMN IF NOT EXISTS stock_unit VARCHAR(30);

-- 2. Restore text values from brands and units
UPDATE products p
SET brand = b.name
FROM brands b
WHERE p.brand_id = b.id;

UPDATE products p
SET stock_unit = u.name
FROM units u
WHERE p.unit_id = u.id;

-- 3. Drop new indexes and foreign key columns
DROP INDEX IF EXISTS idx_products_name_brand_id;
DROP INDEX IF EXISTS idx_products_brand_id;
DROP INDEX IF EXISTS idx_products_unit_id;

ALTER TABLE products
    DROP COLUMN IF EXISTS brand_id,
    DROP COLUMN IF EXISTS unit_id;

-- 4. Restore old indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_name_brand ON products (name, COALESCE(brand, ''));
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);

-- 5. Drop brands and units tables
DROP TABLE IF EXISTS units;
DROP TABLE IF EXISTS brands;
