<?php
// public/index.php
declare(strict_types=1);
require_once __DIR__ . '/../vendor/autoload.php';

session_start();

use Twig\Environment;
use Twig\Loader\FilesystemLoader;

$loader = new FilesystemLoader(__DIR__ . '/../templates');
$twig = new Environment($loader);

// Basic router (very small)
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Helper: check session
function isAuthenticated(): bool {
    return isset($_SESSION['ticketapp_session']) && !empty($_SESSION['ticketapp_session']);
}

// Handle login POST
if ($path === '/auth/login' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = trim($_POST['email'] ?? '');
    $password = trim($_POST['password'] ?? '');

    if ($email === 'admin@example.com' && $password === '123456') {
        $_SESSION['ticketapp_session'] = [
            'user' => [
                'name' => 'Admin User',
                'email' => $email,
            ]
        ];
        header('Location: /dashboard');
        exit;
    } else {
        $_SESSION['auth_error'] = 'Invalid email or password.';
        header('Location: /auth/login');
        exit;
    }
}

// Handle signup POST
if ($path === '/auth/signup' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = trim($_POST['name'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $password = trim($_POST['password'] ?? '');

    if ($name && $email && $password) {
        // Save to session (mock database)
        $_SESSION['ticketapp_session'] = [
            'user' => [
                'name' => $name,
                'email' => $email,
            ]
        ];
        header('Location: /dashboard');
        exit;
    } else {
        $_SESSION['auth_error'] = 'All fields are required.';
        header('Location: /auth/signup');
        exit;
    }
}

// pages that require auth
$protected = [
    '/dashboard',
    '/tickets'
];

if ($path === '/' || $path === '/index.php') {
    echo $twig->render('landing.twig', ['user' => $_SESSION['ticketapp_session']['user'] ?? null]);
    exit;
}

if ($path === '/auth/login') {
    // show login page
    echo $twig->render('auth/login.twig', ['error' => $_SESSION['auth_error'] ?? null]);
    unset($_SESSION['auth_error']);
    exit;
}

if ($path === '/auth/signup') {
    echo $twig->render('auth/signup.twig');
    exit;
}

if (in_array($path, $protected)) {
    if (!isAuthenticated()) {
        // redirect to login
        header('Location: /auth/login');
        exit;
    }
}

if ($path === '/dashboard') {
    echo $twig->render('dashboard.twig', [
        'user' => $_SESSION['ticketapp_session']['user'] ?? null,
    ]);
    exit;
}

if ($path === '/tickets') {
    echo $twig->render('tickets.twig', [
        'user' => $_SESSION['ticketapp_session']['user'] ?? null,
    ]);
    exit;
}

// fallback: 404
http_response_code(404);
echo $twig->render('layout.twig', ['content' => '<h2>Page not found</h2>']);
