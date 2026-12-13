SET NAMES utf8mb4;
INSERT INTO admins(login_id,password) VALUES ('admin001','$2y$10$xKq25d.4InMkYR8YR7kVv.e/b7KIgsK3ToaSlJoX1.83DKez7JcGG');
SET @pw='$2y$10$RAO027b/IBC8zFKIaPCIh.jzOWr6shF10Ek0BwoSDSZtdVCSdHSli';
INSERT INTO users(email,name,password,status) VALUES
('user1@example.test','Minh Anh',@pw,1),('user2@example.test','Khánh An',@pw,1),
('locked@example.test','Tài khoản khóa',@pw,2),('pending@example.test','Chưa kích hoạt',@pw,0);
INSERT INTO categories(name,sort_order,visible_flag) VALUES
('Áo khoác',1,1),('Đồ len',2,1),('Quần',3,1),('Túi xách',4,1),('Phụ kiện',5,1),('Áo thun',6,1),('Giày',7,1),('Mẫu nội bộ',8,0),('Áo sơ mi',9,0),('Khăn',10,0),('Chân váy',11,0),('Áo blazer',12,0);
INSERT INTO products(category_id,name,description,quantity,price,avatar) VALUES
(5,'Mũ lưỡi trai Pine','Mũ lưỡi trai Pine · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',1,249000,'19.jpg'),
(4,'Balo City Navy','Balo City Navy · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',9,790000,'22.jpg'),
(3,'Denim Deep Blue','Denim Deep Blue · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',19,680000,'7.jpg'),
(5,'Đồng hồ Snow','Đồng hồ Snow · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',0,850000,'18.jpg'),
(3,'Quần linen Sky','Quần linen Sky · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',14,450000,'25.jpg'),
(2,'Bộ len Weekend','Bộ len Weekend · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',9,1200000,'26.jpg'),
(5,'Kính tròn Retro','Kính tròn Retro · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',5,440000,'20.jpg'),
(1,'Trench Milano','Trench Milano · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',7,1680000,'0.jpg'),
(4,'Túi đeo chéo Nuit','Túi đeo chéo Nuit · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',16,890000,'17.jpg'),
(6,'Áo thun Original','Áo thun Original · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',0,299000,'9.jpg'),
(1,'Trench dáng dài Siena','Trench dáng dài Siena · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',14,1450000,'13.jpg'),
(6,'Áo thun Rock','Áo thun Rock · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',7,399000,'16.jpg'),
(7,'Sneaker Caramel','Sneaker Caramel · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',8,990000,'21.jpg'),
(6,'Áo thun Essential','Áo thun Essential · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',20,390000,'24.jpg'),
(2,'Áo len Ivory','Áo len Ivory · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',5,690000,'12.jpg'),
(1,'Biker da Midnight','Biker da Midnight · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',8,1590000,'5.jpg'),
(8,'Áo khoác mẫu nội bộ','Áo khoác mẫu nội bộ · Bộ sưu tập mùa đông. Phom thoải mái, dễ phối đồ.',7,790000,'14.jpg');
