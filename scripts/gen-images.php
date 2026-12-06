<?php
declare(strict_types=1);

/**
 * ساخت نسخه‌های WebP و AVIF تصاویر ثابت سایت و نوشتن manifest برای srcset.
 * اجرا: php scripts/gen-images.php [project-root]
 * اگر GD/WebP روی ماشین بیلد نباشد، بی‌صدا رد می‌شود تا بیلد متوقف نشود.
 */
$root = $argv[1] ?? dirname(__DIR__);
$sourceDir = $root . '/public/img';
$manifestPath = $root . '/src/data/image-variants.json';
$widths = [480, 960, 1600];
$avifWidths = [960, 1600];

if (!function_exists('imagewebp')) {
    fwrite(STDERR, "[images] GD/WebP در دسترس نیست؛ نسخه‌های بهینه‌شده ساخته نشد.\n");
    exit(0);
}

// فایل‌های ناقص/خالی نسخهٔ قبلی (وقتی کدک AVIF نبوده) پاک می‌شوند تا هیچ srcset به آن‌ها اشاره نکند.
foreach (scandir($sourceDir) ?: [] as $name) {
    if (preg_match('/-\d+\.(webp|avif)$/i', $name)) {
        $candidate = $sourceDir . '/' . $name;
        if (is_file($candidate) && filesize($candidate) === 0) {
            @unlink($candidate);
        }
    }
}

$files = [];
foreach (scandir($sourceDir) ?: [] as $name) {
    if (preg_match('/\.(jpe?g|png)$/i', $name)) {
        $files[] = $sourceDir . '/' . $name;
    }
}
sort($files);

/** بررسی واقعی وجود کدک AVIF؛ imageavif() بدون کدک هم true برمی‌گرداند و فایل خالی می‌سازد. */
$avifWorks = function_exists('imageavif');
if ($avifWorks) {
    $probe = @imagecreatetruecolor(16, 16);
    $probePath = sys_get_temp_dir() . '/vj-avif-probe-' . bin2hex(random_bytes(3)) . '.avif';
    $avifWorks = $probe !== false && @imageavif($probe, $probePath, 50)
        && is_file($probePath) && filesize($probePath) > 0;
    @unlink($probePath);
    if ($probe !== false) {
        imagedestroy($probe);
    }
}
$manifest = [];

foreach ($files as $file) {
    $info = @getimagesize($file);
    if (!is_array($info)) {
        continue;
    }
    $width = (int) ($info[0] ?? 0);
    $height = (int) ($info[1] ?? 0);
    $mime = (string) ($info['mime'] ?? '');
    if ($width < 1 || $height < 1) {
        continue;
    }
    $image = match ($mime) {
        'image/jpeg' => @imagecreatefromjpeg($file),
        'image/png' => @imagecreatefrompng($file),
        default => false,
    };
    if (!$image) {
        continue;
    }
    imagepalettetotruecolor($image);
    imagealphablending($image, true);
    imagesavealpha($image, true);

    $base = pathinfo($file, PATHINFO_FILENAME);
    $relative = '/img/' . basename($file);
    $variants = [];

    foreach ($widths as $targetWidth) {
        $useWidth = min($targetWidth, $width);
        $targetHeight = max(1, (int) round($height * ($useWidth / $width)));
        $target = $sourceDir . '/' . $base . '-' . $useWidth . '.webp';

        if (!is_file($target) || filemtime($target) < filemtime($file)) {
            $resized = $useWidth === $width ? $image : @imagescale($image, $useWidth, $targetHeight, IMG_BICUBIC);
            if ($resized) {
                @imagewebp($resized, $target, 82);
                if ($resized !== $image) {
                    imagedestroy($resized);
                }
            }
        }
        if (is_file($target) && filesize($target) > 0) {
            $variants[] = ['src' => '/img/' . $base . '-' . $useWidth . '.webp', 'w' => $useWidth, 'type' => 'image/webp'];
        }
    }

    if ($avifWorks) {
        foreach ($avifWidths as $targetWidth) {
            $useWidth = min($targetWidth, $width);
            $targetHeight = max(1, (int) round($height * ($useWidth / $width)));
            $target = $sourceDir . '/' . $base . '-' . $useWidth . '.avif';
            if (!is_file($target) || filemtime($target) < filemtime($file)) {
                $resized = $useWidth === $width ? $image : @imagescale($image, $useWidth, $targetHeight, IMG_BICUBIC);
                if ($resized) {
                    $tmp = $target . '.tmp-' . bin2hex(random_bytes(3));
                    $encoded = @imageavif($resized, $tmp, 55);
                    if ($encoded && is_file($tmp) && filesize($tmp) > 0) {
                        @rename($tmp, $target);
                    } else {
                        @unlink($tmp);
                        @unlink($target);
                    }
                    if ($resized !== $image) {
                        imagedestroy($resized);
                    }
                }
            }
            if (is_file($target) && filesize($target) > 0) {
                $variants[] = ['src' => '/img/' . $base . '-' . $useWidth . '.avif', 'w' => $useWidth, 'type' => 'image/avif'];
            }
        }
    }

    imagedestroy($image);

    // حذف تکراری‌ها (تصویر کوچک‌تر از ۴۸۰ پیکسل) و مرتب‌سازی بر اساس عرض.
    $unique = [];
    foreach ($variants as $variant) {
        $unique[$variant['type'] . $variant['w']] = $variant;
    }
    $variants = array_values($unique);
    usort($variants, fn ($a, $b) => $a['w'] <=> $b['w']);

    $manifest[$relative] = ['w' => $width, 'h' => $height, 'variants' => $variants];
}

$dir = dirname($manifestPath);
if (!is_dir($dir)) {
    mkdir($dir, 0775, true);
}
file_put_contents($manifestPath, json_encode($manifest, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n");
fwrite(STDOUT, '[images] ' . count($manifest) . " تصویر به WebP/AVIF تبدیل شد.\n");
