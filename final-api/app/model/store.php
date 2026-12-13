<?php

declare(strict_types=1);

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
    $u = row("SELECT id,email,name,password,avatar,status,'user' AS role FROM users WHERE email=?", [$login]);
    return $u ?? row("SELECT id,login_id AS name,password,'admin' AS role FROM admins WHERE login_id=? AND actived_flag=1", [$login]);
}
function actor(string $role, int $id): ?array
{
    return $role === 'admin' ? row('SELECT id,login_id AS name, login_id FROM admins WHERE id=? AND actived_flag=1', [$id]) :
    row('SELECT id,email,name,avatar FROM users WHERE id=? AND status=1', [$id]);
}
function categoryOptions(bool $admin = false): array
{
    return query('SELECT id,name FROM categories ' . ($admin ? '' : 'WHERE visible_flag=1') . ' ORDER BY sort_order,id')->fetchAll();
}
function catalog(bool $admin): array
{
    $q = pattern();
    $args = [$q,$q];
    $where = " FROM products p JOIN categories c ON p.category_id=c.id WHERE (p.name LIKE ? ESCAPE '!' OR p.description LIKE ? ESCAPE '!')";
    if (!$admin) {
        $where .= ' AND c.visible_flag=1';
    }
    $order = 'p.id DESC';
    return listing('p.*,c.name AS category', $where, $args, $order) + ['categories' => categoryOptions($admin)];
}
function categoryList(): array
{
    return listing('c.*,(SELECT COUNT(*) FROM products WHERE category_id=c.id) AS product_count', "FROM categories c WHERE c.name LIKE ? ESCAPE '!'", [pattern()], 'c.id DESC');
}
function saveCategory(array $a): array
{
    $id = isset($a['id']) ? positive_integer($a['id'], 'id') : 0;
    $name = field($a, 'name', 50);
    $sort = numberField($a, 'sort_order', 0, 999);
    $visible = numberField($a, 'visible_flag', 0, 1);
    if (row('SELECT id FROM categories WHERE name=? AND id<>?', [$name,$id])) {
        invalid('name', 'Tên danh mục đã tồn tại.');
    }
    if (($a['preview'] ?? false) === true) {
        return ['preview' => true];
    }
    query('INSERT INTO categories(name,sort_order,visible_flag) VALUES(?,?,?)', [$name,$sort,$visible]);
    return ['id' => $id ?: (int)db()->lastInsertId()];
}
function deleteCategory(int $id): array
{
    if (query('DELETE FROM categories WHERE id=? AND NOT EXISTS (SELECT 1 FROM products WHERE category_id=?)', [$id,$id])->rowCount() === 0) {
        throw new ApiException(409, 'Danh mục không tồn tại hoặc đang có sản phẩm.');
    }
    return [];
}
