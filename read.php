<?php
header('Content-Type: text/plain; charset=utf-8');
$path = __DIR__ . '/data/secrets.log';
if (!file_exists($path)) { echo ""; exit; }
readfile($path);
