<?php

declare(strict_types=1);

require_once __DIR__ . '/temperature.php';
require_once __DIR__ . '/sizes.php';

function query(string $sql, array $params = []): PDOStatement
{
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}
function row(string $sql, array $params = []): ?array
{
    return query($sql, $params)->fetch() ?: null;
}
function transaction(callable $fn): mixed
{
    db()->beginTransaction();
    try {
        $v = $fn();
        db()->commit();
        return $v;
    } catch (Throwable $e) {
        if (db()->inTransaction()) {
            db()->rollBack();
        }
        throw $e;
    }
}
function listing(string $select, string $from, array $params, string $sort): array
{
    $p = pagination_params($_GET + ['per_page' => 10]);
    if (!in_array($p['per_page'], [10,20], true)) {
        throw new ApiException(422, 'Chọn 10 hoặc 20 dòng.');
    }
    $count = (int)query("SELECT COUNT(*) $from", $params)->fetchColumn();
    $p['total'] = $count;
    $p['total_pages'] = max(1, (int)ceil($count / $p['per_page']));
    $list = query("SELECT $select $from ORDER BY $sort LIMIT {$p['per_page']} OFFSET {$p['offset']}", $params)->fetchAll();
    return ['items' => $list,'pagination' => $p];
}
function pattern(): string
{
    return '%' . strtr(search_keyword($_GET), ['!' => '!!','%' => '!%','_' => '!_']) . '%';
}
function byLogin(string $login): ?array
{
    $u = row("SELECT id,email,name,password,avatar,status,session_version,'user' AS role FROM users WHERE email=?", [$login]);
    return $u ?? row("SELECT id,login_id AS name,password,'admin' AS role FROM admins WHERE login_id=? AND actived_flag=1", [$login]);
}
function actor(string $role, int $id): ?array
{
    return $role === 'admin' ? row('SELECT id,login_id AS name, login_id FROM admins WHERE id=? AND actived_flag=1', [$id]) :
    row('SELECT id,email,name,avatar,session_version FROM users WHERE id=? AND status=1', [$id]);
}
function categoryOptions(bool $admin = false): array
{
    return query('SELECT id,name FROM categories ' . ($admin ? '' : 'WHERE visible_flag=1') . ' ORDER BY sort_order,id')->fetchAll();
}
// The parent and its allocation must come from the same database snapshot.
function productColumns(): string
{
    return "p.*,(SELECT JSON_ARRAYAGG(JSON_OBJECT('size_code',s.size_code,'quantity',s.quantity))
        FROM product_sizes s WHERE s.product_id=p.id) AS sizes";
}

function productView(array $p): array
{
    $p['sizes'] = json_decode($p['sizes'] ?? '[]', true, 16, JSON_THROW_ON_ERROR);
    $order = array_flip(['XXS','XS','S','M','L','XL','XXL','3XL','4XL']);
    $rank = static fn(array $s): int => $order[$s['size_code']] ?? (int)$s['size_code'];
    usort($p['sizes'], static fn(array $a, array $b): int => $rank($a) <=> $rank($b));
    return $p;
}

function catalog(bool $admin): array
{
    $q = pattern();
    $args = [$q,$q];
    $where = " FROM products p JOIN categories c ON p.category_id=c.id WHERE (p.name LIKE ? ESCAPE '!' OR p.description LIKE ? ESCAPE '!')";
    if (!$admin) {
        $where .= ' AND c.visible_flag=1';
    }
    foreach (['category_id' => ['=',1],'min' => ['>=',0],'max' => ['<=',0]] as $key => [$op,$minimum]) {
        if (isset($_GET[$key])) {
            $column = $key === 'category_id' ? 'p.category_id' : 'p.price';
            $where .= " AND $column $op ?";
            try {
                $args[] = numberField($_GET, $key, $admin ? 1 : $minimum, 2147483647);
            } catch (ApiException $error) {
                if ($key === 'category_id') {
                    throw $error;
                }
                $label = $key === 'min' ? 'Giá từ' : 'Giá đến';
                invalid($key, "$label phải là số nguyên dương.");
            }
        }
    }
    // Changing the slider replaces only the previous temperature constraint.
    $atlasWhere = $where;
    $atlasArgs = $args;
    filterTemperature($_GET, $where, $args);
    if (isset($_GET['min'], $_GET['max']) && $_GET['min'] > $_GET['max']) {
        invalid($admin ? 'min' : 'max', 'Giá từ phải nhỏ hơn hoặc bằng giá đến.');
    }
    if ($admin) {
        $where .= match ($_GET['stock'] ?? '') {
            'available'=>' AND p.quantity>10','out'=>' AND p.quantity=0','low'=>' AND p.quantity BETWEEN 1 AND 10',default=>''
        };
    }
    $order = match ($_GET['sort'] ?? '') {
        'asc'=>'p.price ASC,p.id','desc'=>'p.price DESC,p.id','name'=>'p.name ASC,p.id',default=>'p.id DESC'
    };
    $page = listing(productColumns() . ',c.name AS category', $where, $args, $order);
    $page['items'] = array_map('productView', $page['items']);
    if (!$admin && $page['items']) {
        $page['temperature_counts'] = temperatureCounts($atlasWhere, $atlasArgs);
    }
    return $page + ['categories' => categoryOptions($admin)];
}
function categoryList(): array
{
    return listing('c.*,(SELECT COUNT(*) FROM products WHERE category_id=c.id) AS product_count', "FROM categories c WHERE c.name LIKE ? ESCAPE '!'", [pattern()], 'c.id DESC');
}
function categoryNameExists(string $name, int $id): bool
{
    return row('SELECT id FROM categories WHERE name=? AND id<>?', [$name, $id]) !== null;
}
function saveCategory(string $name, int $sort, int $visible, int $id): array
{
    if ($id) {
        if (!row('SELECT id FROM categories WHERE id=?', [$id])) {
            throw new ApiException(404, 'Không tìm thấy danh mục.');
        }
        query('UPDATE categories SET name=?,sort_order=?,visible_flag=? WHERE id=?', [$name,$sort,$visible,$id]);
    } else {
        query('INSERT INTO categories(name,sort_order,visible_flag) VALUES(?,?,?)', [$name,$sort,$visible]);
    }
    return ['id' => $id ?: (int)db()->lastInsertId()];
}
function deleteCategory(int $id): array
{
    $deleted = query(
        'DELETE FROM categories WHERE id=? AND NOT EXISTS (SELECT 1 FROM products WHERE category_id=?)',
        [$id, $id]
    );
    if (!$deleted->rowCount()) {
        if (!row('SELECT id FROM categories WHERE id=?', [$id])) {
            throw new ApiException(404, 'Danh mục không tồn tại.');
        }
        throw new ApiException(
            409,
            'Danh mục đang có sản phẩm, không thể xóa. Hãy chuyển sản phẩm sang danh mục khác hoặc ẩn danh mục.'
        );
    }
    return [];
}
