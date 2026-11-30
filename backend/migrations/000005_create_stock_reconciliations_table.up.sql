-- 000005_create_stock_reconciliations_table.up.sql
CREATE TABLE IF NOT EXISTS stock_reconciliations (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL REFERENCES products(id),
    user_id INTEGER NOT NULL REFERENCES users(id),
    system_stock NUMERIC(15, 3),             -- NULL if previously "Belum dihitung"
    physical_stock NUMERIC(15, 3) NOT NULL CHECK (physical_stock >= 0),
    difference NUMERIC(15, 3),               -- physical_stock - system_stock (NULL if previously uncounted)
    reason TEXT NOT NULL,                    -- e.g. "Hitung fisik awal", "Selisih hitung bulanan", "Barang rusak"
    transaction_id INTEGER REFERENCES stock_transactions(id), -- Linked stock_adjustment transaction
    reconciled_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_reconciliations_product ON stock_reconciliations(product_id);
CREATE INDEX IF NOT EXISTS idx_reconciliations_user ON stock_reconciliations(user_id);
CREATE INDEX IF NOT EXISTS idx_reconciliations_date ON stock_reconciliations(reconciled_at);

