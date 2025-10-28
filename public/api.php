<?php
// public/api.php
declare(strict_types=1);
require_once __DIR__ . '/vendor/autoload.php';
session_start();

header('Content-Type: application/json; charset=utf-8');

// storage files
$dataFile = __DIR__ . '/../data/tickets.json';
if (!file_exists($dataFile)) file_put_contents($dataFile, json_encode([]));

$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// simple router for /api/*
if (strpos($path, '/api/login') === 0 && $method === 'POST') {
    $body = json_decode(file_get_contents('php://input'), true);
    $email = $body['email'] ?? '';
    $password = $body['password'] ?? '';

    // example credentials (README lists these)
    $exampleEmail = 'test@example.com';
    $examplePassword = 'Password123!';

    if ($email === $exampleEmail && $password === $examplePassword) {
        // create session object & store server-side
        $session = [
            'token' => bin2hex(random_bytes(16)),
            'user' => ['id' => 1, 'name' => 'Test User', 'email' => $email],
            'expires' => time() + 60 * 60 * 24
        ];
        $_SESSION['ticketapp_session'] = $session;

        // Return session and instruct client to set localStorage (client will set)
        echo json_encode(['ok' => true, 'session' => $session]);
    } else {
        http_response_code(401);
        echo json_encode(['ok' => false, 'message' => 'Invalid credentials.']);
    }
    exit;
}

if (strpos($path, '/api/logout') === 0 && $method === 'POST') {
    unset($_SESSION['ticketapp_session']);
    echo json_encode(['ok' => true]);
    exit;
}

if (strpos($path, '/api/tickets') === 0) {
    // read file
    $tickets = json_decode(file_get_contents($dataFile), true);

    // GET /api/tickets
    if ($method === 'GET') {
        echo json_encode($tickets);
        exit;
    }

    // POST /api/tickets -> create
    if ($method === 'POST') {
        $body = json_decode(file_get_contents('php://input'), true);
        // validation
        $errors = [];
        if (empty(trim($body['title'] ?? ''))) $errors['title'] = 'Title is required.';
        $status = $body['status'] ?? '';
        if (!in_array($status, ['open','in_progress','closed'])) $errors['status'] = "Status must be 'open', 'in_progress' or 'closed'.";
        if (!empty($body['description']) && strlen(trim($body['description'])) < 10) $errors['description'] = 'Description must be at least 10 characters if provided.';

        if (!empty($errors)) {
            http_response_code(422);
            echo json_encode(['ok' => false, 'errors' => $errors]);
            exit;
        }

        $new = [
            'id' => uniqid(),
            'title' => trim($body['title']),
            'status' => $status,
            'description' => trim($body['description'] ?? ''),
            'priority' => $body['priority'] ?? 'medium',
            'createdAt' => time()
        ];
        array_unshift($tickets, $new);
        file_put_contents($dataFile, json_encode($tickets, JSON_PRETTY_PRINT));
        echo json_encode(['ok' => true, 'ticket' => $new]);
        exit;
    }

    // PUT /api/tickets/{id}
    if ($method === 'PUT') {
        // path like /api/tickets/{id}
        $parts = explode('/', $path);
        $id = end($parts);
        $body = json_decode(file_get_contents('php://input'), true);

        $errors = [];
        if (empty(trim($body['title'] ?? ''))) $errors['title'] = 'Title is required.';
        $status = $body['status'] ?? '';
        if (!in_array($status, ['open','in_progress','closed'])) $errors['status'] = "Status must be 'open', 'in_progress' or 'closed'.";
        if (!empty($body['description']) && strlen(trim($body['description'])) < 10) $errors['description'] = 'Description must be at least 10 characters if provided.';

        if (!empty($errors)) {
            http_response_code(422);
            echo json_encode(['ok' => false, 'errors' => $errors]);
            exit;
        }

        $found = false;
        foreach ($tickets as &$t) {
            if ($t['id'] === $id) {
                $t['title'] = trim($body['title']);
                $t['status'] = $body['status'];
                $t['description'] = trim($body['description'] ?? '');
                $t['updatedAt'] = time();
                $found = $t;
                break;
            }
        }
        file_put_contents($dataFile, json_encode($tickets, JSON_PRETTY_PRINT));
        if ($found) echo json_encode(['ok' => true, 'ticket' => $found]);
        else { http_response_code(404); echo json_encode(['ok' => false, 'message' => 'Ticket not found']); }
        exit;
    }

    // DELETE /api/tickets/{id}
    if ($method === 'DELETE') {
        $parts = explode('/', $path);
        $id = end($parts);
        $new = array_filter($tickets, fn($t) => $t['id'] !== $id);
        file_put_contents($dataFile, json_encode(array_values($new), JSON_PRETTY_PRINT));
        echo json_encode(['ok' => true]);
        exit;
    }
}

// Default fallback
http_response_code(400);
echo json_encode(['ok' => false, 'message' => 'Unknown API route']);
