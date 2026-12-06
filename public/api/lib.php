<?php
declare(strict_types=1);

/**
 * هستهٔ پنل مدیریت ویلاجور (PHP + JSON، بدون نیاز به دیتابیس).
 * این فایل نباید مستقیماً از وب فراخوانی شود؛ فقط index.php و villa.php آن را require می‌کنند.
 */

if (PHP_VERSION_ID < 80100) {
    http_response_code(500);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => 'نسخهٔ PHP هاست باید ۸.۱ یا بالاتر باشد. از MultiPHP Manager آن را تغییر دهید.'], JSON_UNESCAPED_UNICODE);
    exit;
}

const API_VERSION = '1.0.0';
const MAX_JSON_BYTES = 4194304;   // 4MB
const MAX_UPLOAD_BYTES = 6291456; // 6MB
const MAX_BACKUPS = 40;

define('API_DIR', __DIR__);
define('SITE_DIR', dirname(API_DIR));
define('LEGACY_DATA_DIR', API_DIR . '/data');
define('DATA_DIR', resolve_data_dir());
define('BACKUP_DIR', DATA_DIR . '/backups');
define('UPLOAD_DIR', SITE_DIR . '/uploads');

/**
 * پوشهٔ داده را بیرون از document root انتخاب می‌کند تا حتی اگر هاست به Nginx
 * مهاجرت کرد یا AllowOverride خاموش بود، فایل‌های auth/content/bookings با
 * آدرس مستقیم قابل دانلود نباشند. اگر ساخت پوشه ممکن نبود، به مسیر قبلی
 * (که با .htaccess بسته است) برمی‌گردد تا سایت از کار نیفتد.
 * مسیر با متغیر محیطی VILAJOUR_DATA_DIR هم قابل تغییر است.
 */
function resolve_data_dir(): string
{
    static $resolved = null;
    if ($resolved !== null) {
        return $resolved;
    }

    $candidates = [];
    $override = getenv('VILAJOUR_DATA_DIR');
    if (is_string($override) && $override !== '') {
        $candidates[] = rtrim($override, '/');
    }

    // یک یا چند سطح بالا می‌رویم تا از document root خارج شویم.
    $base = dirname(SITE_DIR);
    $docroot = isset($_SERVER['DOCUMENT_ROOT']) ? realpath((string) $_SERVER['DOCUMENT_ROOT']) : false;
    for ($i = 0; $i < 4; $i++) {
        $realBase = realpath($base);
        $insideDocroot = $docroot && $realBase !== false
            && str_starts_with($realBase . '/', rtrim((string) $docroot, '/') . '/');
        if (!$insideDocroot) {
            break;
        }
        $parent = dirname($base);
        if ($parent === $base) {
            $base = '';
            break;
        }
        $base = $parent;
    }
    if ($base !== '' && $base !== '/') {
        $candidates[] = $base . '/vilajour-data';
    }
    $candidates[] = LEGACY_DATA_DIR;

    foreach ($candidates as $candidate) {
        if (!is_dir($candidate)) {
            $parent = dirname($candidate);
            if (!is_dir($parent) || !is_writable($parent)) {
                continue;
            }
            if (!@mkdir($candidate, 0700, true) && !is_dir($candidate)) {
                continue;
            }
        }
        if (!is_writable($candidate)) {
            continue;
        }
        if ($candidate !== LEGACY_DATA_DIR) {
            migrate_legacy_data($candidate);
        }
        $resolved = $candidate;
        return $resolved;
    }

    $resolved = LEGACY_DATA_DIR;
    return $resolved;
}

/** کپی اتمیک یک فایل داده (نوشتن در فایل موقت و بعد rename). */
function copy_data_file(string $source, string $target): bool
{
    $dir = dirname($target);
    if (!is_dir($dir) && !@mkdir($dir, 0700, true) && !is_dir($dir)) {
        return false;
    }
    $tmp = $target . '.tmp-' . bin2hex(random_bytes(4));
    if (!@copy($source, $tmp)) {
        @unlink($tmp);
        return false;
    }
    @chmod($tmp, 0600);
    $size = @filesize($source);
    if ($size !== false && @filesize($tmp) !== $size) {
        @unlink($tmp);
        return false;
    }
    if (!@rename($tmp, $target)) {
        @unlink($tmp);
        return false;
    }
    return true;
}

/**
 * انتقال یک‌بارهٔ دادهٔ نسخهٔ قبلی از public/api/data (و backups) به پوشهٔ خصوصی.
 * فقط بعد از کپی سالم، نسخهٔ داخل وب حذف می‌شود؛ seed.json عمداً سر جایش می‌ماند
 * چون محتوای پیش‌فرض است و با هر build دوباره ساخته می‌شود.
 */
function migrate_legacy_data(string $target): void
{
    $marker = $target . '/.migrated-v1';
    if (is_file($marker)) {
        return;
    }
    $lock = @fopen($target . '/.migrate.lock', 'c');
    if ($lock) {
        @flock($lock, LOCK_EX);
    }
    if (!is_file($marker)) {
        $ok = true;
        $sources = [LEGACY_DATA_DIR => $target, API_DIR . '/backups' => $target . '/backups'];
        foreach ($sources as $source => $destination) {
            if (!is_dir($source)) {
                continue;
            }
            foreach (scandir($source) ?: [] as $name) {
                if ($name === '.' || $name === '..' || $name[0] === '.' || str_contains($name, '.tmp-')) {
                    continue;
                }
                $from = $source . '/' . $name;
                if (!is_file($from)) {
                    continue;
                }
                if ($source === LEGACY_DATA_DIR && $name === 'seed.json') {
                    continue;
                }
                $to = $destination . '/' . $name;
                $copied = is_file($to) || copy_data_file($from, $to);
                if (!$copied || filesize($to) !== filesize($from)) {
                    // اگر حتی یک فایل منتقل نشد، مارکر نوشته نمی‌شود تا در درخواست
                    // بعدی دوباره تلاش شود و دادهٔ قدیمی از دست نرود.
                    $ok = false;
                    continue;
                }
                // نسخهٔ قابل‌دانلود در وب حذف می‌شود؛ فقط بعد از کپی سالم.
                @unlink($from);
            }
        }
        if ($ok) {
            @file_put_contents($marker, gmdate('c'));
        }
    }
    if ($lock) {
        @flock($lock, LOCK_UN);
        @fclose($lock);
    }
}
const UPLOAD_URL = '/uploads';

/* ------------------------------------------------------------------ */
/* گزارش خطا و پایش سلامت                                              */
/* ------------------------------------------------------------------ */

/** پوشهٔ لاگ‌ها داخل پوشهٔ خصوصی داده است تا از وب قابل دانلود نباشد. */
define('LOG_DIR', DATA_DIR . '/logs');

/** ثبت یک رخداد در error.log (JSON Lines) با چرخش ساده روی ۲ مگابایت. */
function vj_log(string $level, string $message, array $context = []): void
{
    static $ready = null;
    if ($ready === null) {
        $ready = is_dir(LOG_DIR) || (@mkdir(LOG_DIR, 0700, true) && is_dir(LOG_DIR));
    }
    if (!$ready) {
        return;
    }
    $line = json_encode([
        'at' => gmdate('c'),
        'level' => $level,
        'message' => mb_substr($message, 0, 2000),
        'uri' => mb_substr((string) ($_SERVER['REQUEST_URI'] ?? ''), 0, 300),
        'ip' => client_ip(),
        'context' => $context,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($line === false) {
        return;
    }
    @file_put_contents(LOG_DIR . '/error.log', $line . "\n", FILE_APPEND | LOCK_EX);

    $path = LOG_DIR . '/error.log';
    clearstatcache(true, $path);
    if (is_file($path) && @filesize($path) > 2097152) {
        @rename($path, LOG_DIR . '/error-' . gmdate('Ymd-His') . '.log');
        $old = glob(LOG_DIR . '/error-*.log') ?: [];
        sort($old);
        foreach (array_slice($old, 0, max(0, count($old) - 5)) as $file) {
            @unlink($file);
        }
    }
}

/** خواندن آخرین خط‌های error.log برای نمایش در پنل. */
function vj_read_logs(int $limit = 200): array
{
    $path = LOG_DIR . '/error.log';
    if (!is_file($path)) {
        return [];
    }
    $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: [];
    $rows = [];
    foreach (array_slice($lines, -max(1, min(1000, $limit))) as $line) {
        $row = json_decode($line, true);
        $rows[] = is_array($row) ? $row : ['at' => gmdate('c'), 'level' => 'info', 'message' => $line];
    }
    return array_reverse($rows);
}

/** تعداد خطاهای ۲۴ ساعت گذشته؛ برای health.php. */
function vj_error_count_24h(): int
{
    $cutoff = time() - 86400;
    $count = 0;
    foreach (vj_read_logs(1000) as $row) {
        $at = strtotime((string) ($row['at'] ?? ''));
        if ($at !== false && $at >= $cutoff && in_array((string) ($row['level'] ?? ''), ['warning', 'error', 'fatal'], true)) {
            $count++;
        }
    }
    return $count;
}

/**
 * خطاها را در فایل لاگ شخصی ثبت می‌کند و از چاپ آن‌ها در پاسخ (نشت مسیر/کد) جلوگیری می‌کند.
 * خطاهای مرگ‌بار هم در خاموشی برنامه با یک پیام JSON کوتاه ثبت می‌شوند.
 */
function vj_install_error_handlers(): void
{
    if (PHP_SAPI === 'cli') {
        return;
    }
    error_reporting(E_ALL);
    ini_set('display_errors', '0');
    ini_set('log_errors', '1');

    set_error_handler(function (int $severity, string $message, string $file = '', int $line = 0): bool {
        if (!(error_reporting() & $severity)) {
            return false;
        }
        if (in_array($severity, [E_DEPRECATED, E_USER_DEPRECATED, E_NOTICE], true)) {
            return false;
        }
        vj_log('warning', $message, ['file' => basename($file), 'line' => $line]);
        return false;
    });

    register_shutdown_function(function (): void {
        $error = error_get_last();
        if (!is_array($error) || !in_array($error['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR, E_USER_ERROR], true)) {
            return;
        }
        vj_log('fatal', (string) ($error['message'] ?? 'fatal error'), [
            'file' => basename((string) ($error['file'] ?? '')),
            'line' => (int) ($error['line'] ?? 0),
        ]);
        if (!headers_sent()) {
            $isApi = str_contains((string) ($_SERVER['REQUEST_URI'] ?? ''), '/api/')
                || str_contains((string) ($_SERVER['SCRIPT_NAME'] ?? ''), '/api/');
            http_response_code(500);
            if ($isApi) {
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode(['ok' => false, 'error' => 'خطای داخلی سرور؛ لطفاً بعداً دوباره تلاش کنید.'], JSON_UNESCAPED_UNICODE);
            } else {
                header('Content-Type: text/plain; charset=utf-8');
                echo 'خطای داخلی سرور';
            }
        }
    });
}

vj_install_error_handlers();

/** هدرهای امنیتی پایه برای پاسخ‌هایی که از PHP سرو می‌شوند (آپاچی همین‌ها را هم ست می‌کند). */
function send_security_headers(): void
{
    if (headers_sent()) {
        return;
    }
    header_remove('X-Powered-By');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: strict-origin-when-cross-origin');
    header("Content-Security-Policy: frame-ancestors 'self'");
    header('Permissions-Policy: geolocation=(self), camera=(), microphone=()');
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    if ($https) {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
    }
}

send_security_headers();

/**
 * مسیرهای مجاز فایل تأیید نصب. هر دو مسیر فقط با دسترسی به فایل‌سیستم هاست
 * (cPanel File Manager یا FTP) ساخته می‌شوند، پس از طریق وب قابل جعل نیستند.
 * مسیر اول پوشهٔ دادهٔ خصوصی و مسیر دوم پوشهٔ قدیمی داخل api/data است.
 */
function setup_marker_paths(): array
{
    $paths = [DATA_DIR . '/setup.allow'];
    if (LEGACY_DATA_DIR !== DATA_DIR) {
        $paths[] = LEGACY_DATA_DIR . '/setup.allow';
    }
    return array_values(array_unique($paths));
}

function setup_marker_found(): ?string
{
    foreach (setup_marker_paths() as $path) {
        if (is_file($path)) {
            return $path;
        }
    }
    return null;
}

/** وضعیت قفل نصب برای نمایش مسیر دقیق در صفحهٔ /admin. */
function setup_diagnostics(): array
{
    return [
        'dataDir' => DATA_DIR,
        'markerPaths' => setup_marker_paths(),
        'markerFound' => setup_marker_found(),
        'dataWritable' => is_dir(DATA_DIR) && is_writable(DATA_DIR),
    ];
}

/** بعد از نصب یا بازیابی رمز، فایل تأیید خودکار حذف می‌شود. */
function clear_setup_markers(): void
{
    foreach (setup_marker_paths() as $path) {
        if (is_file($path)) {
            @unlink($path);
        }
    }
}

/**
 * نصب/بازیابی پنل فقط از localhost یا وقتی فایل setup.allow در یکی از
 * مسیرهای بالا هست مجاز است. مهلت زمانی ندارد (وجود فایل خودش اثبات دسترسی
 * به هاست است) و فایل بعد از موفقیت خودکار پاک می‌شود.
 */
function setup_allowed(): bool
{
    $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '');
    if ($ip === '127.0.0.1' || $ip === '::1') {
        return true;
    }
    return setup_marker_found() !== null;
}

function api_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    session_name('vj_admin');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'httponly' => true,
        'secure' => $https,
        'samesite' => 'Lax',
    ]);
    @session_start();
}

function is_admin(): bool
{
    api_session();
    if (empty($_SESSION['vj_admin'])) {
        return false;
    }
    // تغییر رمز، نسخه را بالا می‌برد و نشست‌های قدیمی را باطل می‌کند.
    $version = (int) (auth_record()['authVersion'] ?? 1);
    if ((int) ($_SESSION['vj_auth_version'] ?? 0) !== $version) {
        unset($_SESSION['vj_admin'], $_SESSION['vj_user'], $_SESSION['vj_auth_version']);
        return false;
    }
    return true;
}

function csrf_token(): string
{
    api_session();
    if (empty($_SESSION['vj_csrf'])) {
        $_SESSION['vj_csrf'] = bin2hex(random_bytes(24));
    }
    return (string) $_SESSION['vj_csrf'];
}

function out($data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: no-store, max-age=0');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $code = 400, array $extra = []): void
{
    // خطاهای سمت سرور باید در لاگ بمانند تا بعداً قابل بررسی باشند.
    if ($code >= 500) {
        vj_log('error', $message, ['status' => $code, 'action' => (string) ($_GET['action'] ?? '')]);
    }
    out(['ok' => false, 'error' => $message] + $extra, $code);
}

function read_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    if (strlen($raw) > MAX_JSON_BYTES) {
        fail('حجم داده ارسالی بیش از حد مجاز است.', 413);
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        fail('دادهٔ ارسالی JSON معتبر نیست.', 422);
    }
    return $data;
}

function read_json_file(string $path, $fallback = null)
{
    if (!is_file($path)) {
        return $fallback;
    }
    $raw = file_get_contents($path);
    if ($raw === false || trim($raw) === '') {
        return $fallback;
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : $fallback;
}

function backup_file(string $path): void
{
    if (!is_file($path)) {
        return;
    }
    if (!is_dir(BACKUP_DIR) && !mkdir(BACKUP_DIR, 0775, true) && !is_dir(BACKUP_DIR)) {
        return;
    }
    $name = pathinfo($path, PATHINFO_FILENAME);
    $target = BACKUP_DIR . '/' . $name . '-' . gmdate('Ymd-His') . '-' . bin2hex(random_bytes(3)) . '.json';
    @copy($path, $target);

    $old = glob(BACKUP_DIR . '/' . $name . '-*.json') ?: [];
    if (count($old) > MAX_BACKUPS) {
        sort($old);
        foreach (array_slice($old, 0, count($old) - MAX_BACKUPS) as $file) {
            @unlink($file);
        }
    }
}

function write_json_file(string $path, $data, bool $backup = true): void
{
    $dir = dirname($path);
    if (!is_dir($dir) && !mkdir($dir, 0775, true) && !is_dir($dir)) {
        fail('ساخت پوشهٔ داده ممکن نشد. دسترسی پوشه را بررسی کنید.', 500);
    }
    if ($backup) {
        backup_file($path);
    }
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if ($json === false) {
        fail('تبدیل داده به JSON ناموفق بود.', 500);
    }
    $tmp = $path . '.tmp-' . bin2hex(random_bytes(4));
    if (file_put_contents($tmp, $json, LOCK_EX) === false) {
        fail('ذخیره‌سازی فایل داده ممکن نشد؛ دسترسی پوشهٔ api/data را بررسی کنید.', 500);
    }
    if (!rename($tmp, $path)) {
        @unlink($tmp);
        fail('جای‌گذاری فایل داده ممکن نشد.', 500);
    }
    @chmod($path, 0664);
}

function seed_content(): array
{
    // seed همیشه از بستهٔ سایت خوانده می‌شود (نه از پوشهٔ خصوصی) تا آپدیت‌های
    // بعدی بتوانند ویلای پیش‌فرض جدید را اضافه کنند؛ نسخهٔ قدیمی هم پشتیبانی می‌شود.
    $seed = read_json_file(LEGACY_DATA_DIR . '/seed.json', []);
    if (!is_array($seed) || $seed === []) {
        $seed = read_json_file(DATA_DIR . '/seed.json', []);
    }
    return is_array($seed) ? $seed : ['villas' => []];
}

/**
 * محتوای زنده: نسخهٔ ذخیره‌شده روی seed سوار می‌شود تا کلیدهای جدید همیشه موجود باشند.
 * برای لیست‌ها (ویلاها، نظرات و ...) نسخهٔ ذخیره‌شده جایگزین کامل seed می‌شود.
 */
function content(): array
{
    $seed = seed_content();
    $stored = read_json_file(DATA_DIR . '/content.json', []);
    if (!is_array($stored) || $stored === []) {
        return $seed;
    }
    $merged = $stored;
    foreach (['texts', 'settings'] as $key) {
        $merged[$key] = array_replace_recursive($seed[$key] ?? [], $stored[$key] ?? []);
    }
    foreach ($seed as $key => $value) {
        if (!array_key_exists($key, $merged)) {
            $merged[$key] = $value;
        }
    }
    return $merged;
}

function bookings(): array
{
    $list = read_json_file(DATA_DIR . '/bookings.json', []);
    return is_array($list) ? array_values($list) : [];
}

function save_bookings(array $list): void
{
    $list = array_values($list);

    // به‌جای حذف بی‌صدای قدیمی‌ها، رزروهای تمام‌شدهٔ قدیمی به آرشیو سالانه منتقل می‌شوند.
    if (count($list) > 18000) {
        $cutoff = date('Y-m-d', strtotime(today_tehran() . ' -365 days'));
        $keep = [];
        $old = [];
        foreach ($list as $booking) {
            $checkOut = (string) ($booking['checkOut'] ?? '');
            $status = (string) ($booking['status'] ?? 'pending');
            if ($checkOut !== '' && $checkOut < $cutoff && $status !== 'confirmed') {
                $old[] = $booking;
            } else {
                $keep[] = $booking;
            }
        }
        if ($old) {
            $year = substr((string) ($old[0]['checkOut'] ?? ''), 0, 4) ?: 'old';
            $archivePath = DATA_DIR . '/bookings-archive-' . $year . '.json';
            $archive = read_json_file($archivePath, []);
            $archive = is_array($archive) ? $archive : [];
            foreach ($old as $booking) {
                $archive[] = $booking;
            }
            write_json_file($archivePath, $archive, false);
            $list = $keep;
        }
    }

    write_json_file(DATA_DIR . '/bookings.json', $list);
}

/** تصاویر آپلودی که در هیچ جای محتوا استفاده نشده‌اند (و قدیمی‌تر از یک ساعت‌اند) پاک می‌شوند. */
function cleanup_orphan_uploads(): void
{
    if (!is_dir(UPLOAD_DIR)) {
        return;
    }
    $refs = [];
    $content = content();
    array_walk_recursive($content, function ($value) use (&$refs) {
        if (is_string($value) && str_starts_with($value, '/uploads/')) {
            $refs[basename($value)] = true;
        }
    });
    $now = time();
    foreach (glob(UPLOAD_DIR . '/villa-*') ?: [] as $file) {
        $base = basename($file);
        if (isset($refs[$base])) {
            continue;
        }
        if ($now - (int) @filemtime($file) < 3600) {
            continue;
        }
        @unlink($file);
    }
}

function auth_record(): array
{
    $auth = read_json_file(DATA_DIR . '/auth.json', []);
    return is_array($auth) ? $auth : [];
}

function auth_configured(): bool
{
    $auth = auth_record();
    return !empty($auth['password_hash']);
}

/* ------------------- ورود دومرحله‌ای (TOTP، بدون سرویس بیرونی) ------------------- */

function totp_base32_encode(string $bytes): string
{
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $bits = '';
    $len = strlen($bytes);
    for ($i = 0; $i < $len; $i++) {
        $bits .= str_pad(decbin(ord($bytes[$i])), 8, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 5) as $chunk) {
        $out .= $alphabet[bindec(str_pad($chunk, 5, '0', STR_PAD_RIGHT))];
    }
    return $out;
}

function totp_base32_decode(string $encoded): string
{
    $alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    $encoded = strtoupper(preg_replace('/[^A-Z2-7]/i', '', $encoded) ?? '');
    $bits = '';
    $len = strlen($encoded);
    for ($i = 0; $i < $len; $i++) {
        $value = strpos($alphabet, $encoded[$i]);
        if ($value === false) {
            continue;
        }
        $bits .= str_pad(decbin($value), 5, '0', STR_PAD_LEFT);
    }
    $out = '';
    foreach (str_split($bits, 8) as $byte) {
        if (strlen($byte) === 8) {
            $out .= chr(bindec($byte));
        }
    }
    return $out;
}

/** کد ۶ رقمی TOTP برای بازهٔ زمانی مشخص (۳۰ ثانیه‌ای). */
function totp_code(string $secret, int $slice = 0): string
{
    $key = totp_base32_decode($secret);
    $counter = intdiv(time(), 30) + $slice;
    $binary = pack('N*', 0) . pack('N*', $counter);
    $hash = hash_hmac('sha1', $binary, $key, true);
    $offset = ord($hash[19]) & 0x0f;
    $value = ((ord($hash[$offset]) & 0x7f) << 24)
        | ((ord($hash[$offset + 1]) & 0xff) << 16)
        | ((ord($hash[$offset + 2]) & 0xff) << 8)
        | (ord($hash[$offset + 3]) & 0xff);
    return str_pad((string) ($value % 1000000), 6, '0', STR_PAD_LEFT);
}

/** پذیرش یک بازهٔ ۳۰ ثانیه‌ای قبل و بعد برای اختلاف ساعت دستگاه. */
function totp_verify(string $secret, string $code): bool
{
    $code = preg_replace('/\s+/', '', $code) ?? '';
    if ($secret === '' || !preg_match('/^\d{6}$/', $code)) {
        return false;
    }
    foreach ([-1, 0, 1] as $slice) {
        if (hash_equals(totp_code($secret, $slice), $code)) {
            return true;
        }
    }
    return false;
}

function totp_new_secret(): string
{
    return totp_base32_encode(random_bytes(20));
}

function totp_uri(string $secret, string $account, string $issuer = 'Vilajour Admin'): string
{
    return 'otpauth://totp/' . rawurlencode($issuer . ':' . $account)
        . '?secret=' . $secret
        . '&issuer=' . rawurlencode($issuer)
        . '&algorithm=SHA1&digits=6&period=30';
}

/** بررسی کد ذخیره‌شدهٔ یک‌بارمصرف؛ در صورت صحت، ایندکس آن برگردانده می‌شود. */
function totp_recovery_match(array $hashes, string $code): ?int
{
    $normalized = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', $code) ?? '');
    if (strlen($normalized) < 8) {
        return null;
    }
    foreach ($hashes as $index => $hash) {
        if (is_string($hash) && $hash !== '' && password_verify($normalized, $hash)) {
            return (int) $index;
        }
    }
    return null;
}

function client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
    // پشت Cloudflare، IP واقعی کاربر در این هدر است؛ بدون آن همه یک IP می‌شدند.
    if (!empty($_SERVER['HTTP_CF_RAY'])) {
        $candidate = $_SERVER['HTTP_CF_CONNECTING_IP'] ?? '';
        if (is_string($candidate) && filter_var($candidate, FILTER_VALIDATE_IP)) {
            $ip = $candidate;
        }
    }
    return substr(hash('sha256', $ip), 0, 32);
}

/** قفل سراسری نوشتن؛ درخواست‌های تغییردهنده را سریالی می‌کند تا همزمانی داده گم نشود. */
function acquire_write_lock(): void
{
    static $handle = null;
    if ($handle) {
        return;
    }
    $handle = @fopen(DATA_DIR . '/api.lock', 'c');
    if (!$handle) {
        // بدون قفل نوشتن ادامه نده (fail-closed) تا دو درخواست روی هم ننویسند.
        fail('پوشهٔ دادهٔ پنل قابل نوشتن نیست؛ دسترسی پوشه را بررسی کنید.', 503);
    }
    @chmod(DATA_DIR . '/api.lock', 0600);
    $deadline = microtime(true) + 8.0;
    while (!@flock($handle, LOCK_EX | LOCK_NB)) {
        if (microtime(true) >= $deadline) {
            @fclose($handle);
            $handle = null;
            fail('سرور در حال پردازش درخواست‌های دیگر است؛ چند لحظه بعد دوباره تلاش کنید.', 503);
        }
        usleep(50000);
    }
}

/** ثبت عملیات مدیریتی برای پیگیری بعدی. */
function audit_log(string $action, array $meta = []): void
{
    $line = json_encode([
        'at' => gmdate('c'),
        'action' => $action,
        'ip' => client_ip(),
        'user' => (string) ($_SESSION['vj_user'] ?? ''),
        'meta' => $meta,
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($line !== false) {
        @file_put_contents(DATA_DIR . '/audit.log', $line . "\n", FILE_APPEND | LOCK_EX);
        // چرخش ساده: بیش از ۵۰۰۰ خط نگهداری نشود.
        $path = DATA_DIR . '/audit.log';
        if (is_file($path) && filesize($path) > 1048576) {
            $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
            if (is_array($lines) && count($lines) > 5000) {
                $trimmed = array_slice($lines, -5000);
                @file_put_contents($path, implode("\n", $trimmed) . "\n", LOCK_EX);
            }
        }
    }
}

function throttle_state(): array
{
    $all = read_json_file(DATA_DIR . '/throttle.json', []);
    return is_array($all) ? $all : [];
}

function throttle_check(): void
{
    $state = throttle_state()[client_ip()] ?? null;
    if (!is_array($state)) {
        return;
    }
    $until = (int) ($state['until'] ?? 0);
    if ($until > time()) {
        $minutes = max(1, (int) ceil(($until - time()) / 60));
        fail('تلاش‌های ناموفق زیاد بوده است. لطفاً ' . $minutes . ' دقیقه دیگر دوباره تلاش کنید.', 429);
    }
}

function throttle_mark(bool $success): void
{
    $ip = client_ip();
    $all = throttle_state();
    if ($success) {
        unset($all[$ip]);
    } else {
        $state = $all[$ip] ?? ['fails' => 0, 'first' => time(), 'until' => 0];
        if (time() - (int) $state['first'] > 900) {
            $state = ['fails' => 0, 'first' => time(), 'until' => 0];
        }
        $state['fails'] = (int) $state['fails'] + 1;
        if ($state['fails'] >= 8) {
            $state['until'] = time() + 900;
        }
        $all[$ip] = $state;
    }
    write_json_file(DATA_DIR . '/throttle.json', $all, false);
}

function require_admin(bool $checkCsrf = true): void
{
    if (!is_admin()) {
        fail('برای انجام این عملیات باید وارد پنل شوید.', 401);
    }
    if ($checkCsrf) {
        $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['_csrf'] ?? null);
        if (!is_string($token) || $token === '' || !hash_equals(csrf_token(), $token)) {
            fail('توکن امنیتی نامعتبر یا منقضی شده است؛ صفحه را دوباره بارگذاری کنید.', 419);
        }
    }
}

/**
 * محافظت CSRF برای عملیات مهمان: توکن نشست باید در هدر X-CSRF-Token (یا فیلد _csrf) بیاید.
 * این روش مستقل از پروکسی/CDN است و درخواست‌های بین‌سایتی را رد می‌کند.
 */
function require_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['_csrf'] ?? null);
    if (!is_string($token) || $token === '' || !hash_equals(csrf_token(), $token)) {
        fail('نشست شما منقضی شده است؛ صفحه را دوباره بارگذاری کنید.', 419);
    }
}

/** فقط درخواست‌هایی را می‌پذیرد که از همین دامنه آمده‌اند (برای جلوگیری از ثبت رزرو متقاطع). */
function guard_same_origin(): void
{
    $host = $_SERVER['HTTP_HOST'] ?? '';
    foreach (['HTTP_ORIGIN', 'HTTP_REFERER'] as $key) {
        $value = $_SERVER[$key] ?? '';
        if ($value === '') {
            continue;
        }
        $parsed = parse_url($value, PHP_URL_HOST);
        $port = parse_url($value, PHP_URL_PORT);
        if (!is_string($parsed) || $parsed === '') {
            continue;
        }
        $originHost = $port ? $parsed . ':' . $port : $parsed;
        if (!hash_equals((string) $host, $originHost)) {
            fail('درخواست از دامنهٔ مجاز ارسال نشده است.', 403);
        }
    }
}

/**
 * نشانی پایهٔ سایت برای canonical، og:url و سایت‌مپ.
 * مقدار ذخیره‌شده در پنل تنها وقتی پذیرفته می‌شود که همان میزبان درخواست باشد؛
 * وگرنه میزبان واقعی درخواست استفاده می‌شود تا این نشانی‌ها هرگز به دامنهٔ
 * از کار افتاده (مثل villa.vilajour.ir که ۴۰۴ می‌دهد) اشاره نکنند.
 */
function site_base_url(array $settings = []): string
{
    $configured = rtrim((string) ($settings['baseUrl'] ?? ''), '/');
    $host = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    $host = (string) preg_replace('/:\d+$/', '', $host);

    if ($configured !== '' && preg_match('#^https?://[^/]+$#', $configured)) {
        $configuredHost = strtolower((string) parse_url($configured, PHP_URL_HOST));
        if (
            $host === ''
            || $configuredHost === $host
            || 'www.' . $configuredHost === $host
            || $configuredHost === 'www.' . $host
        ) {
            return $configured;
        }
    }

    if ($host !== '' && $host !== 'localhost' && $host !== '127.0.0.1') {
        $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        return ($https ? 'https://' : 'http://') . $host;
    }

    return $configured !== '' ? $configured : 'https://vilajour.ir';
}

function normalize_date($value): string
{
    if (!is_string($value) && !is_int($value)) {
        return '';
    }
    $raw = trim((string) $value);
    if (preg_match('/^(\d{4})-(\d{2})-(\d{2})/', $raw, $match)) {
        return $match[1] . '-' . $match[2] . '-' . $match[3];
    }
    return '';
}

/** امروز به وقت تهران؛ مبنای اعتبارسنجی تاریخ رزرو. */
function today_tehran(): string
{
    return (new DateTimeImmutable('today', new DateTimeZone('Asia/Tehran')))->format('Y-m-d');
}

/**
 * مبلغ رزرو: کل اجاره‌بها به میزبان تعلق دارد و ۷٪ کارمزد سایت روی همان اجاره‌بها
 * محاسبه می‌شود؛ کارمزد را مهمان پس از تأیید میزبان به سایت پرداخت می‌کند.
 * کارمزد خدمات ۵٪ قبلی حذف شده است.
 */
function booking_amount(array $villa, int $nights): array
{
    $price = max(0, (int) ($villa['price'] ?? 0));
    $discount = min(90, max(0, (int) ($villa['discount'] ?? 0)));
    $perNight = $discount > 0
        ? (int) (round(($price * (100 - $discount)) / 100 / 1000) * 1000)
        : $price;
    $rent = $perNight * max(1, $nights);
    $commission = (int) round($rent * PLATFORM_COMMISSION_RATE);
    return [
        'perNight' => $perNight,
        'rent' => $rent,
        'fee' => 0,
        'commission' => $commission,
        'total' => $rent,
        'guestTotal' => $rent + $commission,
    ];
}

/** سهم سایت از هر رزرو: ۷٪ کل اجاره‌بها (پرداخت مهمان). */
const PLATFORM_COMMISSION_RATE = 0.07;

/** سه سیاست لغو رزرو قابل انتخاب توسط میزبان. */
const CANCELLATION_POLICIES = [
    'flexible' => [
        'label' => 'انعطاف‌پذیر',
        'summary' => 'تا ۷۲ ساعت قبل از ورود کل اجاره‌بها برمی‌گردد؛ بین ۷۲ تا ۲۴ ساعت ۵۰٪ و بعد از آن قابل بازگشت نیست.',
    ],
    'moderate' => [
        'label' => 'متوسط',
        'summary' => 'تا ۷ روز قبل از ورود کل اجاره‌بها برمی‌گردد؛ بین ۷ تا ۳ روز ۵۰٪ و کمتر از ۳ روز قابل بازگشت نیست.',
    ],
    'strict' => [
        'label' => 'سخت‌گیرانه',
        'summary' => 'تا ۱۴ روز قبل از ورود کل اجاره‌بها برمی‌گردد؛ بین ۱۴ تا ۷ روز ۵۰٪ و کمتر از ۷ روز قابل بازگشت نیست.',
    ],
];

function cancellation_policy_key(array $villa): string
{
    $key = (string) ($villa['cancellationPolicy'] ?? 'moderate');
    return isset(CANCELLATION_POLICIES[$key]) ? $key : 'moderate';
}

/** درصد بازگشت اجاره‌بها بر اساس سیاست ویلا و روزهای باقی‌مانده تا ورود. */
function cancellation_refund_percent(string $policy, int $daysBefore): int
{
    $daysBefore = max(0, $daysBefore);
    switch ($policy) {
        case 'flexible':
            return $daysBefore >= 3 ? 100 : ($daysBefore >= 1 ? 50 : 0);
        case 'strict':
            return $daysBefore >= 14 ? 100 : ($daysBefore >= 7 ? 50 : 0);
        case 'moderate':
        default:
            return $daysBefore >= 7 ? 100 : ($daysBefore >= 3 ? 50 : 0);
    }
}

/** روزهای کامل باقی‌مانده تا ورود (به وقت تهران). */
function days_until_check_in(string $checkIn): int
{
    if ($checkIn === '') {
        return 0;
    }
    $today = new DateTimeImmutable('today', new DateTimeZone('Asia/Tehran'));
    $start = new DateTimeImmutable($checkIn, new DateTimeZone('Asia/Tehran'));
    return (int) $today->diff($start)->format('%r%a');
}

function villa_rates(string $villaId): array
{
    $all = read_json_file(DATA_DIR . '/host_rates.json', []);
    $map = is_array($all) && is_array($all[$villaId] ?? null) ? $all[$villaId] : [];
    $out = [];
    foreach ($map as $date => $price) {
        if (is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) && (int) $price > 0) {
            $out[$date] = (int) $price;
        }
    }
    ksort($out);
    return $out;
}

/** نرخ یک شب: نرخ خاص میزبان، وگرنه نرخ پایه با تخفیف و افزایش آخر هفته. */
function nightly_rate(array $villa, string $date, ?array $rates = null): int
{
    $rates ??= villa_rates((string) ($villa['id'] ?? ''));
    if (isset($rates[$date])) {
        return max(0, (int) $rates[$date]);
    }
    $price = max(0, (int) ($villa['price'] ?? 0));
    $discount = min(90, max(0, (int) ($villa['discount'] ?? 0)));
    $base = $discount > 0
        ? (int) (round(($price * (100 - $discount)) / 100 / 1000) * 1000)
        : $price;
    try {
        $dayOfWeek = (int) (new DateTimeImmutable($date, new DateTimeZone('UTC')))->format('w');
    } catch (Exception $e) {
        return $base;
    }
    // چهارشنبه و پنجشنبه (۰ = یکشنبه) نرخ آخر هفته دارند؛ هم‌خوان با تقویم سایت.
    if ($dayOfWeek === 3 || $dayOfWeek === 4) {
        $base = (int) (round(($base * 1.2) / 1000) * 1000);
    }
    return $base;
}

/**
 * مبلغ رزرو بر اساس نرخ هر شبِ همان تاریخ‌ها (شامل نرخ‌های خاص میزبان)
 * و هزینهٔ مهمان‌های بیشتر از ظرفیت که میزبان برایش نرخ گذاشته است.
 */
function booking_amount_range(array $villa, string $checkIn, string $checkOut, int $guests = 0): array
{
    $rates = villa_rates((string) ($villa['id'] ?? ''));
    $utc = new DateTimeZone('UTC');
    $breakdown = [];
    $nightlyRent = 0;
    try {
        $start = new DateTimeImmutable($checkIn, $utc);
        $end = new DateTimeImmutable($checkOut, $utc);
    } catch (Exception $e) {
        $start = null;
        $end = null;
    }
    if ($start && $end) {
        for ($day = $start; $day < $end; $day = $day->modify('+1 day')) {
            $key = $day->format('Y-m-d');
            $price = nightly_rate($villa, $key, $rates);
            $breakdown[] = ['date' => $key, 'price' => $price];
            $nightlyRent += $price;
        }
    }

    // هزینهٔ نفر اضافه: از «extraGuestAfter» (وگرنه ظرفیت) به بعد، به ازای هر نفر.
    $extraAfter = (int) ($villa['extraGuestAfter'] ?? 0);
    if ($extraAfter <= 0) {
        $extraAfter = (int) ($villa['capacity'] ?? 0);
    }
    $extraRate = max(0, (int) ($villa['extraGuestPrice'] ?? 0));
    $extraGuests = ($extraRate > 0 && $extraAfter > 0 && $guests > $extraAfter)
        ? min(20, $guests - $extraAfter)
        : 0;
    $extraFee = $extraGuests * $extraRate;

    $nights = count($breakdown);
    $rent = $nightlyRent + $extraFee;
    $commission = (int) round($rent * PLATFORM_COMMISSION_RATE);
    return [
        'perNight' => $nights > 0 ? (int) round($nightlyRent / $nights) : 0,
        'rent' => $rent,
        'nightlyRent' => $nightlyRent,
        'extraGuest' => $extraFee,
        'extraGuests' => $extraGuests,
        'fee' => 0,
        'commission' => $commission,
        'total' => $rent,
        'guestTotal' => $rent + $commission,
        'nights' => $nights,
        'breakdown' => $breakdown,
    ];
}

/* ------------------------------------------------------------------ */
/* چت داخلی مهمان و میزبان برای هر رزرو                                 */
/* ------------------------------------------------------------------ */

function booking_messages(string $code): array
{
    $all = read_json_file(DATA_DIR . '/messages.json', []);
    $list = is_array($all) && is_array($all[$code] ?? null) ? $all[$code] : [];
    return array_values(array_filter($list, 'is_array'));
}

function append_booking_message(string $code, array $message): array
{
    $all = read_json_file(DATA_DIR . '/messages.json', []);
    if (!is_array($all)) {
        $all = [];
    }
    $list = is_array($all[$code] ?? null) ? $all[$code] : [];
    $list[] = $message;
    $all[$code] = array_slice($list, -300);
    write_json_file(DATA_DIR . '/messages.json', $all);
    return $all[$code];
}

function clean_string($value, int $max = 5000): string
{
    if (is_int($value) || is_float($value)) {
        $value = (string) $value;
    }
    if (!is_string($value)) {
        return '';
    }
    $value = str_replace("\0", '', $value);
    return trim(mb_substr($value, 0, $max));
}

function json_list(array $value): bool
{
    return array_is_list($value);
}

/* ------------------------------------------------------------------ */
/* حساب‌های کاربری مهمان و میزبان                                      */
/* ------------------------------------------------------------------ */

function users(): array
{
    $list = read_json_file(DATA_DIR . '/users.json', []);
    return is_array($list) ? array_values($list) : [];
}

function save_users(array $list): void
{
    write_json_file(DATA_DIR . '/users.json', array_slice(array_values($list), -50000));
}

function user_index(array $list, string $id): int
{
    foreach ($list as $i => $user) {
        if ((string) ($user['id'] ?? '') === $id) {
            return (int) $i;
        }
    }
    return -1;
}

function find_user_by_phone(array $list, string $phone): ?array
{
    foreach ($list as $user) {
        if ((string) ($user['phone'] ?? '') === $phone) {
            return $user;
        }
    }
    return null;
}

function current_user(): ?array
{
    api_session();
    $uid = (string) ($_SESSION['vj_uid'] ?? '');
    if ($uid !== '') {
        foreach (users() as $user) {
            if ((string) ($user['id'] ?? '') === $uid) {
                return $user;
            }
        }
    }

    // اگر نشست PHP منقضی شده باشد، توکن ماندگار (یک ساله) دوباره نشست را می‌سازد.
    $token = (string) ($_COOKIE[REMEMBER_COOKIE] ?? '');
    if ($token === '') {
        return null;
    }
    $user = user_by_remember_token($token);
    if (!$user) {
        clear_remember_token();
        return null;
    }
    $_SESSION['vj_uid'] = (string) $user['id'];
    return $user;
}

function require_user(): array
{
    $user = current_user();
    if (!$user) {
        fail('برای انجام این کار باید وارد حساب کاربری شوید.', 401);
    }
    return $user;
}

function public_user(array $user): array
{
    return [
        'id' => (string) ($user['id'] ?? ''),
        'name' => (string) ($user['name'] ?? ''),
        'phone' => (string) ($user['phone'] ?? ''),
        'email' => (string) ($user['email'] ?? ''),
        'nationalId' => (string) ($user['nationalId'] ?? ''),
        'iban' => (string) ($user['iban'] ?? ''),
        'passport' => (string) ($user['passport'] ?? ''),
        'gender' => (string) ($user['gender'] ?? ''),
        'about' => (string) ($user['about'] ?? ''),
        'language' => (string) ($user['language'] ?? 'فارسی'),
        'avatar' => (string) ($user['avatar'] ?? ''),
        'docName' => (string) ($user['docName'] ?? ''),
        'host' => !empty($user['host']),
        'hasPassword' => (string) ($user['password_hash'] ?? '') !== '',
        'favorites' => is_array($user['favorites'] ?? null) ? array_values($user['favorites']) : [],
        'createdAt' => (string) ($user['createdAt'] ?? ''),
    ];
}

/* ------------------------------------------------------------------ */
/* حالت «ادامهٔ کار بدون ثبت‌نام» (فقط برای مدیر)                      */
/* ------------------------------------------------------------------ */

/** وضعیت حالت بدون ثبت‌نام در فایل جداگانه ذخیره می‌شود، نه در تنظیمات عمومی سایت. */
function owner_mode_record(): array
{
    $stored = read_json_file(DATA_DIR . '/owner-mode.json', []);
    return is_array($stored) ? $stored : [];
}

function owner_mode_enabled(): bool
{
    return !empty(owner_mode_record()['enabled']);
}

/**
 * حساب کاربری ویژهٔ مدیر تا بخش‌های نیازمند ورود (پنل میزبان، حساب، سفرها)
 * بدون ثبت‌نام و کد پیامکی قابل استفاده باشند. فقط با روشن‌کردن حالت مدیر ساخته می‌شود.
 */
function owner_mode_user(): array
{
    $record = owner_mode_record();
    $list = users();
    $id = (string) ($record['userId'] ?? '');
    if ($id !== '') {
        $index = user_index($list, $id);
        if ($index >= 0) {
            return $list[$index];
        }
    }

    $user = [
        'id' => 'u-' . bin2hex(random_bytes(6)),
        'name' => 'مدیر سایت',
        'phone' => '',
        'email' => '',
        'password_hash' => '',
        'favorites' => [],
        'host' => true,
        'createdAt' => gmdate('c'),
        'updatedAt' => gmdate('c'),
    ];
    $list[] = $user;
    save_users($list);

    $record['enabled'] = true;
    $record['userId'] = (string) $user['id'];
    write_json_file(DATA_DIR . '/owner-mode.json', $record, false);
    return $user;
}

function owner_mode_set(bool $enabled): void
{
    $record = owner_mode_record();
    $record['enabled'] = $enabled;
    if ($enabled) {
        $record['userId'] = (string) owner_mode_user()['id'];
    }
    write_json_file(DATA_DIR . '/owner-mode.json', $record, false);
}

/** اگر نشست مهمان همین مرورگر متعلق به حساب حالت مدیر باشد، آن را می‌بندد. */
function owner_mode_detach_session(): void
{
    $uid = (string) ($_SESSION['vj_uid'] ?? '');
    $ownerId = (string) (owner_mode_record()['userId'] ?? '');
    if ($uid !== '' && $ownerId !== '' && $uid === $ownerId) {
        unset($_SESSION['vj_uid']);
    }
}

function normalize_phone($value): string
{
    // ارقام فارسی/عربی هم پذیرفته می‌شوند؛ کاربران ایرانی معمولاً با این ارقام تایپ می‌کنند.
    $value = strtr((string) $value, [
        '۰' => '0', '۱' => '1', '۲' => '2', '۳' => '3', '۴' => '4',
        '۵' => '5', '۶' => '6', '۷' => '7', '۸' => '8', '۹' => '9',
        '٠' => '0', '١' => '1', '٢' => '2', '٣' => '3', '٤' => '4',
        '٥' => '5', '٦' => '6', '٧' => '7', '٨' => '8', '٩' => '9',
    ]);
    return preg_replace('/\D/', '', $value);
}

/** شمارهٔ قابل استفاده در لینک tel: (ارقام لاتین با امکان + در ابتدا). */
function normalize_tel_href($value): string
{
    $digits = normalize_phone($value);
    if ($digits === '') {
        return '';
    }
    $plus = str_starts_with(trim((string) $value), '+') ? '+' : '';
    return $plus . $digits;
}

/* ------------------------------------------------------------------ */
/* ورود ماندگار (Remember Token، یک ساله)                              */
/* ------------------------------------------------------------------ */

const REMEMBER_COOKIE = 'vj_remember';
const REMEMBER_TTL = 31536000; // یک سال

function remember_tokens(): array
{
    $list = read_json_file(DATA_DIR . '/tokens.json', []);
    return is_array($list) ? $list : [];
}

function save_remember_tokens(array $list): void
{
    $now = time();
    $list = array_filter($list, fn ($row) => is_array($row) && (int) ($row['expires'] ?? 0) > $now);
    write_json_file(DATA_DIR . '/tokens.json', $list, false);
}

function remember_token_hash(string $token): string
{
    return hash('sha256', $token);
}

function remember_cookie_options(int $expires): array
{
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    return [
        'expires' => $expires,
        'path' => '/',
        'httponly' => true,
        'secure' => $https,
        'samesite' => 'Lax',
    ];
}

/** ساخت توکن ماندگار یک‌ساله و ست کردن کوکی HttpOnly روی مرورگر کاربر. */
function issue_remember_token(array $user): string
{
    $token = bin2hex(random_bytes(32));
    $list = remember_tokens();
    $list[remember_token_hash($token)] = [
        'userId' => (string) ($user['id'] ?? ''),
        'expires' => time() + REMEMBER_TTL,
        'epoch' => (int) ($user['sessionEpoch'] ?? 0),
        'createdAt' => gmdate('c'),
        'agent' => substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 160),
    ];
    save_remember_tokens($list);
    if (!headers_sent()) {
        setcookie(REMEMBER_COOKIE, $token, remember_cookie_options(time() + REMEMBER_TTL));
    }
    return $token;
}

function clear_remember_token(): void
{
    $raw = (string) ($_COOKIE[REMEMBER_COOKIE] ?? '');
    if ($raw !== '') {
        $list = remember_tokens();
        $hash = remember_token_hash($raw);
        if (isset($list[$hash])) {
            unset($list[$hash]);
            save_remember_tokens($list);
        }
    }
    if (!headers_sent()) {
        setcookie(REMEMBER_COOKIE, '', remember_cookie_options(time() - 3600));
    }
    unset($_COOKIE[REMEMBER_COOKIE]);
}

function user_by_remember_token(string $token): ?array
{
    $row = remember_tokens()[remember_token_hash($token)] ?? null;
    if (!is_array($row) || (int) ($row['expires'] ?? 0) < time()) {
        return null;
    }
    foreach (users() as $user) {
        if ((string) ($user['id'] ?? '') !== (string) ($row['userId'] ?? '')) {
            continue;
        }
        // «خروج از همهٔ دستگاه‌ها» با بالا بردن sessionEpoch توکن‌های قدیمی را باطل می‌کند.
        if ((int) ($row['epoch'] ?? 0) !== (int) ($user['sessionEpoch'] ?? 0)) {
            return null;
        }
        return $user;
    }
    return null;
}

function booking_owner(array $booking, array $user): bool
{
    // مالکیت فقط با شناسهٔ حساب تأییدشده تعیین می‌شود؛ تطبیق شمارهٔ خام امن نبود.
    return (string) ($booking['userId'] ?? '') !== ''
        && (string) $booking['userId'] === (string) ($user['id'] ?? '');
}

function my_booking_list(array $user): array
{
    $list = [];
    foreach (bookings() as $booking) {
        if (booking_owner($booking, $user)) {
            $list[] = $booking;
        }
    }
    usort($list, fn ($a, $b) => strcmp((string) ($b['createdAt'] ?? ''), (string) ($a['createdAt'] ?? '')));
    return $list;
}

/** تاریخ‌های اشغال‌شدهٔ یک اقامتگاه: رزروهای فعال + تاریخ‌های مسدودشده توسط میزبان */
/* ------------------------------------------------------------------ */
/* اعلان‌های درون‌برنامه‌ای (بدون نیاز به سرویس پیامک/ایمیل)             */
/* ------------------------------------------------------------------ */

function notifications_store(): array
{
    $list = read_json_file(DATA_DIR . '/notifications.json', []);
    return is_array($list) ? $list : [];
}

function save_notifications_store(array $list): void
{
    write_json_file(DATA_DIR . '/notifications.json', $list, false);
}

function notify_user(string $userId, string $title, string $body = '', string $href = ''): void
{
    if ($userId === '') {
        return;
    }
    $store = notifications_store();
    $items = is_array($store[$userId] ?? null) ? $store[$userId] : [];
    array_unshift($items, [
        'id' => bin2hex(random_bytes(6)),
        'title' => clean_string($title, 120),
        'body' => clean_string($body, 400),
        'href' => clean_string($href, 300),
        'at' => gmdate('c'),
        'read' => false,
    ]);
    $store[$userId] = array_slice($items, 0, 50);
    save_notifications_store($store);
}

function notifications_of(string $userId): array
{
    $store = notifications_store();
    $items = is_array($store[$userId] ?? null) ? $store[$userId] : [];
    return array_values($items);
}

function notifications_mark_read(string $userId): void
{
    $store = notifications_store();
    if (!isset($store[$userId]) || !is_array($store[$userId])) {
        return;
    }
    foreach ($store[$userId] as &$item) {
        $item['read'] = true;
    }
    unset($item);
    save_notifications_store($store);
}

/** مهلت پاسخ میزبان به درخواست رزرو؛ بعد از آن تاریخ‌ها آزاد می‌شوند. */
const PENDING_BOOKING_TTL_HOURS = 48;

/**
 * درخواست‌های pending قدیمی را لغو می‌کند تا یک درخواست بی‌پاسخ، تقویم را
 * برای همیشه نبندد. سبک و یک‌بار در هر درخواست اجرا می‌شود؛ اگر قفل در دست
 * درخواست دیگری باشد، بی‌صدا رد می‌شود (در درخواست بعدی انجام می‌شود).
 */
function expire_stale_pending_bookings(): void
{
    static $done = false;
    if ($done) {
        return;
    }
    $done = true;

    if (!is_file(DATA_DIR . '/bookings.json')) {
        return;
    }
    $lock = @fopen(DATA_DIR . '/bookings.lock', 'c');
    if (!$lock) {
        return;
    }
    if (!@flock($lock, LOCK_EX | LOCK_NB)) {
        @fclose($lock);
        return;
    }

    $list = bookings();
    $cutoff = time() - PENDING_BOOKING_TTL_HOURS * 3600;
    $changed = false;
    $notify = [];
    foreach ($list as &$booking) {
        if ((string) ($booking['status'] ?? 'pending') !== 'pending') {
            continue;
        }
        $created = strtotime((string) ($booking['createdAt'] ?? ''));
        if ($created === false || $created > $cutoff) {
            continue;
        }
        $booking['status'] = 'cancelled';
        $booking['cancelledBy'] = 'system';
        $booking['cancelReason'] = 'مهلت ' . PENDING_BOOKING_TTL_HOURS . ' ساعتهٔ پاسخ میزبان بدون تأیید گذشت.';
        $booking['cancelledAt'] = gmdate('c');
        $booking['expiredAt'] = gmdate('c');
        $booking['refundPercent'] = 0;
        $booking['refundAmount'] = 0;
        $booking['updatedAt'] = gmdate('c');
        $changed = true;
        if ((string) ($booking['userId'] ?? '') !== '') {
            $notify[] = [(string) $booking['userId'], (string) ($booking['code'] ?? '')];
        }
    }
    unset($booking);

    if ($changed) {
        save_bookings($list);
    }
    @flock($lock, LOCK_UN);
    @fclose($lock);

    foreach ($notify as $item) {
        notify_user(
            $item[0],
            'درخواست رزرو منقضی شد',
            'میزبان تا ' . PENDING_BOOKING_TTL_HOURS . ' ساعت پاسخ نداد و رزرو ' . $item[1] . ' لغو شد.',
            '/booking/' . rawurlencode($item[1]),
        );
    }
}

function blocked_dates(string $villaId): array
{
    // درخواست‌های بی‌پاسخ قبل از ساخت تقویم آزاد شوند.
    expire_stale_pending_bookings();

    $blocked = [];
    $utc = new DateTimeZone('UTC');
    foreach (bookings() as $booking) {
        if ((string) ($booking['villaId'] ?? '') !== $villaId) {
            continue;
        }
        // درخواست‌های در انتظار هم تاریخ را موقتاً نگه می‌دارند؛ همان قاعده‌ای که
        // handle_new_booking اعمال می‌کند. پس تقویم با نتیجهٔ ثبت رزرو هم‌خوان است.
        if (!in_array((string) ($booking['status'] ?? 'pending'), ['pending', 'confirmed'], true)) {
            continue;
        }
        try {
            $start = new DateTimeImmutable((string) ($booking['checkIn'] ?? ''), $utc);
            $end = new DateTimeImmutable((string) ($booking['checkOut'] ?? ''), $utc);
        } catch (Exception $e) {
            continue;
        }
        for ($day = $start; $day < $end; $day = $day->modify('+1 day')) {
            $blocked[$day->format('Y-m-d')] = true;
        }
    }

    $hostBlocks = read_json_file(DATA_DIR . '/host_blocks.json', []);
    if (is_array($hostBlocks) && is_array($hostBlocks[$villaId] ?? null)) {
        foreach ($hostBlocks[$villaId] as $date) {
            if (is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                $blocked[$date] = true;
            }
        }
    }

    // تاریخ‌های واردشده از فیدهای iCal (Airbnb/Booking) هم مسدود می‌شوند.
    foreach (ical_external_days($villaId) as $date) {
        $blocked[$date] = true;
    }

    $keys = array_keys($blocked);
    sort($keys);
    return $keys;
}

function villa_ids_of(array $villas, string $userId): array
{
    $ids = [];
    foreach ($villas as $villa) {
        if ((string) ($villa['hostId'] ?? '') === $userId) {
            $ids[(string) ($villa['id'] ?? '')] = true;
        }
    }
    return $ids;
}

function user_reviews(): array
{
    $list = read_json_file(DATA_DIR . '/user_reviews.json', []);
    return is_array($list) ? array_values($list) : [];
}

function save_user_reviews(array $list): void
{
    write_json_file(DATA_DIR . '/user_reviews.json', array_slice(array_values($list), -20000));
}

/* ------------------------------------------------------------------ */
/* همگام‌سازی تقویم با Airbnb/Booking از طریق فید iCal                  */
/* ------------------------------------------------------------------ */

const ICAL_CACHE_TTL = 21600; // ۶ ساعت
const ICAL_MAX_URLS = 5;

function villa_by_id(string $villaId): ?array
{
    static $map = null;
    if ($map === null) {
        $map = [];
        foreach (content()['villas'] ?? [] as $villa) {
            if (is_array($villa)) {
                $map[(string) ($villa['id'] ?? '')] = $villa;
            }
        }
    }
    return $map[$villaId] ?? null;
}

/** لینک خروجی iCal این اقامتگاه؛ توکن آن توسط میزبان ساخته می‌شود. */
function ical_feed_url(array $villa): string
{
    $token = (string) ($villa['icalToken'] ?? '');
    if (!preg_match('/^[a-f0-9]{32,64}$/', $token)) {
        return '';
    }
    $settings = content()['settings'] ?? [];
    return site_base_url(is_array($settings) ? $settings : [])
        . '/api/ical.php?villa=' . rawurlencode((string) ($villa['id'] ?? ''))
        . '&token=' . $token;
}

/** روزهایی که باید در فید خروجی بسته باشند: رزروهای فعال + مسدودی دستی میزبان. */
function ical_export_days(string $villaId): array
{
    $days = [];
    $utc = new DateTimeZone('UTC');
    foreach (bookings() as $booking) {
        if ((string) ($booking['villaId'] ?? '') !== $villaId) {
            continue;
        }
        if (!in_array((string) ($booking['status'] ?? 'pending'), ['pending', 'confirmed'], true)) {
            continue;
        }
        try {
            $start = new DateTimeImmutable((string) ($booking['checkIn'] ?? ''), $utc);
            $end = new DateTimeImmutable((string) ($booking['checkOut'] ?? ''), $utc);
        } catch (Exception $e) {
            continue;
        }
        for ($day = $start; $day < $end; $day = $day->modify('+1 day')) {
            $days[$day->format('Y-m-d')] = true;
        }
    }

    $blocks = read_json_file(DATA_DIR . '/host_blocks.json', []);
    if (is_array($blocks) && is_array($blocks[$villaId] ?? null)) {
        foreach ($blocks[$villaId] as $date) {
            if (is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                $days[$date] = true;
            }
        }
    }

    $keys = array_keys($days);
    sort($keys);
    return $keys;
}

/** تبدیل فهرست روزها به بازه‌های پیوسته [ورود، خروج) برای فایل iCal. */
function ical_ranges(array $days): array
{
    $ranges = [];
    $start = null;
    $prev = null;
    foreach ($days as $date) {
        if (!is_string($date) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            continue;
        }
        if ($start === null) {
            $start = $date;
            $prev = $date;
            continue;
        }
        $next = (new DateTimeImmutable((string) $prev, new DateTimeZone('UTC')))->modify('+1 day')->format('Y-m-d');
        if ($date === $next) {
            $prev = $date;
            continue;
        }
        $ranges[] = [$start, (string) $prev];
        $start = $date;
        $prev = $date;
    }
    if ($start !== null) {
        $ranges[] = [$start, (string) $prev];
    }
    return $ranges;
}

function ical_sync_state(): array
{
    $state = read_json_file(DATA_DIR . '/ical-cache.json', []);
    return is_array($state) ? $state : [];
}

function ical_save_state(array $state): void
{
    write_json_file(DATA_DIR . '/ical-cache.json', $state, false);
}

/**
 * فقط نشانی عمومی http/https پذیرفته می‌شود؛ آدرس‌های داخلی/خصوصی رد می‌شوند
 * تا این قابلیت به ابزاری برای دسترسی به شبکهٔ داخلی سرور تبدیل نشود.
 */
function ical_url_allowed(string $url): bool
{
    $parts = parse_url($url);
    if (!is_array($parts) || !in_array(strtolower((string) ($parts['scheme'] ?? '')), ['http', 'https'], true)) {
        return false;
    }
    $host = strtolower((string) ($parts['host'] ?? ''));
    if ($host === '' || $host === 'localhost' || str_ends_with($host, '.local') || str_ends_with($host, '.internal')) {
        return false;
    }
    $ip = filter_var($host, FILTER_VALIDATE_IP) ? $host : gethostbyname($host);
    if (!filter_var($ip, FILTER_VALIDATE_IP)) {
        return false;
    }
    return (bool) filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE);
}

/** خواندن فایل iCal یک نشانی بیرونی با محدودیت زمان و حجم. */
function ical_fetch_days(string $url): array
{
    if (!function_exists('curl_init')) {
        return ['days' => [], 'error' => 'افزونهٔ cURL روی سرور فعال نیست.'];
    }
    // تغییر مسیر را خودمان دنبال می‌کنیم و هر مقصد را دوباره اعتبارسنجی می‌کنیم؛
    // وگرنه یک لینک عمومی می‌توانست با ریدایرکت به آدرس داخلی، SSRF بسازد.
    $body = null;
    $status = 0;
    $curlError = '';
    for ($hop = 0; $hop < 3; $hop++) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 5,
            CURLOPT_TIMEOUT => 10,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_PROTOCOLS => CURLPROTO_HTTP | CURLPROTO_HTTPS,
            CURLOPT_USERAGENT => 'VilajourCal/1.0',
        ]);
        $body = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        $curlError = curl_error($ch);
        $next = (string) curl_getinfo($ch, CURLINFO_REDIRECT_URL);
        curl_close($ch);

        if (!is_string($body) || $status < 300 || $status >= 400 || $next === '') {
            break;
        }
        if (!ical_url_allowed($next)) {
            return ['days' => [], 'error' => 'تغییر مسیر تقویم به نشانی غیرمجاز انجام شده است.'];
        }
        $url = $next;
    }

    if (!is_string($body)) {
        return ['days' => [], 'error' => $curlError !== '' ? 'اتصال به تقویم ممکن نشد.' : 'دریافت تقویم ناموفق بود.'];
    }
    if ($status < 200 || $status >= 300) {
        return ['days' => [], 'error' => 'سرور تقویم کد ' . $status . ' برگرداند.'];
    }
    if (strlen($body) > 2097152) {
        return ['days' => [], 'error' => 'حجم فایل تقویم بیش از حد مجاز (۲ مگابایت) است.'];
    }
    if (!str_contains($body, 'BEGIN:VCALENDAR')) {
        return ['days' => [], 'error' => 'پاسخ دریافتی فایل iCal معتبر نبود.'];
    }
    return ['days' => ical_parse_events($body), 'error' => ''];
}

/** استخراج روزهای اشغال از VEVENTها (پشتیبانی از تاریخ همه‌روزه و زمان‌دار). */
function ical_parse_events(string $body): array
{
    $text = str_replace(["\r\n", "\r"], "\n", $body);
    $text = (string) preg_replace("/\n[ \t]+/", '', $text);
    if (!preg_match_all('/BEGIN:VEVENT(.*?)END:VEVENT/s', $text, $matches)) {
        return [];
    }
    $utc = new DateTimeZone('UTC');
    $days = [];
    foreach ($matches[1] as $event) {
        if (!preg_match('/DTSTART(?:;[^:\n]*)?:(\d{8})/i', $event, $startMatch)) {
            continue;
        }
        $startDate = substr($startMatch[1], 0, 4) . '-' . substr($startMatch[1], 4, 2) . '-' . substr($startMatch[1], 6, 2);
        $endDate = '';
        if (preg_match('/DTEND(?:;[^:\n]*)?:(\d{8})/i', $event, $endMatch)) {
            $endDate = substr($endMatch[1], 0, 4) . '-' . substr($endMatch[1], 4, 2) . '-' . substr($endMatch[1], 6, 2);
        }
        try {
            $cursor = new DateTimeImmutable($startDate, $utc);
            $endCursor = $endDate !== '' ? new DateTimeImmutable($endDate, $utc) : $cursor->modify('+1 day');
        } catch (Exception $e) {
            continue;
        }
        if ($endCursor <= $cursor) {
            $endCursor = $cursor->modify('+1 day');
        }
        for ($day = $cursor; $day < $endCursor; $day = $day->modify('+1 day')) {
            $days[$day->format('Y-m-d')] = true;
            if (count($days) > 3000) {
                break 2;
            }
        }
    }
    $keys = array_keys($days);
    sort($keys);
    return $keys;
}

/**
 * دریافت/به‌روزرسانی فیدهای iCal یک اقامتگاه. کش ۶ ساعته است تا هر بار بازدید
 * سایت به سرویس بیرونی درخواست نزند؛ در صورت خطا، آخرین دادهٔ سالم حفظ می‌شود.
 */
function ical_sync_villa(array $villa, bool $force = false): array
{
    $villaId = (string) ($villa['id'] ?? '');
    $urls = is_array($villa['icalUrls'] ?? null) ? array_values(array_filter($villa['icalUrls'], 'is_string')) : [];
    $state = ical_sync_state();
    $rows = [];
    $now = time();
    $changed = false;

    foreach (array_slice($urls, 0, ICAL_MAX_URLS) as $url) {
        $cached = is_array($state[$url] ?? null) ? $state[$url] : null;
        $fresh = $cached !== null && (int) ($cached['fetchedAt'] ?? 0) > $now - ICAL_CACHE_TTL;
        if (!$fresh || $force) {
            $result = ical_fetch_days($url);
            $previous = is_array($cached['days'] ?? null) ? $cached['days'] : [];
            $state[$url] = [
                'villaId' => $villaId,
                'fetchedAt' => $now,
                'days' => $result['error'] === '' ? $result['days'] : $previous,
                'error' => $result['error'],
            ];
            $changed = true;
        }
        $row = $state[$url];
        $rows[] = [
            'url' => $url,
            'fetchedAt' => (int) ($row['fetchedAt'] ?? 0),
            'days' => is_array($row['days'] ?? null) ? count($row['days']) : 0,
            'error' => (string) ($row['error'] ?? ''),
        ];
    }

    if ($changed) {
        ical_save_state($state);
    }
    return $rows;
}

/** روزهای مسدودشدهٔ واردشده از فیدهای بیرونی (فقط از کش، بدون درخواست شبکه). */
function ical_external_days(string $villaId): array
{
    static $state = null;
    if ($state === null) {
        $state = ical_sync_state();
    }
    $villa = villa_by_id($villaId);
    $urls = is_array($villa['icalUrls'] ?? null) ? $villa['icalUrls'] : [];
    $days = [];
    foreach ($urls as $url) {
        $row = is_array($state[$url] ?? null) ? $state[$url] : null;
        if ($row === null || (string) ($row['villaId'] ?? '') !== $villaId) {
            continue;
        }
        foreach ((array) ($row['days'] ?? []) as $date) {
            if (is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
                $days[$date] = true;
            }
        }
    }
    $keys = array_keys($days);
    sort($keys);
    return $keys;
}

/* ------------------------------------------------------------------ */
/* بهینه‌سازی تصویر (WebP) هنگام آپلود                                 */
/* ------------------------------------------------------------------ */

/**
 * تبدیل تصویر آپلودی به WebP با حداکثر عرض مشخص. اگر GD/WebP روی هاست فعال
 * نباشد، false برمی‌گرداند و فایل اصلی دست‌نخورده می‌ماند.
 */
function image_to_webp(string $source, string $target, int $maxWidth = 1800, int $quality = 82): bool
{
    if (!function_exists('imagewebp')) {
        return false;
    }
    $info = @getimagesize($source);
    $mime = is_array($info) ? (string) ($info['mime'] ?? '') : '';
    $width = (int) ($info[0] ?? 0);
    $height = (int) ($info[1] ?? 0);
    if ($width < 1 || $height < 1) {
        return false;
    }
    switch ($mime) {
        case 'image/jpeg':
            $image = @imagecreatefromjpeg($source);
            break;
        case 'image/png':
            $image = @imagecreatefrompng($source);
            break;
        case 'image/webp':
            $image = @imagecreatefromwebp($source);
            break;
        default:
            return false;
    }
    if (!$image) {
        return false;
    }
    if ($width > $maxWidth) {
        $newWidth = $maxWidth;
        $newHeight = max(1, (int) round($height * ($maxWidth / $width)));
        $resized = @imagescale($image, $newWidth, $newHeight, IMG_BICUBIC);
        if ($resized) {
            imagedestroy($image);
            $image = $resized;
        }
    }
    imagepalettetotruecolor($image);
    imagealphablending($image, true);
    imagesavealpha($image, true);
    $ok = @imagewebp($image, $target, $quality);
    imagedestroy($image);
    if ($ok) {
        @chmod($target, 0644);
    }
    return (bool) $ok;
}
