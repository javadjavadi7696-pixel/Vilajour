<?php
declare(strict_types=1);

/**
 * متای سمت سرور برای صفحات عمومی SPA (about، faq، search و ...).
 * کرالرها و پیش‌نمایش شبکه‌های اجتماعی بدون اجرای JS هم عنوان و توضیح درست می‌گیرند.
 */
require __DIR__ . '/lib.php';

$content = content();
$settings = is_array($content['settings'] ?? null) ? $content['settings'] : [];
$SITE = site_base_url($settings);
$siteName = (string) ($settings['siteName'] ?? 'ویلاجور');

$page = preg_replace('/[^a-z]/', '', (string) ($_GET['p'] ?? ''));
$city = clean_string($_GET['city'] ?? '', 60);
$slug = clean_string($_GET['slug'] ?? '', 120);

// نامک مقاله‌های داخل متن مجله (هم‌خوان با src/data/magazine.ts). مقالهٔ تازه‌ای که
// در پنل اضافه شود با شمارهٔ ترتیبش نشانی می‌گیرد و همین‌جا هم پشتیبانی می‌شود.
$articleSlugs = [
    'kerman-paeiz' => [
        'title' => 'کرمان در پاییز؛ از حیاط خانه‌های قدیمی تا شب‌های لوت',
        'description' => 'راهنمای سه‌روزهٔ کرمان در پاییز؛ بازار، خانه‌های قاجاری، باغ شاهزاده و شب کویر لوت.',
    ],
    'shomal-memari' => [
        'title' => 'طبیعت شمال و رازهای معماری مدرن پایتخت',
        'description' => 'نگاهی به معماری خانه‌های شمال و ساختمان‌های تهران؛ چطور اقامتگاه هماهنگ با اقلیم انتخاب کنیم.',
    ],
    'kolbe-jangali' => [
        'title' => 'راهنمای انتخاب کلبه جنگلی برای آخر هفته',
        'description' => 'چند نکتهٔ ساده برای انتخاب کلبهٔ جنگلی: فاصله از جاده، گرمایش، آب گرم و انتظار واقعی از دو شب آرامش.',
    ],
];
$allArticles = is_array($content['articles'] ?? null) ? array_values($content['articles']) : [];
$article = null;
if ($page === 'magazine' && $slug !== '') {
    if (isset($articleSlugs[$slug])) {
        $article = $articleSlugs[$slug] + ['image' => '/img/v6.jpg', 'author' => '', 'tag' => 'مجله'];
        foreach ($allArticles as $row) {
            if (trim((string) ($row['title'] ?? '')) === $article['title']) {
                $article['image'] = (string) ($row['image'] ?? $article['image']);
                $article['author'] = (string) ($row['author'] ?? '');
                $article['tag'] = (string) ($row['tag'] ?? $article['tag']);
                break;
            }
        }
    } elseif (ctype_digit($slug) && isset($allArticles[(int) $slug])) {
        $row = $allArticles[(int) $slug];
        $article = [
            'title' => (string) ($row['title'] ?? 'مقاله'),
            'description' => 'مقالهٔ «' . (string) ($row['title'] ?? '') . '» در مجلهٔ ویلاجور.',
            'image' => (string) ($row['image'] ?? '/img/v6.jpg'),
            'author' => (string) ($row['author'] ?? ''),
            'tag' => (string) ($row['tag'] ?? 'مجله'),
        ];
    }
    if ($article === null) {
        http_response_code(404);
        readfile(SITE_DIR . '/index.html');
        exit;
    }
}

$pages = [
    'about' => ['درباره ما', 'داستان ویلاجور، تیم و اهداف ما برای ساده‌تر کردن اجارهٔ ویلا و اقامتگاه.'],
    'faq' => ['سوالات متداول', 'پاسخ پرتکرارترین پرسش‌های مهمانان و میزبانان ویلاجور.'],
    'guide' => ['راهنمای رزرو و میزبانی', 'آموزش کامل رزرو، پرداخت و مدیریت اقامتگاه در ویلاجور.'],
    'guarantee' => ['ضمانت تحویل', 'تضمین تحویل اقامتگاه مطابق اطلاعات ثبت‌شده و بازگشت وجه در صورت تخلف.'],
    'rules' => ['قوانین و مقررات', 'شرایط استفاده، رزرو و لغو رزرو در ویلاجور.'],
    'support' => ['پشتیبانی', 'پشتیبانی ویلاجور برای رزرو، پرداخت و اقامت؛ پاسخ سریع به پرسش‌ها و پیگیری مشکلات.'],
    'host' => ['میزبان شوید', 'اقامتگاه خود را رایگان در ویلاجور ثبت کنید؛ از ثبت تا انتشار و دریافت رزرو، تیم ویلاجور همراه شماست.'],
    'app' => ['نصب اپلیکیشن', 'اپلیکیشن ویلاجور را نصب کنید و اقامتگاه‌های سراسر ایران را از موبایل رزرو کنید.'],
    'search' => ['جست‌وجوی اقامتگاه', 'جست‌وجوی ویلا، کلبه و سوئیت در سراسر ایران بر اساس شهر، تاریخ، تعداد مهمان و امکانات.'],
    'reviews' => ['نظرات من', 'نظرات و امتیازهایی که برای اقامتگاه‌های ویلاجور ثبت کرده‌اید.'],
    'magazine' => ['مجله', 'مقاله‌های ویلاجور دربارهٔ سفر، اقامتگاه و انتخاب ویلا و کلبه در ایران.'],
    'privacy' => ['حریم خصوصی', 'چه اطلاعاتی در ویلاجور ذخیره می‌شود، چرا و چگونه از آن محافظت می‌کنیم.'],
];

if (!isset($pages[$page])) {
    http_response_code(404);
    readfile(SITE_DIR . '/index.html');
    exit;
}

[$label, $description] = $pages[$page];
$canonical = $SITE . '/' . $page;
$title = $label . ' | ' . $siteName;

if ($page === 'search' && $city !== '') {
    $title = 'اجاره ویلا و اقامتگاه در ' . $city . ' | ' . $siteName;
    $description = 'ویلا، کلبه و سوئیت‌های قابل رزرو در ' . $city . ' با قیمت شفاف، امکانات کامل و رزرو آنلاین.';
    $canonical .= '?city=' . rawurlencode($city);
}

$noindex = $page === 'reviews';

if ($article !== null) {
    $canonical = $SITE . '/magazine/' . rawurlencode($slug);
    $title = $article['title'] . ' | مجلهٔ ' . $siteName;
    $description = $article['description'];
    $image = str_starts_with((string) $article['image'], 'http')
        ? (string) $article['image']
        : $SITE . (string) $article['image'];
}

$html = (string) @file_get_contents(SITE_DIR . '/index.html');
if ($html === '') {
    http_response_code(500);
    exit('index.html not found');
}

$esc = static fn (string $value): string => htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$head = '<title data-rh="true">' . $esc($title) . "</title>\n"
    . '<meta data-rh="true" name="description" content="' . $esc($description) . "\" />\n"
    . '<link data-rh="true" rel="canonical" href="' . $esc($canonical) . "\" />\n"
    . '<meta property="og:site_name" content="' . $esc($siteName) . "\" />\n"
    . '<meta property="og:locale" content="fa_IR" />' . "\n"
    . '<meta property="og:type" content="website" />' . "\n"
    . '<meta property="og:title" content="' . $esc($title) . "\" />\n"
    . '<meta property="og:description" content="' . $esc($description) . "\" />\n"
    . '<meta property="og:url" content="' . $esc($canonical) . "\" />\n"
    . '<meta property="og:image" content="' . $esc($SITE . '/img/hero.jpg') . "\" />\n"
    . ($noindex ? '<meta name="robots" content="noindex, nofollow" />' . "\n" : '');

if ($article !== null) {
    $json = [
        '@context' => 'https://schema.org',
        '@type' => 'Article',
        'headline' => $article['title'],
        'description' => $description,
        'image' => $image,
        'inLanguage' => 'fa-IR',
        'author' => ['@type' => 'Person', 'name' => $article['author'] !== '' ? $article['author'] : $siteName],
        'publisher' => ['@type' => 'Organization', 'name' => $siteName, 'url' => $SITE],
        'mainEntityOfPage' => $canonical,
        'articleSection' => $article['tag'],
        'datePublished' => (string) ($content['updatedAt'] ?? gmdate('c')),
        'dateModified' => (string) ($content['updatedAt'] ?? gmdate('c')),
    ];
    $head .= '<script type="application/ld+json">'
        . json_encode($json, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        . '</script>' . "\n";
}

$html = preg_replace('/<title>[\s\S]*?<\/title>/i', '', $html, 1);
$html = preg_replace('/<meta\b[^>]*name="description"[^>]*>/i', '', (string) $html);
$html = preg_replace('/<link\b[^>]*rel="canonical"[^>]*>/i', '', (string) $html);
$html = preg_replace('/<\/head>/i', $head . '</head>', (string) $html, 1);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: public, max-age=300');
echo $html;
