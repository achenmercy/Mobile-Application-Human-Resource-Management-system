<?php
/**
 * Local Government HRIS - Leave / Vacation List Endpoint
 * GET /backend/vacations/list.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed. Use GET.', 405);
}

$db = Database::getConnection();

$employeeId   = isset($_GET['employee_id']) && $_GET['employee_id'] !== '' ? intval($_GET['employee_id']) : null;
$status       = isset($_GET['status']) && $_GET['status'] !== '' ? trim($_GET['status']) : null;
$departmentId = isset($_GET['department_id']) && $_GET['department_id'] !== '' ? intval($_GET['department_id']) : null;

$whereClauses = ["1=1"];
$params = [];

if ($employeeId) {
    $whereClauses[] = "lr.employee_id = :emp_id";
    $params[':emp_id'] = $employeeId;
}

if ($status && $status !== 'All') {
    $whereClauses[] = "lr.status = :status";
    $params[':status'] = $status;
}

if ($departmentId) {
    $whereClauses[] = "e.department_id = :dept_id";
    $params[':dept_id'] = $departmentId;
}

$whereSql = implode(' AND ', $whereClauses);

$sql = "
    SELECT 
        lr.id,
        lr.application_no,
        lr.employee_id,
        e.employee_no,
        CONCAT(e.last_name, ', ', e.first_name) AS employee_name,
        d.code AS department_code,
        d.name AS department_name,
        lr.leave_type_id,
        lt.code AS leave_code,
        lt.name AS leave_type_name,
        lr.start_date,
        lr.end_date,
        lr.days_requested,
        lr.reason,
        lr.status,
        lr.reviewed_by,
        CONCAT(r.last_name, ', ', r.first_name) AS reviewer_name,
        lr.review_date,
        lr.review_remarks,
        lr.created_at
    FROM leave_requests lr
    INNER JOIN employees e ON lr.employee_id = e.id
    INNER JOIN departments d ON e.department_id = d.id
    INNER JOIN leave_types lt ON lr.leave_type_id = lt.id
    LEFT JOIN employees r ON lr.reviewed_by = r.id
    WHERE {$whereSql}
    ORDER BY lr.created_at DESC
";

$stmt = $db->prepare($sql);
$stmt->execute($params);
$requests = $stmt->fetchAll();

// If employee_id provided, fetch their active leave balances for 2026
$balances = [];
if ($employeeId) {
    $currentYear = intval(date('Y'));
    $balStmt = $db->prepare("
        SELECT 
            elb.*,
            lt.code AS leave_code,
            lt.name AS leave_name,
            lt.annual_days_credit
        FROM employee_leave_balances elb
        INNER JOIN leave_types lt ON elb.leave_type_id = lt.id
        WHERE elb.employee_id = ? AND elb.year = ?
        ORDER BY lt.id ASC
    ");
    $balStmt->execute([$employeeId, $currentYear]);
    $balances = $balStmt->fetchAll();
}

// Fetch all leave types reference for dropdowns
$typesStmt = $db->query("SELECT id, code, name, description, annual_days_credit FROM leave_types ORDER BY id ASC");
$leaveTypes = $typesStmt->fetchAll();

// Count stats
$stats = [
    'total'    => count($requests),
    'pending'  => count(array_filter($requests, fn($r) => $r['status'] === 'Pending')),
    'approved' => count(array_filter($requests, fn($r) => $r['status'] === 'Approved')),
    'rejected' => count(array_filter($requests, fn($r) => $r['status'] === 'Rejected')),
];

sendResponse(true, [
    'leave_requests' => $requests,
    'leave_balances' => $balances,
    'leave_types'    => $leaveTypes,
    'stats'          => $stats
], 'Leave records retrieved successfully.');
