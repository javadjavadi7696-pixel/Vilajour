<?php
declare(strict_types=1);

require __DIR__ . '/lib.php';
require __DIR__ . '/users.php';
require __DIR__ . '/otp.php';

api_session();

$action = isset($_GET['action']) ? clean_string($_GET['action'], 40) : 'content';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($method === 'GET') {
    switch ($action) {
        case 'content':
            $content = content();
            if (!is_admin()) {
                // فقط اقامتگاه فعال به بازدیدکننده داده می‌شود؛ پیش‌تر فقط pending حذف می‌شد
                // و پیش‌نویس‌ها (draft) و هر وضعیت دیگری در فهرست عمومی دیده می‌شد.
                $content['villas'] = array_values(array_map(function ($villa) {
                    if (is_array($villa)) {
                        // داده‌های خصوصی میزبان هرگز در پاسخ عمومی نباید باشد:
                        // توکن فید iCal، نشانی تقویم‌های بیرونی، آدرس دقیق و شناسهٔ حساب میزبان.
                        unset(
                            $villa['icalToken'],
                            $villa['icalTokenRotatedAt'],
                            $villa['icalUrls'],
                            $villa['address'],
                            $villa['hostId'],
                        );
                    }
                    return $villa;
                }, $content['villas'] ?? []));
                $content['villas'] = array_values(array_filter(
                    $content['villas'],
                    fn ($villa) => (string) ($villa['status'] ?? 'active') === 'active'
                ));
            }
            $payload = json_encode(['ok' => true, 'content' => $content, 'version' => API_VERSION], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $etag = '"' . hash('sha256', (string) $payload) . '"';
            header('Content-Type: application/json; charset=utf-8');
            // پاسخ مدیر ویلاهای pending را هم دارد؛ هرگز در کش مشترک ذخیره نشود.
            header('Cache-Control: ' . (is_admin() ? 'private, no-store' : 'public, max-age=30'));
            header('ETag: ' . $etag);
            if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
                http_response_code(304);
                exit;
            }
            echo $payload;
            exit;
        case 'session':
            $user = current_user();
            // حالت «ادامهٔ کار بدون ثبت‌نام»: مدیر بدون کد پیامکی وارد سایت می‌شود.
            if (!$user && is_admin() && owner_mode_enabled()) {
                $user = owner_mode_user();
                $_SESSION['vj_uid'] = (string) $user['id'];
            }
            out([
                'ok' => true,
                'setupRequired' => !auth_configured(),
                'authenticated' => is_admin(),
                'csrf' => csrf_token(),
                'username' => $_SESSION['vj_user'] ?? null,
                'totpEnabled' => !empty(auth_record()['totp_secret']),
                'ownerMode' => owner_mode_enabled(),
                'user' => $user ? public_user($user) : null,
                // مسیر دقیق فایل تأیید، تا مدیر هاست بداند فایل را کجا بسازد.
                'setup' => auth_configured() ? null : setup_diagnostics(),
                'version' => API_VERSION,
            ]);
            break;
        case 'bookings':
            require_admin(false);
            out(['ok' => true, 'bookings' => bookings()]);
            break;
        case 'sms_config':
            require_admin(false);
            out(['ok' => true, 'config' => sms_public_config(sms_config())]);
            break;
        case 'availability':
            $villaId = clean_string($_GET['villaId'] ?? '', 40);
            if ($villaId === '') {
                // فهرست کامل روزهای مسدود؛ برای فیلترکردن نتایج جست‌وجو بر اساس تاریخ.
                $map = [];
                $content = content();
                foreach (($content['villas'] ?? []) as $villa) {
                    $id = (string) ($villa['id'] ?? '');
                    if ($id !== '') {
                        $map[$id] = blocked_dates($id);
                    }
                }
                out(['ok' => true, 'blocked' => $map]);
            }
            out([
                'ok' => true,
                'villaId' => $villaId,
                'blocked' => blocked_dates($villaId),
                'rates' => villa_rates($villaId),
            ]);
            break;
        case 'notifications':
            $user = require_user();
            $items = notifications_of((string) $user['id']);
            out([
                'ok' => true,
                'notifications' => $items,
                'unread' => count(array_filter($items, fn ($item) => empty($item['read']))),
            ]);
            break;
        case 'booking_lookup':
            // پیگیری رزرو مهمان بدون حساب: کد رزرو + شمارهٔ همان رزرو.
            action_rate_guard('lookup', 15, 3600);
            $code = strtoupper(clean_string($_GET['code'] ?? '', 40));
            $phone = normalize_phone($_GET['phone'] ?? '');
            if ($code === '' || !preg_match('/^09\d{9}$/', $phone)) {
                fail('کد رزرو و شماره موبایل را کامل وارد کنید.', 422);
            }
            foreach (bookings() as $booking) {
                if (strtoupper((string) ($booking['code'] ?? '')) !== $code) {
                    continue;
                }
                if (!hash_equals((string) ($booking['phone'] ?? ''), $phone)) {
                    break;
                }
                $token = (string) ($booking['accessToken'] ?? '');
                unset($booking['accessToken']);
                out(['ok' => true, 'booking' => $booking, 'token' => $token]);
            }
            fail('رزروی با این کد و شماره پیدا نشد.', 404);
            break;
        case 'booking_by_code':
            $code = clean_string($_GET['code'] ?? '', 40);
            $token = clean_string($_SERVER['HTTP_X_BOOKING_TOKEN'] ?? ($_GET['token'] ?? ''), 80);
            $user = current_user();
            foreach (bookings() as $booking) {
                if ((string) ($booking['code'] ?? '') !== $code) {
                    continue;
                }
                $isOwner = $user && booking_owner($booking, $user);
                $hasToken = $token !== '' && hash_equals((string) ($booking['accessToken'] ?? ''), $token);
                if (!$isOwner && !$hasToken) {
                    break;
                }
                unset($booking['accessToken']);
                out(['ok' => true, 'booking' => $booking]);
            }
            fail('رزروی با این کد پیدا نشد.', 404);
            break;
        case 'my_bookings':
            $user = require_user();
            $list = array_map(function ($booking) {
                unset($booking['accessToken']);
                return $booking;
            }, my_booking_list($user));
            out(['ok' => true, 'bookings' => $list]);
            break;
        case 'my_reviews':
            $user = require_user();
            $list = array_values(array_filter(
                user_reviews(),
                fn ($review) => (string) ($review['userId'] ?? '') === (string) $user['id']
            ));
            out(['ok' => true, 'reviews' => array_reverse($list)]);
            break;
        case 'reviews':
            $villaId = clean_string($_GET['villaId'] ?? '', 40);
            $list = array_values(array_filter(
                user_reviews(),
                fn ($review) => $villaId === '' || (string) ($review['villaId'] ?? '') === $villaId
            ));
            // شناسهٔ نویسنده فقط برای خودِ او برگردانده می‌شود تا صفحهٔ ویلا بتواند
            // نظر قبلی‌اش را تشخیص دهد؛ برای بقیه حذف می‌شود.
            $viewer = current_user();
            $viewerId = $viewer ? (string) ($viewer['id'] ?? '') : '';
            $list = array_map(function ($review) use ($viewerId) {
                if ($viewerId === '' || (string) ($review['userId'] ?? '') !== $viewerId) {
                    unset($review['userId']);
                }
                return $review;
            }, $list);
            out(['ok' => true, 'reviews' => array_reverse($list)]);
            break;
        case 'host_overview':
            $user = require_user();
            out(host_overview($user));
            break;
        case 'host_villa_get':
            $user = require_user();
            out(['ok' => true, 'villa' => host_owned_villa($user, clean_string($_GET['id'] ?? '', 40))]);
            break;
        case 'payment_info':
            // اطلاعات لازم برای پرداخت اجاره به میزبان و کارمزد به سایت.
            $villaId = clean_string($_GET['villaId'] ?? '', 40);
            $settings = content()['settings'] ?? [];
            $hostIban = '';
            $hostName = '';
            foreach (content()['villas'] ?? [] as $villa) {
                if ((string) ($villa['id'] ?? '') !== $villaId) {
                    continue;
                }
                if (!empty($villa['hostId'])) {
                    foreach (users() as $hostUser) {
                        if ((string) ($hostUser['id'] ?? '') === (string) $villa['hostId']) {
                            $hostIban = (string) ($hostUser['iban'] ?? '');
                            $hostName = (string) ($hostUser['name'] ?? '');
                            break;
                        }
                    }
                }
                break;
            }
            // شماره شبای میزبان داده مالی شخصی است و پیش‌تر با هر villaId قابل خواندن بود.
            // اکنون فقط برای مهمان/میزبان یک رزرو واقعی (با کد و توکن) نمایش داده می‌شود.
            $code = clean_string($_GET['code'] ?? '', 40);
            $token = clean_string($_SERVER['HTTP_X_BOOKING_TOKEN'] ?? ($_GET['token'] ?? ''), 80);
            $reveal = false;
            if ($hostIban !== '' && $code !== '') {
                foreach (bookings() as $booking) {
                    if ((string) ($booking['code'] ?? '') !== $code) {
                        continue;
                    }
                    if ((string) ($booking['villaId'] ?? '') !== $villaId) {
                        continue;
                    }
                    $reveal = booking_access_role($booking, $token) !== '';
                    break;
                }
            }
            out([
                'ok' => true,
                'hasHostIban' => $hostIban !== '',
                'hostIban' => $reveal ? $hostIban : '',
                'hostName' => $hostName,
                'platformIban' => (string) ($settings['platformIban'] ?? ''),
                'platformAccountName' => (string) ($settings['platformAccountName'] ?? ''),
                'commissionRate' => PLATFORM_COMMISSION_RATE,
            ]);
            break;
        case 'booking_messages':
            $code = clean_string($_GET['code'] ?? '', 40);
            $token = clean_string($_SERVER['HTTP_X_BOOKING_TOKEN'] ?? ($_GET['token'] ?? ''), 80);
            out(['ok' => true, 'messages' => booking_chat_messages($code, $token), 'role' => booking_chat_role($code, $token)]);
            break;
        case 'quote':
            $villaId = clean_string($_GET['villaId'] ?? '', 40);
            $nights = max(1, min(60, (int) ($_GET['nights'] ?? 0)));
            $checkIn = normalize_date($_GET['checkIn'] ?? '');
            $checkOut = normalize_date($_GET['checkOut'] ?? '');
            $guests = max(0, min(20, (int) ($_GET['guests'] ?? 0)));
            foreach (content()['villas'] ?? [] as $candidate) {
                if ((string) ($candidate['id'] ?? '') === $villaId && (string) ($candidate['status'] ?? 'active') === 'active') {
                    if ($checkIn !== '' && $checkOut !== '' && $checkOut > $checkIn) {
                        out(['ok' => true, 'amount' => booking_amount_range($candidate, $checkIn, $checkOut, $guests)]);
                    }
                    out(['ok' => true, 'amount' => booking_amount($candidate, $nights)]);
                }
            }
            fail('اقامتگاه مورد نظر یافت نشد.', 404);
            break;
        case 'admin_users':
            require_admin(false);
            $rows = [];
            foreach (users() as $u) {
                $rows[] = [
                    'id' => (string) ($u['id'] ?? ''),
                    'name' => (string) ($u['name'] ?? ''),
                    'phone' => (string) ($u['phone'] ?? ''),
                    'host' => !empty($u['host']),
                    'hasPassword' => (string) ($u['password_hash'] ?? '') !== '',
                    'createdAt' => (string) ($u['createdAt'] ?? ''),
                    'favorites' => is_array($u['favorites'] ?? null) ? count($u['favorites']) : 0,
                ];
            }
            out(['ok' => true, 'users' => array_reverse($rows)]);
            break;
        case 'admin_reviews':
            require_admin(false);
            $titles = [];
            foreach (content()['villas'] ?? [] as $villa) {
                $titles[(string) ($villa['id'] ?? '')] = (string) ($villa['name'] ?? '');
            }
            $rows = array_map(function ($review) use ($titles) {
                $review['villaTitle'] = $titles[(string) ($review['villaId'] ?? '')] ?? '';
                return $review;
            }, array_reverse(user_reviews()));
            out(['ok' => true, 'reviews' => $rows]);
            break;
        case 'admin_backups':
            require_admin(false);
            $files = is_dir(BACKUP_DIR) ? (glob(BACKUP_DIR . '/*.json') ?: []) : [];
            $rows = [];
            foreach ($files as $file) {
                $rows[] = [
                    'name' => basename($file),
                    'size' => (int) @filesize($file),
                    'at' => gmdate('c', (int) @filemtime($file)),
                ];
            }
            usort($rows, fn ($a, $b) => strcmp($b['name'], $a['name']));
            out(['ok' => true, 'backups' => array_slice($rows, 0, 100)]);
            break;
        case 'admin_backup_download':
            require_admin(false);
            $file = clean_string($_GET['file'] ?? '', 120);
            if (!preg_match('/^[A-Za-z0-9_-]+-\d{8}-\d{6}-[a-f0-9]{6}\.json$/', $file)) {
                fail('نام فایل معتبر نیست.', 422);
            }
            $path = BACKUP_DIR . '/' . $file;
            if (!is_file($path)) {
                fail('پشتیبان پیدا نشد.', 404);
            }
            header('Content-Type: application/json; charset=utf-8');
            header('Content-Disposition: attachment; filename="' . $file . '"');
            header('Content-Length: ' . (string) filesize($path));
            header('Cache-Control: no-store');
            readfile($path);
            exit;
        case 'admin_audit':
            require_admin(false);
            $path = DATA_DIR . '/audit.log';
            $lines = is_file($path) ? (file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) ?: []) : [];
            $rows = [];
            foreach (array_slice($lines, -200) as $line) {
                $row = json_decode($line, true);
                if (is_array($row)) {
                    $rows[] = $row;
                }
            }
            out(['ok' => true, 'events' => array_reverse($rows)]);
            break;
        case 'admin_logs':
            require_admin(false);
            out(['ok' => true, 'logs' => vj_read_logs(300)]);
            break;
        case 'host_ical':
            $icalUser = require_user();
            out(host_ical_data($icalUser, clean_string($_GET['id'] ?? '', 40)));
            break;
        default:
            fail('درخواست ناشناخته است.', 404);
    }
}

if ($method !== 'POST') {
    fail('متد درخواست مجاز نیست.', 405);
}

// همهٔ درخواست‌های تغییردهنده سریالی اجرا می‌شوند تا read-modify-write داده گم نشود.
acquire_write_lock();

if ($action === 'upload') {
    $uploader = current_user();
    if (!is_admin() && !($uploader && !empty($uploader['host']))) {
        fail('برای بارگذاری تصویر باید میزبان یا مدیر باشید.', 403);
    }
    handle_upload();
}

$in = read_body();

switch ($action) {
    case 'setup':
        handle_setup($in);
        break;

    case 'login':
        handle_login($in);
        break;

    case 'admin_reset':
        handle_admin_reset($in);
        break;

    case 'totp_setup':
        require_admin();
        handle_totp_setup();
        break;

    case 'totp_enable':
        require_admin();
        handle_totp_enable($in);
        break;

    case 'totp_disable':
        require_admin();
        handle_totp_disable($in);
        break;

    case 'logout':
        require_admin();
        owner_mode_detach_session();
        unset($_SESSION['vj_admin'], $_SESSION['vj_user']);
        out(['ok' => true]);
        break;

    case 'admin_owner_mode':
        require_admin();
        $enabled = !empty($in['enabled']);
        owner_mode_set($enabled);
        if ($enabled) {
            $owner = owner_mode_user();
            $_SESSION['vj_uid'] = (string) $owner['id'];
        } else {
            owner_mode_detach_session();
        }
        audit_log('admin_owner_mode', ['enabled' => $enabled]);
        out([
            'ok' => true,
            'enabled' => $enabled,
            'user' => $enabled ? public_user(owner_mode_user()) : null,
        ]);
        break;

    case 'user_register':
        handle_user_register($in);
        break;

    case 'user_login':
        handle_user_login($in);
        break;

    case 'otp_request':
        handle_otp_request($in);
        break;

    case 'otp_verify':
        handle_otp_verify($in);
        break;

    case 'sms_config_save':
        handle_sms_config_save($in);
        break;

    case 'sms_test':
        handle_sms_test($in);
        break;

    case 'user_logout':
        clear_remember_token();
        unset($_SESSION['vj_uid']);
        out(['ok' => true]);
        break;

    case 'profile_save':
        handle_profile_save($in);
        break;

    case 'user_password':
        handle_user_password($in);
        break;

    case 'user_delete':
        handle_user_delete($in);
        break;

    case 'notifications_read':
        $u = require_user();
        notifications_mark_read((string) $u['id']);
        out(['ok' => true]);
        break;
    case 'user_logout_all':
        handle_user_logout_all();
        break;
    case 'admin_logs_clear':
        require_admin();
        @unlink(LOG_DIR . '/error.log');
        audit_log('logs_clear');
        out(['ok' => true]);
        break;

    case 'admin_review_delete':
        require_admin();
        $reviewId = clean_string($in['id'] ?? '', 40);
        $rows = user_reviews();
        $next = array_values(array_filter($rows, fn ($r) => (string) ($r['id'] ?? '') !== $reviewId));
        if (count($next) === count($rows)) {
            fail('نظر پیدا نشد.', 404);
        }
        save_user_reviews($next);
        audit_log('review_delete', ['id' => $reviewId]);
        out(['ok' => true]);
        break;
    case 'booking_refund':
        require_admin();
        handle_booking_refund($in);
        break;
    case 'favorite_toggle':
        handle_favorite_toggle($in);
        break;

    case 'review_add':
        handle_review_add($in);
        break;

    case 'booking_cancel':
        handle_booking_cancel($in);
        break;

    case 'booking_commission_pay':
        handle_booking_commission_pay($in);
        break;

    case 'booking_message':
        handle_booking_message($in);
        break;

    case 'booking_commission_confirm':
        require_admin();
        handle_booking_commission_confirm($in);
        break;

    case 'host_villa_create':
        handle_host_villa_create($in);
        break;

    case 'host_block':
        handle_host_block($in);
        break;

    case 'host_villa_update':
        handle_host_villa_update($in);
        break;

    case 'host_villa_status':
        handle_host_villa_status($in);
        break;

    case 'host_villa_delete':
        handle_host_villa_delete($in);
        break;

    case 'host_rates_save':
        handle_host_rates_save($in);
        break;

    case 'host_ical_save':
        handle_host_ical_save($in);
        break;

    case 'host_ical_sync':
        handle_host_ical_sync($in);
        break;

    case 'host_ical_regenerate':
        handle_host_ical_regenerate($in);
        break;

    case 'host_booking_status':
        handle_host_booking_status($in);
        break;

    case 'change_password':
        require_admin();
        handle_change_password($in);
        break;

    case 'booking':
        handle_new_booking($in);
        break;

    case 'save':
        require_admin();
        handle_save_collection($in);
        break;

    case 'save_site':
        require_admin();
        handle_save_site($in);
        break;

    case 'booking_status':
        require_admin();
        handle_booking_status($in);
        break;

    case 'booking_delete':
        require_admin();
        handle_booking_delete($in);
        break;

    default:
        fail('عملیات ناشناخته است.', 404);
}

/* ------------------------------------------------------------------ */

function handle_setup(array $in): void
{
    require_csrf();
    if (auth_configured()) {
        fail('پنل مدیریت قبلاً راه‌اندازی شده است.', 409);
    }
    if (!setup_allowed()) {
        $marker = setup_marker_paths()[0];
        fail(
            'راه‌اندازی پنل قفل است. یک فایل خالی با نام setup.allow دقیقاً در این مسیر بسازید: ' . $marker
                . ' — بعد دوباره روی دکمه بزنید. این فایل پس از ساخت پنل خودکار حذف می‌شود.',
            403,
            ['setup' => setup_diagnostics()],
        );
    }
    $username = clean_string($in['username'] ?? 'admin', 40);
    if (!preg_match('/^[A-Za-z0-9_.-]{3,40}$/', $username)) {
        fail('نام کاربری باید ۳ تا ۴۰ کاراکتر و شامل حروف لاتین، عدد، نقطه یا خط تیره باشد.');
    }
    $password = (string) ($in['password'] ?? '');
    if (mb_strlen($password) < 8) {
        fail('رمز عبور باید حداقل ۸ کاراکتر باشد.');
    }
    write_json_file(DATA_DIR . '/auth.json', [
        'username' => $username,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
        'authVersion' => 1,
        'createdAt' => gmdate('c'),
        'updatedAt' => gmdate('c'),
    ], false);
    // فایل تأیید دیگر لازم نیست؛ اگر بماند، هر کسی با دسترسی فایل می‌تواند رمز را عوض کند.
    clear_setup_markers();
    audit_log('admin_setup', ['username' => $username]);

    session_regenerate_id(true);
    $_SESSION['vj_admin'] = true;
    $_SESSION['vj_user'] = $username;
    $_SESSION['vj_auth_version'] = 1;

    out(['ok' => true, 'authenticated' => true, 'username' => $username, 'csrf' => csrf_token()]);
}

/**
 * بازیابی رمز مدیر (رمز فراموش‌شده) با همان فایل تأیید setup.allow.
 * رمز جدید و authVersion بالا می‌رود تا همهٔ نشست‌های قبلی باطل شوند.
 */
function handle_admin_reset(array $in): void
{
    require_csrf();
    if (!auth_configured()) {
        fail('پنل هنوز راه‌اندازی نشده است.', 409, ['setupRequired' => true]);
    }
    if (!setup_allowed()) {
        $marker = setup_marker_paths()[0];
        fail(
            'برای بازیابی رمز، یک فایل خالی با نام setup.allow در این مسیر بسازید: ' . $marker
                . ' — بعد دوباره روی دکمه بزنید. فایل پس از بازیابی خودکار حذف می‌شود.',
            403,
            ['setup' => setup_diagnostics()],
        );
    }
    $password = (string) ($in['password'] ?? '');
    if (mb_strlen($password) < 8) {
        fail('رمز عبور باید حداقل ۸ کاراکتر باشد.');
    }

    $auth = auth_record();
    $version = (int) ($auth['authVersion'] ?? 1) + 1;
    $auth['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
    $auth['authVersion'] = $version;
    $auth['updatedAt'] = gmdate('c');
    unset($auth['totpPending'], $auth['totpPendingAt']);
    write_json_file(DATA_DIR . '/auth.json', $auth);
    clear_setup_markers();

    session_regenerate_id(true);
    $_SESSION['vj_admin'] = true;
    $_SESSION['vj_user'] = (string) ($auth['username'] ?? 'admin');
    $_SESSION['vj_auth_version'] = $version;
    audit_log('admin_password_reset', ['username' => $_SESSION['vj_user']]);

    out(['ok' => true, 'authenticated' => true, 'username' => $_SESSION['vj_user'], 'csrf' => csrf_token()]);
}

function handle_login(array $in): void
{
    if (!auth_configured()) {
        fail('پنل هنوز راه‌اندازی نشده است.', 409, ['setupRequired' => true]);
    }
    throttle_check();

    $username = clean_string($in['username'] ?? '', 40);
    $password = (string) ($in['password'] ?? '');
    $auth = auth_record();

    $ok = $username === (string) ($auth['username'] ?? '')
        && password_verify($password, (string) ($auth['password_hash'] ?? ''));

    if (!$ok) {
        throttle_mark(false);
        fail('نام کاربری یا رمز عبور اشتباه است.', 401);
    }

    // ورود دومرحله‌ای: اگر فعال باشد، کد ۶ رقمی یا کد بازیابی الزامی است.
    if (!empty($auth['totp_secret'])) {
        $code = clean_string($in['code'] ?? '', 20);
        if ($code === '') {
            fail('کد ورود دومرحله‌ای را وارد کنید.', 401, ['totpRequired' => true]);
        }
        $recoveryUsed = null;
        if (!totp_verify((string) $auth['totp_secret'], $code)) {
            $hashes = is_array($auth['recovery_hashes'] ?? null) ? $auth['recovery_hashes'] : [];
            $recoveryUsed = totp_recovery_match($hashes, $code);
            if ($recoveryUsed === null) {
                throttle_mark(false);
                audit_log('admin_login_2fa_failed', ['username' => $username]);
                fail('کد ورود دومرحله‌ای نادرست است.', 401, ['totpRequired' => true]);
            }
            array_splice($auth['recovery_hashes'], $recoveryUsed, 1);
            $auth['updatedAt'] = gmdate('c');
            write_json_file(DATA_DIR . '/auth.json', $auth);
            audit_log('admin_recovery_code_used', ['remaining' => count($auth['recovery_hashes'])]);
        }
    }

    session_regenerate_id(true);
    $_SESSION['vj_admin'] = true;
    $_SESSION['vj_user'] = $username;
    $_SESSION['vj_auth_version'] = (int) ($auth['authVersion'] ?? 1);
    throttle_mark(true);
    audit_log('admin_login', ['username' => $username]);

    out(['ok' => true, 'authenticated' => true, 'username' => $username, 'csrf' => csrf_token()]);
}

function handle_totp_setup(): void
{
    $auth = auth_record();
    if (!empty($auth['totp_secret'])) {
        fail('ورود دومرحله‌ای از قبل فعال است.', 409);
    }
    $secret = totp_new_secret();
    $auth['totpPending'] = $secret;
    $auth['totpPendingAt'] = gmdate('c');
    $auth['updatedAt'] = gmdate('c');
    write_json_file(DATA_DIR . '/auth.json', $auth, true);
    audit_log('admin_totp_setup');
    out([
        'ok' => true,
        'secret' => $secret,
        'uri' => totp_uri($secret, (string) ($auth['username'] ?? 'admin')),
        'digits' => 6,
        'period' => 30,
    ]);
}

function handle_totp_enable(array $in): void
{
    $code = (string) ($in['code'] ?? '');
    $auth = auth_record();
    if (!empty($auth['totp_secret'])) {
        fail('ورود دومرحله‌ای از قبل فعال است.', 409);
    }
    $pending = (string) ($auth['totpPending'] ?? '');
    if ($pending === '') {
        fail('ابتدا کلید ورود دومرحله‌ای را بسازید.', 409);
    }
    $startedAt = (int) strtotime((string) ($auth['totpPendingAt'] ?? ''));
    if ($startedAt > 0 && time() - $startedAt > 1800) {
        fail('مهلت راه‌اندازی تمام شده است؛ دوباره شروع کنید.', 409);
    }
    if (!totp_verify($pending, $code)) {
        fail('کد ۶ رقمی درست نیست. ساعت گوشی را بررسی کنید و دوباره تلاش کنید.', 422);
    }

    $codes = [];
    $hashes = [];
    for ($i = 0; $i < 8; $i++) {
        $raw = strtoupper(bin2hex(random_bytes(4)));
        $pretty = substr($raw, 0, 4) . '-' . substr($raw, 4, 4);
        $codes[] = $pretty;
        $hashes[] = password_hash(str_replace('-', '', $pretty), PASSWORD_DEFAULT);
    }

    $auth['totp_secret'] = $pending;
    $auth['recovery_hashes'] = $hashes;
    $auth['totpEnabledAt'] = gmdate('c');
    $auth['updatedAt'] = gmdate('c');
    // نشست‌های قبلی باطل می‌شوند تا فقط نشست فعلی (که 2FA را تأیید کرده) معتبر بماند.
    $auth['authVersion'] = (int) ($auth['authVersion'] ?? 1) + 1;
    unset($auth['totpPending'], $auth['totpPendingAt']);
    write_json_file(DATA_DIR . '/auth.json', $auth, true);
    $_SESSION['vj_auth_version'] = (int) $auth['authVersion'];
    audit_log('admin_totp_enabled');

    out(['ok' => true, 'enabled' => true, 'recoveryCodes' => $codes]);
}

function handle_totp_disable(array $in): void
{
    $auth = auth_record();
    if (empty($auth['totp_secret'])) {
        fail('ورود دومرحله‌ای فعال نیست.', 409);
    }
    if (!password_verify((string) ($in['password'] ?? ''), (string) ($auth['password_hash'] ?? ''))) {
        fail('رمز عبور درست نیست.', 422);
    }
    $code = (string) ($in['code'] ?? '');
    $recoveryUsed = null;
    $valid = totp_verify((string) $auth['totp_secret'], $code);
    if (!$valid) {
        $hashes = is_array($auth['recovery_hashes'] ?? null) ? $auth['recovery_hashes'] : [];
        $recoveryUsed = totp_recovery_match($hashes, $code);
        $valid = $recoveryUsed !== null;
    }
    if (!$valid) {
        fail('کد ورود دومرحله‌ای یا کد بازیابی درست نیست.', 422);
    }

    unset($auth['totp_secret'], $auth['recovery_hashes'], $auth['totpEnabledAt'], $auth['totpPending'], $auth['totpPendingAt']);
    $auth['updatedAt'] = gmdate('c');
    // سایر نشست‌ها با تغییر تنظیمات امنیتی باطل می‌شوند.
    $auth['authVersion'] = (int) ($auth['authVersion'] ?? 1) + 1;
    write_json_file(DATA_DIR . '/auth.json', $auth, true);
    $_SESSION['vj_auth_version'] = (int) $auth['authVersion'];
    audit_log('admin_totp_disabled');

    out(['ok' => true, 'enabled' => false]);
}

function handle_change_password(array $in): void
{
    $current = (string) ($in['current'] ?? '');
    $next = (string) ($in['password'] ?? '');
    $auth = auth_record();

    if (!password_verify($current, (string) ($auth['password_hash'] ?? ''))) {
        fail('رمز عبور فعلی درست نیست.', 422);
    }
    if (mb_strlen($next) < 8) {
        fail('رمز عبور جدید باید حداقل ۸ کاراکتر باشد.');
    }
    $auth['password_hash'] = password_hash($next, PASSWORD_DEFAULT);
    $auth['authVersion'] = (int) ($auth['authVersion'] ?? 1) + 1;
    $auth['updatedAt'] = gmdate('c');
    write_json_file(DATA_DIR . '/auth.json', $auth, true);
    // نشست فعلی معتبر می‌ماند؛ بقیهٔ نشست‌ها با نسخهٔ قدیمی باطل می‌شوند.
    $_SESSION['vj_auth_version'] = (int) $auth['authVersion'];
    audit_log('admin_password_change');
    out(['ok' => true]);
}

/**
 * ضدّ سوءاستفاده در ثبت رزرو: هر شماره حداکثر دو درخواست در انتظار و هر اتصال
 * حداکثر ۶ درخواست در ساعت. بدون این محدودیت، یک اسکریپت می‌توانست تقویم همهٔ
 * اقامتگاه‌ها را با درخواست‌های تأییدنشده قفل کند.
 */
function action_rate_guard(string $bucket, int $max, int $window): void
{
    $now = time();
    $path = DATA_DIR . '/rate-' . preg_replace('/[^a-z0-9_-]/', '', $bucket) . '.json';
    $all = read_json_file($path, []);
    $all = is_array($all) ? $all : [];
    $ip = client_ip();
    $marks = array_values(array_filter(
        (array) ($all[$ip] ?? []),
        fn ($time) => (int) $time > $now - $window,
    ));
    if (count($marks) >= $max) {
        fail('تلاش‌های شما زیاد بوده است؛ کمی بعد دوباره امتحان کنید.', 429);
    }
    $marks[] = $now;
    $all[$ip] = $marks;
    write_json_file($path, $all, false);
}

function handle_booking_refund(array $in): void
{
    $code = clean_string($in['code'] ?? '', 40);
    $amount = (int) ($in['amount'] ?? 0);
    $note = clean_string($in['note'] ?? '', 300);
    $list = bookings();
    $found = false;
    foreach ($list as &$booking) {
        if ((string) ($booking['code'] ?? '') !== $code) {
            continue;
        }
        $booking['refundSettledAmount'] = max(0, $amount);
        $booking['refundSettledAt'] = gmdate('c');
        $booking['refundNote'] = $note;
        $booking['updatedAt'] = gmdate('c');
        $found = true;
        break;
    }
    unset($booking);
    if (!$found) {
        fail('رزرو پیدا نشد.', 404);
    }
    save_bookings($list);
    audit_log('booking_refund', ['code' => $code, 'amount' => $amount]);
    out(['ok' => true]);
}

function booking_rate_guard(string $phone): void
{
    $now = time();
    $path = DATA_DIR . '/booking-rate.json';

    $pendingSamePhone = 0;
    foreach (bookings() as $row) {
        if ((string) ($row['phone'] ?? '') === $phone && (string) ($row['status'] ?? '') === 'pending') {
            $pendingSamePhone++;
        }
    }
    if ($pendingSamePhone >= 2) {
        fail('برای این شماره دو درخواست در انتظار تأیید وجود دارد؛ تا تعیین وضعیت آن‌ها درخواست جدید ثبت نکنید.', 429);
    }

    $all = read_json_file($path, []);
    $all = is_array($all) ? $all : [];
    $ip = client_ip();
    $marks = array_values(array_filter(
        (array) ($all[$ip] ?? []),
        fn ($time) => (int) $time > $now - 3600,
    ));
    if (count($marks) >= 6) {
        fail('تعداد درخواست‌های رزرو از این اتصال زیاد بوده است؛ یک ساعت دیگر دوباره تلاش کنید.', 429);
    }
    $marks[] = $now;
    $all[$ip] = $marks;
    foreach ($all as $key => $list) {
        if (!is_array($list) || !$list) {
            unset($all[$key]);
        }
    }
    write_json_file($path, $all, false);
}

function handle_new_booking(array $in): void
{
    require_csrf();

    $villaId = clean_string($in['villaId'] ?? '', 40);
    $content = content();
    $villa = null;
    foreach ($content['villas'] as $candidate) {
        if ((string) ($candidate['id'] ?? '') === $villaId) {
            $villa = $candidate;
            break;
        }
    }
    if (!$villa || (string) ($villa['status'] ?? 'active') !== 'active') {
        fail('اقامتگاه مورد نظر یافت نشد.', 404);
    }

    // ورودی می‌تواند ISO کامل باشد؛ فقط بخش تاریخ (به وقت محلی کاربر) استفاده می‌شود.
    $checkIn = normalize_date($in['checkIn'] ?? '');
    $checkOut = normalize_date($in['checkOut'] ?? '');
    $dateOk = $checkIn !== '' && $checkOut !== ''
        && preg_match('/^\d{4}-\d{2}-\d{2}$/', $checkIn)
        && preg_match('/^\d{4}-\d{2}-\d{2}$/', $checkOut)
        && checkdate((int) substr($checkIn, 5, 2), (int) substr($checkIn, 8, 2), (int) substr($checkIn, 0, 4))
        && checkdate((int) substr($checkOut, 5, 2), (int) substr($checkOut, 8, 2), (int) substr($checkOut, 0, 4));
    if (!$dateOk || $checkOut <= $checkIn) {
        fail('تاریخ ورود و خروج معتبر نیست.');
    }
    if ($checkIn < today_tehran()) {
        fail('تاریخ ورود نمی‌تواند در گذشته باشد.');
    }
    $nights = (int) round((strtotime($checkOut) - strtotime($checkIn)) / 86400);
    if ($nights < 1 || $nights > 60) {
        fail('مدت اقامت باید بین ۱ تا ۶۰ شب باشد.');
    }

    $minNights = (int) ($villa['minNights'] ?? 0);
    if ($minNights > 1 && $nights < $minNights) {
        fail('حداقل مدت اقامت در این اقامتگاه ' . $minNights . ' شب است.');
    }

    $blocked = array_flip(blocked_dates($villaId));
    $utc = new DateTimeZone('UTC');
    for ($day = new DateTimeImmutable($checkIn, $utc); $day < new DateTimeImmutable($checkOut, $utc); $day = $day->modify('+1 day')) {
        if (isset($blocked[$day->format('Y-m-d')])) {
            fail('بخشی از این بازه قبلاً رزرو یا مسدود شده است؛ تاریخ دیگری انتخاب کنید.', 409);
        }
    }

    // درخواست‌های در انتظار هم بازه را موقتاً نگه می‌دارند تا دو مهمان همزمان ثبت نکنند.
    foreach (bookings() as $other) {
        if ((string) ($other['villaId'] ?? '') !== $villaId) {
            continue;
        }
        if (!in_array((string) ($other['status'] ?? 'pending'), ['pending', 'confirmed'], true)) {
            continue;
        }
        if ($checkIn < (string) ($other['checkOut'] ?? '') && (string) ($other['checkIn'] ?? '') < $checkOut) {
            fail('برای این تاریخ‌ها درخواست دیگری در حال بررسی است؛ تاریخ دیگری انتخاب کنید.', 409);
        }
    }

    $guests = (int) ($in['guests'] ?? 0);
    $capacity = (int) ($villa['capacity'] ?? 0);
    if ($guests < 1) {
        $guests = 1;
    }
    // اگر میزبان برای نفر اضافه نرخ گذاشته باشد، تا ۴ نفر بیشتر از ظرفیت هم پذیرفته می‌شود.
    $extraGuestRate = max(0, (int) ($villa['extraGuestPrice'] ?? 0));
    if ($capacity > 0) {
        $maxGuests = $capacity + ($extraGuestRate > 0 ? 4 : 0);
        if ($guests > $maxGuests) {
            $guests = $maxGuests;
        }
    }

    $name = clean_string($in['name'] ?? '', 80);
    if (mb_strlen($name) < 3) {
        fail('نام مهمان اصلی را کامل وارد کنید.');
    }
    $phone = normalize_phone($in['phone'] ?? '');
    if (!preg_match('/^09\d{9}$/', $phone)) {
        fail('شماره موبایل معتبر نیست.');
    }
    booking_rate_guard($phone);
    // دو روش پرداخت اجاره: واریز به شبای میزبان یا پرداخت در محل.
    // کارمزد ۷٪ سایت جدا از اجاره است و مهمان آن را بعد از تأیید میزبان می‌پردازد.
    $payment = ($in['payment'] ?? '') === 'transfer' ? 'transfer' : 'onsite';
    $note = clean_string($in['note'] ?? '', 400);
    $amount = booking_amount_range($villa, $checkIn, $checkOut, $guests);
    $total = $amount['total'];

    $hostName = '';
    $hostIban = '';
    if (!empty($villa['hostId'])) {
        foreach (users() as $hostUser) {
            if ((string) ($hostUser['id'] ?? '') === (string) $villa['hostId']) {
                $hostName = (string) ($hostUser['name'] ?? '');
                $hostIban = (string) ($hostUser['iban'] ?? '');
                break;
            }
        }
    }
    if ($payment === 'transfer' && $hostIban === '') {
        fail('میزبان هنوز شماره شبا ثبت نکرده است؛ لطفاً روش «پرداخت در محل» را انتخاب کنید.', 422);
    }

    // قفل فایل هنگام خواندن و نوشتن تا دو رزرو هم‌زمان روی هم ننویسند.
    $lock = @fopen(DATA_DIR . '/bookings.lock', 'c');
    if ($lock) {
        @flock($lock, LOCK_EX);
    }

    $list = bookings();
    $codes = [];
    foreach ($list as $b) {
        $codes[(string) ($b['code'] ?? '')] = true;
    }
    do {
        $code = 'VJ-' . strtoupper(bin2hex(random_bytes(4)));
    } while (isset($codes[$code]));

    $user = current_user();

    $accessToken = bin2hex(random_bytes(16));
    $isInstant = !empty($villa['instantBooking']);
    $booking = [
        'code' => $code,
        'accessToken' => $accessToken,
        'userId' => $user ? (string) ($user['id'] ?? '') : '',
        'villaId' => (string) $villa['id'],
        'villaTitle' => (string) ($villa['name'] ?? ''),
        'city' => (string) ($villa['city'] ?? ''),
        'image' => is_array($villa['images'] ?? null) ? (string) ($villa['images'][0] ?? '') : '',
        'checkIn' => $checkIn,
        'checkOut' => $checkOut,
        'nights' => $nights,
        'guests' => $guests,
        'extraGuestFee' => (int) ($amount['extraGuest'] ?? 0),
        'extraGuests' => (int) ($amount['extraGuests'] ?? 0),
        'nightly' => $amount['perNight'],
        'fee' => 0,
        'rent' => $amount['rent'],
        'commission' => $amount['commission'],
        'commissionRate' => PLATFORM_COMMISSION_RATE,
        'commissionStatus' => 'unpaid',
        'total' => $total,
        'cancellationPolicy' => cancellation_policy_key($villa),
        'hostName' => $hostName,
        'hostIban' => $hostIban,
        'name' => $name,
        'phone' => $phone,
        'note' => $note,
        'payment' => $payment,
        // رزرو فوری بدون نیاز به تأیید میزبان مستقیماً تأیید می‌شود.
        'status' => $isInstant ? 'confirmed' : 'pending',
        'createdAt' => gmdate('c'),
    ];

    $list[] = $booking;
    save_bookings($list);

    if (!empty($villa['hostId'])) {
        notify_user(
            (string) $villa['hostId'],
            $isInstant ? 'رزرو فوری جدید' : 'درخواست رزرو جدید',
            $name . ' برای «' . (string) ($villa['name'] ?? '') . '» از ' . $checkIn . ' تا ' . $checkOut
                . ($isInstant ? ' رزرو فوری ثبت کرد.' : ' درخواست ثبت کرد.'),
            '/host?booking=' . rawurlencode($code),
        );
    }
    if ((string) ($booking['userId'] ?? '') !== '') {
        notify_user(
            (string) $booking['userId'],
            $isInstant ? 'رزرو شما تأیید شد' : 'درخواست رزرو ثبت شد',
            'رزرو ' . $code . ' برای «' . (string) ($villa['name'] ?? '') . '» ثبت شد'
                . ($isInstant ? ' و به‌دلیل رزرو فوری همین حالا تأیید است.' : ' و در انتظار تأیید میزبان است.'),
            '/booking/' . rawurlencode($code),
        );
    }

    if ($lock) {
        @flock($lock, LOCK_UN);
        @fclose($lock);
    }

    out(['ok' => true, 'code' => $code, 'token' => $accessToken, 'booking' => $booking]);
}

function handle_save_collection(array $in): void
{
    $key = clean_string($in['key'] ?? '', 40);
    $items = $in['items'] ?? null;
    $assocKeys = ['amenities', 'platform'];
    $allowed = ['villas', 'reviews', 'destinations', 'articles', 'amenities', 'cities', 'quickSearches', 'regions', 'lmdCities', 'platform'];

    if (!in_array($key, $allowed, true)) {
        fail('مجموعهٔ داده ناشناخته است.', 422);
    }
    if (!is_array($items)) {
        fail('دادهٔ ارسالی برای این مجموعه معتبر نیست.', 422);
    }
    if (!in_array($key, $assocKeys, true) && !json_list($items)) {
        fail('این مجموعه باید به‌صورت لیست ارسال شود.', 422);
    }
    if (count($items) > 2000) {
        fail('تعداد آیتم‌ها بیش از حد مجاز است.', 422);
    }

    if ($key === 'villas') {
        $ids = [];
        foreach ($items as $index => $item) {
            if (!is_array($item)) {
                fail('اطلاعات ویلا شماره ' . ($index + 1) . ' معتبر نیست.', 422);
            }
            $id = clean_string($item['id'] ?? '', 40);
            $name = clean_string($item['name'] ?? '', 120);
            if ($id === '' || $name === '') {
                fail('هر ویلا باید شناسه و نام داشته باشد.', 422);
            }
            if (isset($ids[$id])) {
                fail('شناسهٔ ویلا تکراری است: ' . $id, 422);
            }
            $ids[$id] = true;
        }
    }

    $content = content();
    $content[$key] = $items;
    $content['updatedAt'] = gmdate('c');
    write_json_file(DATA_DIR . '/content.json', $content);
    cleanup_orphan_uploads();
    audit_log('save_collection', ['key' => $key, 'count' => count($items)]);

    out(['ok' => true, 'key' => $key, 'count' => count($items), 'savedAt' => $content['updatedAt']]);
}

function handle_save_site(array $in): void
{
    $content = content();
    $saved = [];

    if (array_key_exists('texts', $in)) {
        if (!is_array($in['texts'])) {
            fail('متن‌های سایت معتبر نیستند.', 422);
        }
        $content['texts'] = $in['texts'];
        $saved[] = 'texts';
    }

    if (array_key_exists('settings', $in)) {
        if (!is_array($in['settings'])) {
            fail('تنظیمات سایت معتبر نیستند.', 422);
        }
        $settings = $in['settings'];
        foreach (['siteName', 'logo', 'phone', 'phoneHref', 'email', 'address', 'instagram', 'telegram', 'aparat', 'whatsapp', 'metaTitle', 'metaDescription', 'baseUrl', 'platformIban', 'platformAccountName'] as $field) {
            if (isset($settings[$field]) && !is_string($settings[$field])) {
                fail('مقدار «' . $field . '» باید متنی باشد.', 422);
            }
        }
        if (isset($settings['colors']) && is_array($settings['colors'])) {
            foreach ($settings['colors'] as $name => $color) {
                if (!is_string($color) || !preg_match('/^#[0-9a-fA-F]{6}$/', $color)) {
                    unset($settings['colors'][$name]);
                }
            }
        }
        if (isset($settings['baseUrl']) && !preg_match('#^https?://[^/]+$#', rtrim((string) $settings['baseUrl'], '/'))) {
            fail('آدرس دامنه باید به شکل https://example.com باشد.', 422);
        }
        if (isset($settings['platformIban'])) {
            $iban = strtoupper(preg_replace('/\s+/', '', (string) $settings['platformIban']));
            if ($iban !== '' && !preg_match('/^IR\d{24}$/', $iban)) {
                fail('شماره شبا سایت باید با IR شروع شود و ۲۴ رقم داشته باشد.', 422);
            }
            $settings['platformIban'] = $iban;
        }
        // لینک تماس با ارقام فارسی/فاصله/خط تیره هم درست ساخته شود.
        if (isset($settings['phoneHref']) && is_string($settings['phoneHref'])) {
            $settings['phoneHref'] = normalize_tel_href($settings['phoneHref']);
        }
        $content['settings'] = $settings;
        $saved[] = 'settings';
    }

    if (!$saved) {
        fail('داده‌ای برای ذخیره ارسال نشده است.', 422);
    }

    $content['updatedAt'] = gmdate('c');
    write_json_file(DATA_DIR . '/content.json', $content);
    cleanup_orphan_uploads();
    audit_log('save_site', ['parts' => $saved]);
    out(['ok' => true, 'saved' => $saved, 'savedAt' => $content['updatedAt'], 'content' => content()]);
}

function handle_booking_status(array $in): void
{
    $code = clean_string($in['code'] ?? '', 40);
    $status = clean_string($in['status'] ?? '', 20);
    if (!in_array($status, ['pending', 'confirmed', 'cancelled'], true)) {
        fail('وضعیت رزرو معتبر نیست.', 422);
    }
    $list = bookings();
    $found = false;
    foreach ($list as &$booking) {
        if ((string) ($booking['code'] ?? '') === $code) {
            // تأیید رزرو نباید با رزرو تأییدشدهٔ دیگری در همان اقامتگاه تداخل داشته باشد.
            if ($status === 'confirmed') {
                $from = (string) ($booking['checkIn'] ?? '');
                $until = (string) ($booking['checkOut'] ?? '');
                foreach ($list as $other) {
                    if ((string) ($other['code'] ?? '') === $code) {
                        continue;
                    }
                    if ((string) ($other['status'] ?? 'pending') !== 'confirmed') {
                        continue;
                    }
                    if ((string) ($other['villaId'] ?? '') !== (string) ($booking['villaId'] ?? '')) {
                        continue;
                    }
                    if ($from < (string) ($other['checkOut'] ?? '') && (string) ($other['checkIn'] ?? '') < $until) {
                        fail('این تاریخ‌ها با یک رزرو تأییدشدهٔ دیگر تداخل دارند.', 409);
                    }
                }
            }
            $booking['status'] = $status;
            $booking['updatedAt'] = gmdate('c');
            $found = true;
            break;
        }
    }
    unset($booking);
    if (!$found) {
        fail('رزرو یافت نشد.', 404);
    }
    save_bookings($list);
    foreach ($list as $row) {
        if ((string) ($row['code'] ?? '') === $code && (string) ($row['userId'] ?? '') !== '') {
            $labels = ['pending' => 'در انتظار تأیید', 'confirmed' => 'تأیید شد', 'cancelled' => 'لغو شد'];
            notify_user(
                (string) $row['userId'],
                'وضعیت رزرو ' . $code . ' تغییر کرد',
                'وضعیت جدید: ' . ($labels[$status] ?? $status),
                '/booking/' . rawurlencode($code),
            );
            break;
        }
    }
    audit_log('booking_status', ['code' => $code, 'status' => $status]);
    out(['ok' => true]);
}

function handle_booking_delete(array $in): void
{
    $code = clean_string($in['code'] ?? '', 40);
    $list = bookings();
    $next = array_values(array_filter($list, fn ($b) => (string) ($b['code'] ?? '') !== $code));
    if (count($next) === count($list)) {
        fail('رزرو یافت نشد.', 404);
    }
    save_bookings($next);
    audit_log('booking_delete', ['code' => $code]);
    out(['ok' => true]);
}

function handle_upload(): void
{
    if (!is_admin()) {
        require_csrf();
        // آپلود فقط برای کاربر واردشده؛ پیش‌تر هر بازدیدکننده‌ای با یک نشست خالی
        // می‌توانست تا سقف ۸۰۰ تصویر ۶ مگابایتی روی هاست ذخیره کند.
        $uploader = require_user();
        // سقف ۴۰ تصویر در ساعت برای هر حساب تا دیسک هاست پر نشود.
        $stampFile = DATA_DIR . '/uploads.json';
        $stamps = read_json_file($stampFile, []);
        $stamps = is_array($stamps) ? $stamps : [];
        $uid = (string) ($uploader['id'] ?? '');
        $now = time();
        $marks = array_values(array_filter(
            (array) ($stamps[$uid] ?? []),
            fn ($time) => (int) $time > $now - 3600,
        ));
        if (count($marks) >= 40) {
            fail('تعداد بارگذاری تصویر در یک ساعت بیش از حد مجاز است؛ کمی بعد دوباره تلاش کنید.', 429);
        }
        $marks[] = $now;
        $stamps[$uid] = $marks;
        write_json_file($stampFile, $stamps, false);
    }
    if (!isset($_FILES['file'])) {
        fail('فایلی ارسال نشده است.', 422);
    }
    $file = $_FILES['file'];
    if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
        fail('آپلود فایل ناموفق بود.', 422);
    }
    if ((int) $file['size'] > MAX_UPLOAD_BYTES) {
        fail('حجم تصویر باید کمتر از ۶ مگابایت باشد.', 413);
    }

    $info = @getimagesize($file['tmp_name']);
    $mime = is_array($info) ? ($info['mime'] ?? '') : '';
    $allowed = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif'];
    if (!isset($allowed[$mime])) {
        fail('فقط تصویر JPG، PNG، WEBP یا GIF مجاز است.', 422);
    }
    $width = (int) ($info[0] ?? 0);
    $height = (int) ($info[1] ?? 0);
    if ($width < 100 || $height < 100 || $width > 8000 || $height > 8000) {
        fail('ابعاد تصویر باید بین ۱۰۰ و ۸۰۰۰ پیکسل باشد.', 422);
    }

    if (!is_dir(UPLOAD_DIR) && !mkdir(UPLOAD_DIR, 0775, true) && !is_dir(UPLOAD_DIR)) {
        fail('پوشهٔ uploads قابل نوشتن نیست.', 500);
    }

    // لایهٔ دوم دفاعی: اجرای اسکریپت و لیست‌شدن پوشه در آپلودها ممنوع شود.
    $guard = UPLOAD_DIR . '/.htaccess';
    $guardBody = "Options -Indexes\n<FilesMatch \"^\\.\">\n  <IfModule mod_authz_core.c>\n    Require all denied\n  </IfModule>\n  <IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n  </IfModule>\n</FilesMatch>\n" .
        "<FilesMatch \"\\.(php|phtml|phar|php[0-9])$\">\n" .
        "  <IfModule mod_authz_core.c>\n    Require all denied\n  </IfModule>\n" .
        "  <IfModule !mod_authz_core.c>\n    Order allow,deny\n    Deny from all\n  </IfModule>\n" .
        "</FilesMatch>\nRemoveHandler .php .phtml .phar\nRemoveType .php .phtml .phar\n";
    if (@file_get_contents($guard) !== $guardBody) {
        @file_put_contents($guard, $guardBody);
    }

    // سقف ساده برای جلوگیری از پر شدن بی‌رویهٔ فضای هاست با آپلودهای تکراری.
    $existing = glob(UPLOAD_DIR . '/villa-*') ?: [];
    if (count($existing) >= 800) {
        fail('ظرفیت ذخیرهٔ تصاویر پر شده است؛ برای بارگذاری تصویر جدید با پشتیبانی تماس بگیرید.', 507);
    }

    $name = 'villa-' . gmdate('Ymd') . '-' . bin2hex(random_bytes(5)) . '.' . $allowed[$mime];
    $target = UPLOAD_DIR . '/' . $name;
    if (!move_uploaded_file($file['tmp_name'], $target)) {
        fail('ذخیرهٔ تصویر روی سرور ممکن نشد.', 500);
    }
    @chmod($target, 0644);

    // فایل‌های سبک‌تر WebP برای همهٔ تصاویر جدید (اگر GD/WebP فعال باشد).
    if ($mime !== 'image/gif') {
        $webpName = preg_replace('/\.[a-z]+$/', '.webp', $name) ?: ($name . '.webp');
        if (image_to_webp($target, UPLOAD_DIR . '/' . $webpName)) {
            @unlink($target);
            $name = $webpName;
        }
    }

    out(['ok' => true, 'url' => UPLOAD_URL . '/' . $name]);
}
