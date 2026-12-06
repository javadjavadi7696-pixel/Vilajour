<?php
/**
 * روتر توسعهٔ محلی برای تست پنل و رندر سمت سرور:
 *   npm run build && npm run dev:api
 * این فایل روی هاست لازم نیست؛ cPanel از .htaccess استفاده می‌کند.
 */

$root = __DIR__ . '/../dist';
$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

if ($uri === '/sitemap.xml') {
    require $root . '/api/sitemap.php';
    return true;
}

if (preg_match('#^/villa/([^/]+)/?$#', $uri, $matches)) {
    $_GET['id'] = urldecode($matches[1]);
    require $root . '/api/villa.php';
    return true;
}

if (preg_match('#^/magazine/([^/]+)/?$#', $uri, $matches)) {
    $_GET['p'] = 'magazine';
    $_GET['slug'] = urldecode($matches[1]);
    require $root . '/api/page.php';
    return true;
}

if (preg_match('#^/(about|faq|guide|guarantee|rules|privacy|magazine|support|host|app|search|reviews)/?$#', $uri, $matches)) {
    $_GET['p'] = $matches[1];
    require $root . '/api/page.php';
    return true;
}

$file = realpath($root . $uri);
if ($uri !== '/' && $file && is_file($file)) {
    return false;
}

// مسیرهای شناخته‌شدهٔ اپلیکیشن (SPA)
$known = '#^/(search|trips|favorites|account|reviews|support|app|admin|about|faq|guide|guarantee|rules|privacy|magazine(/|$)|host(/|$)|booking/|confirmation/)#';
if (preg_match($known, $uri) || $uri === '/') {
    header('Content-Type: text/html; charset=utf-8');
    readfile($root . '/index.html');
    return true;
}

// آدرس ناشناخته: همان پوستهٔ اپ با کد ۴۰۴ تا صفحهٔ «پیدا نشد» رندر شود.
http_response_code(404);
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex');
readfile($root . '/index.html');
return true;
