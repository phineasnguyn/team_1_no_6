-- Manual upgrade for the previous 03 schema, after backup and preflight in docs/architecture/upgrades.md.
ALTER TABLE carts ALTER COLUMN quantity SET DEFAULT 1;
