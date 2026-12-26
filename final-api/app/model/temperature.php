<?php

declare(strict_types=1);

function degrees(mixed $value): ?int
{
    if (is_string($value) && preg_match('/\A[+-]?\d+\z/', $value) === 1) {
        $value = (int) $value;
    }
    return is_int($value) && $value >= -50 && $value <= 60 ? $value : null;
}

function productTemperatures(array $input, array &$errors): array
{
    $rawMin = $input['temp_min'] ?? '';
    $rawMax = $input['temp_max'] ?? '';
    if ($rawMin === '' && $rawMax === '') {
        return [null, null];
    }
    $min = $rawMin === '' ? null : degrees($rawMin);
    $max = $rawMax === '' ? null : degrees($rawMax);
    if ($rawMin === '') {
        $errors['temp_min'] = 'Vui lòng nhập nhiệt độ tối thiểu.';
    } elseif ($min === null) {
        $errors['temp_min'] = 'Nhiệt độ tối thiểu phải là số nguyên từ -50 đến 60.';
    }
    if ($rawMax === '') {
        $errors['temp_max'] = 'Vui lòng nhập nhiệt độ tối đa.';
    } elseif ($max === null) {
        $errors['temp_max'] = 'Nhiệt độ tối đa phải là số nguyên từ -50 đến 60.';
    } elseif ($min !== null && $min > $max) {
        $errors['temp_max'] = 'Nhiệt độ tối đa phải lớn hơn hoặc bằng nhiệt độ tối thiểu.';
    }
    return $min !== null && $max !== null && $min <= $max ? [$min, $max] : [null, null];
}

function filterTemperature(array $filters, string &$where, array &$args): void
{
    $raw = $filters['temp'] ?? '';
    if ($raw === '') {
        return;
    }
    $temp = degrees($raw);
    if ($temp === null) {
        invalid('temp', 'Nhiệt độ phải là số nguyên từ -50 đến 60.');
    }
    $where .= ' AND ? BETWEEN p.temp_min AND p.temp_max';
    $args[] = $temp;
}

// Count each public temperature without loading product rows or querying once per degree.
function temperatureCounts(string $where, array $args): array
{
    $groups = query(
        "SELECT p.temp_min, p.temp_max, COUNT(*) AS matches $where
         AND p.temp_min IS NOT NULL AND p.temp_max IS NOT NULL
         GROUP BY p.temp_min, p.temp_max",
        $args
    );
    $changes = array_fill(-50, 112, 0);
    foreach ($groups as $group) {
        $changes[(int)$group['temp_min']] += (int)$group['matches'];
        $changes[(int)$group['temp_max'] + 1] -= (int)$group['matches'];
    }
    // Both endpoints are inclusive, just like BETWEEN in filterTemperature().
    $counts = [];
    $running = 0;
    for ($degree = -50; $degree <= 60; $degree++) {
        $running += $changes[$degree];
        $counts[$degree] = $running;
    }
    return $counts;
}
