<?php

use Symfony\Component\Dotenv\Dotenv;

require dirname(__DIR__).'/vendor/autoload.php';

if (class_exists(Dotenv::class)) {
    // Load .env.test into $_ENV and $_SERVER, but do not let .env's APP_ENV override
    // the one set by phpunit.xml.dist (<server name="APP_ENV" value="test"/>).
    $dotenv = new Dotenv();
    if (file_exists(dirname(__DIR__).'/tests/.env')) {
        $dotenv->load(dirname(__DIR__).'/tests/.env');
    } else {
        $dotenv->loadEnv(dirname(__DIR__).'/.env.test', 'test', 'test');
    }
    // Force the test environment (phpunit.xml.dist sets this as a <server>).
    $_ENV['APP_ENV'] = $_SERVER['APP_ENV'] = 'test';
}