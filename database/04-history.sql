-- Optional fictional demo, imported once into a new installation. Seed stock is the closing balance.
SET NAMES utf8mb4;
START TRANSACTION;
CREATE TEMPORARY TABLE winter_demo (
 n INT PRIMARY KEY, pid INT, units INT, state INT, placed DATETIME
);
SET @first_day=CAST(DATE_FORMAT(CURDATE(),'%Y-%m-01') AS DATE);
INSERT INTO winter_demo VALUES
(1,3,1,3,@first_day-INTERVAL 2 DAY),
(2,5,2,3,@first_day-INTERVAL 2 MONTH+INTERVAL 9 DAY),
(3,6,3,3,@first_day-INTERVAL 3 MONTH+INTERVAL 16 DAY),
(4,7,4,3,@first_day-INTERVAL 4 MONTH+INTERVAL 23 DAY),
(5,8,1,3,@first_day-INTERVAL 5 MONTH+INTERVAL 8 DAY),
(6,9,2,3,@first_day-INTERVAL 6 MONTH+INTERVAL 15 DAY),
(7,11,3,3,@first_day-INTERVAL 7 MONTH+INTERVAL 22 DAY),
(8,12,4,3,@first_day-INTERVAL 8 MONTH+INTERVAL 7 DAY),
(9,13,1,3,@first_day-INTERVAL 9 MONTH+INTERVAL 14 DAY),
(10,14,2,3,@first_day-INTERVAL 10 MONTH+INTERVAL 21 DAY),
(11,15,3,3,@first_day-INTERVAL 11 MONTH+INTERVAL 6 DAY),
(12,16,4,3,@first_day-INTERVAL 1 MONTH+INTERVAL 13 DAY),
(13,8,1,3,@first_day-INTERVAL 2 MONTH+INTERVAL 20 DAY),
(14,9,2,3,@first_day-INTERVAL 3 MONTH+INTERVAL 5 DAY),
(15,11,3,3,@first_day-INTERVAL 4 MONTH+INTERVAL 12 DAY),
(16,12,4,3,@first_day-INTERVAL 5 MONTH+INTERVAL 19 DAY),
(17,13,1,3,@first_day-INTERVAL 6 MONTH+INTERVAL 4 DAY),
(18,15,2,3,@first_day-INTERVAL 7 MONTH+INTERVAL 11 DAY),
(19,6,3,3,@first_day-INTERVAL 8 MONTH+INTERVAL 18 DAY),
(20,8,4,3,@first_day-INTERVAL 9 MONTH+INTERVAL 3 DAY),
(21,13,1,3,@first_day-INTERVAL 10 MONTH+INTERVAL 10 DAY),
(22,8,2,3,@first_day-INTERVAL 11 MONTH+INTERVAL 17 DAY),
(23,12,3,3,@first_day-INTERVAL 1 MONTH+INTERVAL 2 DAY),
(24,15,4,3,@first_day-INTERVAL 2 MONTH+INTERVAL 9 DAY),
(25,8,1,3,@first_day-INTERVAL 3 MONTH+INTERVAL 16 DAY),
(26,6,2,3,@first_day-INTERVAL 4 MONTH+INTERVAL 23 DAY),
(27,3,3,3,@first_day-INTERVAL 5 MONTH+INTERVAL 8 DAY),
(28,11,4,3,@first_day-INTERVAL 6 MONTH+INTERVAL 15 DAY),
(29,14,1,1,NOW()-INTERVAL 6 HOUR),
(30,16,2,2,NOW()-INTERVAL 5 HOUR),
(31,15,3,9,NOW()-INTERVAL 4 HOUR),
(32,9,4,1,NOW()-INTERVAL 3 HOUR);
INSERT INTO orders(order_code,user_id,receiver_name,phone,address,total_amount,status,cancelled_by,cancel_reason,created,updated)
 SELECT CONCAT('OD',DATE_FORMAT(w.placed,'%Y%m%d'),'-',9000+w.n),1+MOD(w.n+1,2),
 IF(MOD(w.n,2)=1,'Minh Anh','Khánh An'),'0900000000','Địa chỉ minh họa, Hà Nội',
 p.price*w.units,w.state,IF(w.state=9,1,NULL),IF(w.state=9,'Đặt nhầm',NULL),w.placed,
 CASE w.state WHEN 3 THEN w.placed+INTERVAL 2 DAY WHEN 1 THEN w.placed ELSE w.placed+INTERVAL 1 HOUR END
 FROM winter_demo w JOIN products p ON p.id=w.pid;
CREATE TEMPORARY TABLE winter_ids AS
 SELECT o.id,o.user_id,w.* FROM winter_demo w JOIN orders o
 ON o.order_code=CONCAT('OD',DATE_FORMAT(w.placed,'%Y%m%d'),'-',9000+w.n);
INSERT INTO order_details(order_id,product_id,product_name,price,quantity,created)
 SELECT w.id,p.id,p.name,p.price,w.units,w.placed FROM winter_ids w JOIN products p ON p.id=w.pid;
INSERT INTO order_histories(order_id,from_status,to_status,actor_type,actor_id,note,created)
 SELECT id,NULL,1,1,user_id,'Mới đặt',placed FROM winter_ids;
INSERT INTO order_histories(order_id,from_status,to_status,actor_type,actor_id,note,created)
 SELECT id,1,2,2,1,'Giao hàng',placed+INTERVAL 1 HOUR FROM winter_ids WHERE state IN(2,3);
INSERT INTO order_histories(order_id,from_status,to_status,actor_type,actor_id,note,created)
 SELECT id,2,3,2,1,'Đã giao',placed+INTERVAL 2 DAY FROM winter_ids WHERE state=3;
INSERT INTO order_histories(order_id,from_status,to_status,actor_type,actor_id,note,created)
 SELECT id,1,9,1,user_id,'Đặt nhầm',placed+INTERVAL 1 HOUR FROM winter_ids WHERE state=9;
DROP TEMPORARY TABLE winter_demo,winter_ids;
COMMIT;
