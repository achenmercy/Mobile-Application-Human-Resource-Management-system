<?php
/**
 * Local Government HRIS - File Leave Application Endpoint
 * POST /backend/vacations/create.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed. Use POST.', 405);
}

$input = getRequestBody();

$employeeId    = intval($input['employee_id'] ?? 0);
$leaveTypeId   = intval($input['leave_type_id'] ?? 0);
$startDate     = trim($input['start_date'] ?? '');
$endDate       = trim($input['end_date'] ?? '');
$daysRequested = floatval($input['days_requested'] ?? 0);
$reason        = trim($input['reason'] ?? '');

if (!$employeeId || !$leaveTypeId || empty($startDate) || empty($endDate) || $daysRequested <= 0 || empty($reason)) {
    sendResponse(false, null, 'Please provide employee ID, leave type, start date, end date, days requested, and reason.', 400);
}

if (strtotime($startDate) > strtotime($endDate)) {
    sendResponse(false, null, 'Start date cannot be after end date.', 400);
}

$db = Database::getConnection();

// Check employee validity
$empStmt = $db->prepare("SELECT id, employee_no, first_name, last_name FROM employees WHERE id = ? AND status = 'Active'");
$empStmt->execute([$employeeId]);
$employee = $empStmt->fetch();

if (!$employee) {
    sendResponse(false, null, 'Active employee not found.', 404);
}

// Check leave balance for the year of start_date
$year = intval(date('Y', strtotime($startDate)));
$balStmt = $db->prepare("
    SELECT total_credits, used_days, pending_days, remaining_days 
    FROM employee_leave_balances 
    WHERE employee_id = ? AND leave_type_id = ? AND year = ?
");
$balStmt->execute([$employeeId, $leaveTypeId, $year]);
$balance = $balStmt->fetch();

// If balance record exists, verify sufficient remaining credits
if ($balance) {
    $availableCredits = floatval($balance['remaining_days']) - floatval($balance['pending_days']);
    if ($daysRequested > $availableCredits) {
        sendResponse(false, null, "Insufficient leave credits. Requested: {$daysRequested} days, Available: {$availableCredits} days.", 400);
    }
}

// Generate application number
$countStmt = $db->query("SELECT COUNT(*) AS total FROM leave_requests");
$totalCount = $countStmt->fetch()['total'] ?? 0;
$appSeq = str_pad($totalCount + 1, 4, '0', STR_PAD_LEFT);
$applicationNo = "LV-{$year}-{$appSeq}";

try {
    $insertSql = "
        INSERT INTO leave_requests (
            application_no, employee_id, leave_type_id,
            start_date, end_date, days_requested, reason, status
        ) VALUES (
            ?, ?, ?,
            ?, ?, ?, ?, 'Pending'
        )
    ";

    $stmt = $db->prepare($insertSql);
    $stmt->execute([
        $applicationNo, $employeeId, $leaveTypeId,
        $startDate, $endDate, $daysRequested, $reason
    ]);

    $requestId = $db->lastInsertId();

    logActivity($db, null, 'LEAVE_FILED', 'Vacations', "Leave application {$applicationNo} filed for {$employee['first_name']} {$employee['last_name']} ({$daysRequested} days).");

    sendResponse(true, [
        'id'             => $requestId,
        'application_no' => $applicationNo,
        'days_requested' => $daysRequested,
        'status'         => 'Pending'
    ], 'Leave application filed successfully and pending supervisor review.', 201);

} catch (Exception $e) {
    sendResponse(false, null, 'Failed to file leave application: ' . $e->getMessage(), 500);
}
