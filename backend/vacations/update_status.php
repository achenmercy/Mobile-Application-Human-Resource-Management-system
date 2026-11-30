<?php
/**
 * Local Government HRIS - Approve / Reject Leave Endpoint
 * POST /backend/vacations/update_status.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed. Use POST.', 405);
}

$input = getRequestBody();

$requestId     = intval($input['leave_request_id'] ?? $input['id'] ?? 0);
$newStatus     = trim($input['status'] ?? '');
$reviewedBy    = intval($input['reviewed_by'] ?? 0);
$reviewRemarks = trim($input['review_remarks'] ?? $input['remarks'] ?? '');

if (!$requestId || !in_array($newStatus, ['Approved', 'Rejected', 'Cancelled'])) {
    sendResponse(false, null, 'Please provide valid leave_request_id and status (Approved, Rejected, or Cancelled).', 400);
}

$db = Database::getConnection();

// Verify leave request exists
$stmt = $db->prepare("
    SELECT lr.*, e.first_name, e.last_name, e.employee_no 
    FROM leave_requests lr
    JOIN employees e ON lr.employee_id = e.id
    WHERE lr.id = ?
");
$stmt->execute([$requestId]);
$request = $stmt->fetch();

if (!$request) {
    sendResponse(false, null, 'Leave request not found.', 404);
}

if ($request['status'] === $newStatus) {
    sendResponse(false, null, "Leave request is already {$newStatus}.", 400);
}

try {
    // Update leave request. Note: The MySQL trigger `trg_leave_status_update` will automatically
    // adjust employee_leave_balances accordingly!
    $updateSql = "
        UPDATE leave_requests 
        SET 
            status = ?,
            reviewed_by = ?,
            review_date = NOW(),
            review_remarks = ?,
            updated_at = NOW()
        WHERE id = ?
    ";

    $updateStmt = $db->prepare($updateSql);
    $updateStmt->execute([
        $newStatus,
        $reviewedBy ?: null,
        $reviewRemarks,
        $requestId
    ]);

    logActivity(
        $db, 
        $reviewedBy ?: null, 
        'LEAVE_STATUS_UPDATED', 
        'Vacations', 
        "Leave request {$request['application_no']} for {$request['first_name']} {$request['last_name']} updated to {$newStatus}."
    );

    // Fetch updated balance for confirmation
    $year = intval(date('Y', strtotime($request['start_date'])));
    $balStmt = $db->prepare("
        SELECT total_credits, used_days, pending_days, remaining_days 
        FROM employee_leave_balances 
        WHERE employee_id = ? AND leave_type_id = ? AND year = ?
    ");
    $balStmt->execute([$request['employee_id'], $request['leave_type_id'], $year]);
    $updatedBalance = $balStmt->fetch();

    sendResponse(true, [
        'id'              => $requestId,
        'application_no'  => $request['application_no'],
        'status'          => $newStatus,
        'reviewed_by'     => $reviewedBy,
        'review_date'     => date('Y-m-d H:i:s'),
        'updated_balance' => $updatedBalance
    ], "Leave request has been successfully {$newStatus}.");

} catch (Exception $e) {
    sendResponse(false, null, 'Failed to update leave status: ' . $e->getMessage(), 500);
}
