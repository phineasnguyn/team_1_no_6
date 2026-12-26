-- Apply once after 03-orders, while all writers are stopped. No demo data here.
SET NAMES utf8mb4;
ALTER TABLE products
 ADD COLUMN temp_min TINYINT NULL,
 ADD COLUMN temp_max TINYINT NULL,
 ADD CONSTRAINT chk_product_temperature CHECK (
  (temp_min IS NULL AND temp_max IS NULL) OR
  (temp_min IS NOT NULL AND temp_max IS NOT NULL AND temp_min >= -50 AND temp_max <= 60 AND temp_min <= temp_max)
 );
CREATE TABLE product_sizes (
 product_id INT NOT NULL,
 size_code VARCHAR(4) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 quantity INT NOT NULL CHECK (quantity >= 0),
 PRIMARY KEY(product_id,size_code),
 CHECK (size_code <> ''),
 FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB;
-- Empty code is only for items sold without a size, including every old line.
ALTER TABLE carts
 ADD COLUMN size_code VARCHAR(4) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '',
 ADD UNIQUE KEY cart_variant (user_id,product_id,size_code);
ALTER TABLE carts DROP INDEX user_id;
ALTER TABLE order_details
 ADD COLUMN size_code VARCHAR(4) CHARACTER SET ascii COLLATE ascii_bin NOT NULL DEFAULT '';
