<?php
file_put_contents(__DIR__ . '/debug.txt', "save.php hit\n", FILE_APPEND);

date_default_timezone_set('Asia/Tokyo');
header('Content-Type: application/json; charset=utf-8');

$payload = $_POST['payload'] ?? '';
if ($payload === '') {
  http_response_code(400);
  echo json_encode(['ok' => false]);
  exit;
}

$file = __DIR__ . '/data/secrets.log';
$time = date('Y-m-d H:i:s');

$line = $time . "\t" . str_replace(["\r","\n"], '', $payload) . PHP_EOL;
file_put_contents($file, $line, FILE_APPEND | LOCK_EX);

echo json_encode(['ok' => true]);
