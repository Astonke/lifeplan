<?php
/**
 * Storage API - Handles all data persistence to JSON files
 * Works with Infinity Free hosting
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// Configuration
define('DATA_DIR', __DIR__ . '/data/');
define('ALLOWED_KEYS', ['countdowns', 'notes', 'transactions', 'goals', 'ideas', 'propertyGoal', 'vault', 'darkMode']);

// Ensure data directory exists
if (!is_dir(DATA_DIR)) {
    mkdir(DATA_DIR, 0755, true);
}

session_start();

require_once __DIR__ . '/auth.php';

// Get request action
$action = $_GET['action'] ?? 'get';
$key = $_GET['key'] ?? null;

// If this is auth action, handle separately
if ($action === 'login') {
    handleLogin();
    exit;
} elseif ($action === 'logout') {
    handleLogout();
    exit;
} elseif ($action === 'status') {
    handleStatus();
    exit;
}

// Check authentication for all other actions
if (empty($_SESSION['authenticated']) || $_SESSION['authenticated'] !== true) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

// Validate key
if ($key && !in_array($key, ALLOWED_KEYS)) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid key']);
    exit;
}

try {
    switch ($action) {
        case 'get':
            handleGet($key);
            break;
        case 'set':
            handleSet($key);
            break;
        case 'delete':
            handleDelete($key);
            break;
        case 'list':
            handleList();
            break;
        default:
            http_response_code(400);
            echo json_encode(['error' => 'Invalid action']);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}

/**
 * Retrieve data for a specific key
 */
function handleLogin() {
    $input = json_decode(file_get_contents('php://input'), true);
    $username = $input['username'] ?? null;
    $password = $input['password'] ?? null;

    if ($username === AUTH_USERNAME && $password === AUTH_PASSWORD) {
        $_SESSION['authenticated'] = true;
        echo json_encode(['success' => true, 'message' => 'Logged in']);
    } else {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Invalid credentials']);
    }
}

function handleLogout() {
    session_destroy();
    echo json_encode(['success' => true, 'message' => 'Logged out']);
}

function handleStatus() {
    $status = !empty($_SESSION['authenticated']) && $_SESSION['authenticated'] === true;
    echo json_encode(['success' => true, 'authenticated' => $status]);
}

function handleGet($key) {
    if (!$key) {
        http_response_code(400);
        echo json_encode(['error' => 'Key is required']);
        return;
    }

    $file = DATA_DIR . $key . '.json';
    
    if (file_exists($file)) {
        $data = json_decode(file_get_contents($file), true);
        echo json_encode(['success' => true, 'data' => $data]);
    } else {
        // Return default empty data structure
        $defaults = [
            'countdowns' => [],
            'notes' => [],
            'transactions' => [],
            'goals' => [],
            'ideas' => [],
            'propertyGoal' => [],
            'vault' => ['passwordHash' => null, 'notes' => []],
            'darkMode' => false
        ];
        
        $defaultData = $defaults[$key] ?? null;
        echo json_encode(['success' => true, 'data' => $defaultData]);
    }
}

/**
 * Save data for a specific key
 */
function handleSet($key) {
    if (!$key) {
        http_response_code(400);
        echo json_encode(['error' => 'Key is required']);
        return;
    }

    $input = file_get_contents('php://input');
    $data = json_decode($input, true);

    if ($data === null && $input !== '') {
        http_response_code(400);
        echo json_encode(['error' => 'Invalid JSON']);
        return;
    }

    $file = DATA_DIR . $key . '.json';
    
    // Ensure proper JSON formatting
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    
    if ($json === false) {
        http_response_code(400);
        echo json_encode(['error' => 'Failed to encode data']);
        return;
    }

    if (file_put_contents($file, $json) !== false) {
        echo json_encode(['success' => true, 'message' => 'Data saved successfully']);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save data']);
    }
}

/**
 * Delete data file for a specific key
 */
function handleDelete($key) {
    if (!$key) {
        http_response_code(400);
        echo json_encode(['error' => 'Key is required']);
        return;
    }

    $file = DATA_DIR . $key . '.json';
    
    if (file_exists($file)) {
        if (unlink($file)) {
            echo json_encode(['success' => true, 'message' => 'Data deleted successfully']);
        } else {
            http_response_code(500);
            echo json_encode(['error' => 'Failed to delete data']);
        }
    } else {
        echo json_encode(['success' => true, 'message' => 'File does not exist']);
    }
}

/**
 * List all available data files
 */
function handleList() {
    $files = glob(DATA_DIR . '*.json');
    $keys = array_map(function($file) {
        return basename($file, '.json');
    }, $files);
    
    echo json_encode(['success' => true, 'keys' => $keys]);
}

?>
