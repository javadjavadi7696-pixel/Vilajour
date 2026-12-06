<?php
declare(strict_types=1);

/**
 * نقطهٔ پایش سلامت برای سرویس‌های uptime (UptimeRobot، BetterStack و ...).
 * فقط وضعیت کلی و شمارنده‌ها را برمی‌گرداند؛ هیچ مسیر، رمز یا داده‌ای افشا نمی‌شود.
 */
require __DIR__ . '/lib.php';

$dataWritable = is_dir(DATA_DIR) && is_writable(DATA_DIR);
$uploadsWritable = !is_dir(UPLOAD_DIR) || is_writable(UPLOAD_DIR);
$phpOk = PHP_VERSION_ID >= 80100;
$contentFile = DATA_DIR . '/content.json';
$contentOk = !is_file($contentFile) || is_array(read_json_file($contentFile, null));
$bookingsFile = DATA_DIR . '/bookings.json';
$bookingsOk = !is_file($bookingsFile) || is_array(read_json_file($bookingsFile, null));

$lastBackup = 0;
foreach (glob(BACKUP_DIR . '/*.json') ?: [] as $file) {
    $lastBackup = max($lastBackup, (int) @filemtime($file));
}

$freeBytes = @disk_free_space(DATA_DIR);
$ok = $phpOk && $dataWritable && $uploadsWritable && $contentOk && $bookingsOk;

http_response_code($ok ? 200 : 503);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
echo json_encode([
    'ok' => $ok,
    'time' => gmdate('c'),
    'php' => PHP_VERSION,
    'apiVersion' => API_VERSION,
    'checks' => [
        'php81' => $phpOk,
        'dataWritable' => $dataWritable,
        'uploadsWritable' => $uploadsWritable,
        'contentJson' => $contentOk,
        'bookingsJson' => $bookingsOk,
    ],
    'bookings' => count(bookings()),
    'lastBackupAt' => $lastBackup > 0 ? gmdate('c', $lastBackup) : null,
    'diskFreeMb' => is_float($freeBytes) ? (int) round($freeBytes / 1048576) : null,
    'errors24h' => vj_error_count_24h(),
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
