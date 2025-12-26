<?php
$path = __DIR__ . '/data/secrets.log';

// 中身を空にする
file_put_contents($path, '');

echo 'cleared';
