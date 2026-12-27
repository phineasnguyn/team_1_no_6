<?php

declare(strict_types=1);

// Run inside the dedicated demo API, using a reviewed JSON snapshot on stdin.
// No source environment, accounts, upload paths or credentials in the snapshot.
if (PHP_SAPI !== 'cli' || getenv('DB_HOST') !== 'db' || getenv('DB_NAME') !== 'winter_demo') {
    exit(1);
}
require '/var/www/html/app/common/db.php';

$check = static function (bool $ok, string $label): void {
    if (!$ok) {
        throw new RuntimeException($label);
    }
};

$sizesFor = static function (array $product) use ($check): array {
    $sizes = [];
    foreach ($product['sizes'] as $s) {
        $code = $s['size_code'];
        $check(
            is_string($code) && preg_match('/^(S|M|L|XL|2[89]|3[0-9]|4[0-3])$/D', $code)
            && !isset($sizes[$code]) && is_int($s['quantity']) && $s['quantity'] >= 0,
            'size'
        );
        $sizes[$code] = $s['quantity'];
    }
    $accessory = in_array($product['category_id'], [4, 5, 10], true);
    $check($accessory ? !$sizes : $sizes && array_sum($sizes) === $product['quantity'], 'stock');
    ksort($sizes);
    return $sizes;
};

$import = static function (PDO $db, array $data, bool $apply) use ($check, $sizesFor): void {
    $items = $data['items'];
    $check(count($data['categories']) === 12, 'unexpected categories');
    $categories = array_column($data['categories'], 'name', 'id');
    $check(
        array_keys($categories) === [...range(1, 7), ...range(9, 13)]
        && array_column($items, 'id') === [...range(101, 18), ...range(16, 1)]
        && count(array_unique(array_column($items, 'avatar'))) === 100,
        'unexpected source IDs'
    );
    $db->exec('SET SESSION innodb_lock_wait_timeout=3');
    $db->beginTransaction();
    $check($db->query('SELECT DATABASE()')->fetchColumn() === 'winter_demo', 'wrong database');
    $existing = $db->query('SELECT * FROM categories ORDER BY id FOR UPDATE')->fetchAll(PDO::FETCH_UNIQUE);
    $products = $db->query('SELECT * FROM products ORDER BY id FOR UPDATE')->fetchAll(PDO::FETCH_UNIQUE);
    $stored = [];
    foreach ($db->query('SELECT * FROM product_sizes FOR UPDATE') as $row) {
        $stored[$row['product_id']][$row['size_code']] = $row['quantity'];
    }
    $check(
        array_keys($existing) === range(1, 12) && array_keys($products) === range(1, 17)
        && $products[17]['category_id'] === 8 && $existing[8]['visible_flag'] === 0
        && !$db->query('SELECT id FROM carts LIMIT 1 FOR UPDATE')->fetchColumn(),
        'not an empty-cart baseline'
    );
    foreach ($categories as $id => $name) {
        if ($id === 13) {
            $db->prepare('INSERT INTO categories(id,name,visible_flag,sort_order) VALUES(13,?,1,13)')
                ->execute([$name]);
        } else {
            $check(
                $existing[$id]['name'] === $name && $existing[$id]['visible_flag'] === (int)($id < 8)
                && $existing[$id]['sort_order'] === $id,
                'category changed'
            );
        }
    }
    $db->exec('UPDATE categories SET visible_flag=1 WHERE id BETWEEN 9 AND 12');
    $insert = $db->prepare(
        'INSERT INTO products(id,category_id,name,description,quantity,price,avatar,temp_min,temp_max)
         VALUES(?,?,?,?,?,?,?,?,?)'
    );
    $temp = $db->prepare('UPDATE products SET temp_min=?,temp_max=? WHERE id=?');
    $size = $db->prepare('INSERT INTO product_sizes(product_id,size_code,quantity) VALUES(?,?,?)');
    $fields = ['category_id', 'name', 'description', 'quantity', 'price', 'avatar'];
    foreach ($items as $p) {
        $id = $p['id'];
        $check(
            isset($categories[$p['category_id']]) && is_int($p['quantity']) && $p['quantity'] >= 0
            && is_int($p['price']) && $p['price'] > 0 && is_int($p['temp_min']) && is_int($p['temp_max'])
            && $p['temp_min'] >= -50 && $p['temp_min'] <= $p['temp_max'] && $p['temp_max'] <= 60
            && is_string($p['name']) && trim($p['name']) !== '' && is_string($p['description']),
            'invalid product'
        );
        $sizes = $sizesFor($p);
        if ($id < 17) {
            $check(isset($stored[$id]) === in_array($id, [3, 5, 6, 8, 10, 11, 12, 13], true), 'size baseline');
            $old = $products[$id];
            foreach ($fields as $key) {
                $check($old[$key] === $p[$key], "changed product $id $key");
            }
            if ($old['temp_min'] === null && $old['temp_max'] === null) {
                $temp->execute([$p['temp_min'], $p['temp_max'], $id]);
            } else {
                $check(
                    $p['temp_min'] === $old['temp_min'] && $p['temp_max'] === $old['temp_max'],
                    'temperature changed'
                );
            }
            if (isset($stored[$id])) {
                ksort($stored[$id]);
                $check($sizes === $stored[$id], 'allocation changed');
                continue;
            }
        } else {
            $check((bool)preg_match('/^[a-f0-9]{32}\.(jpg|png)$/D', $p['avatar']), 'image');
            $values = array_map(static fn($key) => $p[$key], $fields);
            $insert->execute([$id, ...$values, $p['temp_min'], $p['temp_max']]);
        }
        foreach ($sizes as $code => $quantity) {
            $size->execute([$id, $code, $quantity]);
        }
    }
    // Only the two open fixtures from 04-history.sql change from pooled to sized stock.
    $open = $db->query(
        "SELECT d.id,d.product_id,d.quantity,d.size_code,o.order_code,o.status,o.user_id,d.price,
                o.total_amount,d.product_name
         FROM order_details d JOIN orders o ON o.id=d.order_id
         WHERE o.status IN (1,2) ORDER BY d.product_id FOR UPDATE"
    )->fetchAll(PDO::FETCH_ASSOC);
    $check(count($open) === 3, 'unexpected open items');
    $allocate = $db->prepare("UPDATE order_details SET size_code='M' WHERE id=? AND size_code=''");
    $fixtures = [[9, 9032, 4, 1, 2], [14, 9029, 1, 1, 1], [16, 9030, 2, 2, 2]];
    foreach ($fixtures as $index => [$pid, $suffix, $units, $status, $user]) {
        $line = $open[$index];
        $check(
            preg_match("/^OD[0-9]{8}-$suffix$/D", $line['order_code']) && $line['user_id'] === $user
            && $line['product_id'] === $pid && $line['quantity'] === $units && $line['status'] === $status
            && $line['size_code'] === '' && $line['product_name'] === $products[$pid]['name']
            && $line['price'] === $products[$pid]['price'] && $line['total_amount'] === $units * $line['price'],
            'unexpected open order'
        );
        if ($pid !== 9) {
            $allocate->execute([$line['id']]);
            $check($allocate->rowCount() === 1, 'missing fixture');
        }
    }
    $check(
        (int)$db->query(
            "SELECT COUNT(*) FROM order_details d JOIN orders o ON o.id=d.order_id
             WHERE o.status IN (1,2) AND d.size_code <> '' AND NOT EXISTS
             (SELECT 1 FROM product_sizes s WHERE s.product_id=d.product_id AND s.size_code=d.size_code)"
        )->fetchColumn() === 0,
        'missing return size'
    );
    $totals = $db->query(
        'SELECT COUNT(*),SUM(quantity),COUNT(temp_min),COUNT(DISTINCT avatar)
         FROM products p JOIN categories c ON c.id=p.category_id WHERE c.visible_flag=1'
    )->fetch(PDO::FETCH_NUM);
    $check(array_map('intval', $totals) === [100, 2428, 100, 100], 'postcondition');
    if ($apply) {
        $db->commit();
    } else {
        $db->rollBack();
    }
};

try {
    $check($argc === 2 && in_array($argv[1], ['--check', '--apply'], true), 'use --check or --apply');
    $data = json_decode(stream_get_contents(STDIN), true, 16, JSON_THROW_ON_ERROR);
    $conn = db();
    $import($conn, $data, $argv[1] === '--apply');
    echo 'PASS ', $argv[1], PHP_EOL;
} catch (Throwable $e) {
    if (isset($conn) && $conn->inTransaction()) {
        $conn->rollBack();
    }
    fwrite(STDERR, (get_class($e) === RuntimeException::class ? $e->getMessage() : 'import failed') . PHP_EOL);
    exit(1);
}
