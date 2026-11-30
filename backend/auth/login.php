<?php
/**
 * Local Government HRIS - Authentication / Login Endpoint
 * POST /backend/auth/login.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed. Use POST.', 405);
}

$input = getRequestBody();
$identifier = trim($input['username'] ?? $input['email'] ?? '');
$password   = trim($input['password'] ?? '');

if (empty($identifier) || empty($password)) {
    sendResponse(false, null, 'Username/Email and Password are required.', 400);
}

$db = Database::getConnection();

// Query user account joined with employee profile, department, and position
$sql = "
    SELECT 
        u.id AS user_id,
        u.username,
        u.email AS user_email,
        u.password_hash,
        u.role,
        u.status AS account_status,
        e.id AS employee_id,
        e.employee_no,
        e.first_name,
        e.middle_name,
        e.last_name,
        e.suffix,
        e.gender,
        e.civil_status,
        e.email AS employee_email,
        e.phone,
        e.employment_type,
        e.salary_grade,
        e.basic_salary,
        e.status AS employment_status,
        d.id AS department_id,
        d.code AS department_code,
        d.name AS department_name,
        p.id AS position_id,
        p.code AS position_code,
        p.title AS position_title
    FROM user_accounts u
    INNER JOIN employees e ON u.employee_id = e.id
    INNER JOIN departments d ON e.department_id = d.id
    INNER JOIN positions p ON e.position_id = p.id
    WHERE u.username = :ident_u OR u.email = :ident_e
    LIMIT 1
";

$stmt = $db->prepare($sql);
$stmt->execute([
    ':ident_u' => $identifier,
    ':ident_e' => $identifier
]);
$user = $stmt->fetch();

if (!$user) {
    sendResponse(false, null, 'Invalid credentials. User not found.', 401);
}

if ($user['account_status'] !== 'Active') {
    sendResponse(false, null, 'Account is inactive. Please contact the HR Office.', 403);
}

// Verify bcrypt password
if (!password_verify($password, $user['password_hash'])) {
    sendResponse(false, null, 'Invalid password credentials.', 401);
}

// Update last_login timestamp
$updateStmt = $db->prepare("UPDATE user_accounts SET last_login = NOW() WHERE id = ?");
$updateStmt->execute([$user['user_id']]);

// Build user full name
$middleInitial = !empty($user['middle_name']) ? ' ' . strtoupper(substr($user['middle_name'], 0, 1)) . '.' : '';
$suffixPart = !empty($user['suffix']) ? ' ' . $user['suffix'] : '';
$fullName = $user['first_name'] . $middleInitial . ' ' . $user['last_name'] . $suffixPart;

// Generate session token (secure random hash)
$token = bin2hex(random_bytes(32));

// Log successful authentication
logActivity($db, $user['user_id'], 'AUTH_LOGIN', 'Auth', "User {$user['username']} logged in successfully.");

// Prepare clean sanitized user profile data (omit password_hash)
unset($user['password_hash']);
$user['full_name'] = $fullName;

sendResponse(true, [
    'user'  => $user,
    'token' => $token
], 'Login successful. Welcome to LGU HRIS.');
