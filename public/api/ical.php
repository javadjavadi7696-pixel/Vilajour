<?php
declare(strict_types=1);

/**
 * فید iCal خروجی هر اقامتگاه برای واردکردن در Airbnb/Booking/Google Calendar.
 * دسترسی با توکن اختصاصی همان اقامتگاه کنترل می‌شود؛ بدون توکن درست، ۴۰۴ برمی‌گردد.
 */
require __DIR__ . '/lib.php';

$villaId = clean_string($_GET['villa'] ?? '', 40);
$token = clean_string($_GET['token'] ?? '', 80);
$villa = $villaId !== '' ? villa_by_id($villaId) : null;
$expected = $villa ? (string) ($villa['icalToken'] ?? '') : '';

if (!$villa || $expected === '' || $token === '' || !hash_equals($expected, $token)) {
    http_response_code(404);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    echo 'Not found';
    exit;
}

$lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vilajour//Booking Calendar//FA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' . str_replace(["\r", "\n"], ' ', (string) ($villa['name'] ?? 'Vilajour')),
    'X-WR-TIMEZONE:Asia/Tehran',
];

foreach (ical_ranges(ical_export_days($villaId)) as $range) {
    [$start, $last] = $range;
    $end = (new DateTimeImmutable($last, new DateTimeZone('UTC')))->modify('+1 day')->format('Ymd');
    $lines[] = 'BEGIN:VEVENT';
    $lines[] = 'UID:' . $villaId . '-' . str_replace('-', '', $start) . '@vilajour';
    $lines[] = 'DTSTAMP:' . gmdate('Ymd\THis\Z');
    $lines[] = 'DTSTART;VALUE=DATE:' . str_replace('-', '', $start);
    $lines[] = 'DTEND;VALUE=DATE:' . $end;
    $lines[] = 'SUMMARY:رزروشده — Vilajour';
    $lines[] = 'TRANSP:OPAQUE';
    $lines[] = 'END:VEVENT';
}

$lines[] = 'END:VCALENDAR';

header('Content-Type: text/calendar; charset=utf-8');
header('Content-Disposition: inline; filename="villa-' . $villaId . '.ics"');
header('Cache-Control: no-store, max-age=0');
header('X-Robots-Tag: noindex, nofollow');
echo implode("\r\n", $lines) . "\r\n";
