-- Fictional styling suggestions, not thermal safety ratings. Fresh sample installation ONLY.
SET NAMES utf8mb4;
START TRANSACTION;
UPDATE products SET temp_min=10,temp_max=18 WHERE id=8;
UPDATE products SET temp_min=18,temp_max=26 WHERE id=10;
UPDATE products SET temp_min=8,temp_max=16 WHERE id=11;
UPDATE products SET temp_min=18,temp_max=26 WHERE id=14;
UPDATE products SET temp_min=10,temp_max=18 WHERE id=15;
UPDATE products SET temp_min=9,temp_max=18 WHERE id=16;
UPDATE products SET temp_min=10,temp_max=18 WHERE id=17;
-- Opening allocation matches the closing stock in 02. Other products keep a single pool.
INSERT INTO product_sizes(product_id,size_code,quantity) VALUES
(3,'28',3),
(3,'29',4),
(3,'30',5),
(3,'31',4),
(3,'32',3),
(5,'S',3),
(5,'M',4),
(5,'L',4),
(5,'XL',3),
(6,'S',2),
(6,'M',4),
(6,'L',2),
(6,'XL',1),
(8,'S',1),
(8,'M',3),
(8,'L',2),
(8,'XL',1),
(10,'S',0),
(10,'M',0),
(10,'L',0),
(10,'XL',0),
(11,'S',2),
(11,'M',5),
(11,'L',5),
(11,'XL',2),
(12,'S',1),
(12,'M',3),
(12,'L',2),
(12,'XL',1),
(13,'39',1),
(13,'40',2),
(13,'41',2),
(13,'42',2),
(13,'43',1);
COMMIT;
