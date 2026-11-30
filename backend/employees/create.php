<?php
/**
 * Republic of Uganda - Local Government HRIS
 * Create Employee Endpoint (UGX Currency, NIN, IPPS No, NSSF No, U-Scales)
 * POST /backend/employees/create.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed. Use POST.', 405);
}

$input = getRequestBody();

// Validate required fields
$firstName      = trim($input['first_name'] ?? '');
$lastName       = trim($input['last_name'] ?? '');
$gender         = trim($input['gender'] ?? 'Male');
$birthDate      = trim($input['birth_date'] ?? '1990-01-01');
$email          = trim($input['email'] ?? '');
$phone          = trim($input['phone'] ?? '');
$address        = trim($input['address'] ?? 'Kampala, Uganda');
$departmentId   = intval($input['department_id'] ?? 0);
$positionId     = intval($input['position_id'] ?? 0);
$employmentType = trim($input['employment_type'] ?? 'Permanent');
$salaryScale    = trim($input['salary_scale'] ?? 'U4');
$salaryGrade    = intval($input['salary_grade'] ?? 4);
$salaryStep     = intval($input['salary_step'] ?? 1);
$basicSalary    = floatval($input['basic_salary'] ?? 1500000.00);
$dateHired      = trim($input['date_hired'] ?? date('Y-m-d'));

if (empty($firstName) || empty($lastName) || empty($email) || empty($phone) || empty($birthDate) || !$departmentId || !$positionId) {
    sendResponse(false, null, 'Please fill in all required fields: first name, last name, email, phone, birth date, department, and position.', 400);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    sendResponse(false, null, 'Invalid email address format.', 400);
}

$db = Database::getConnection();

// Check if email already exists
$checkStmt = $db->prepare("SELECT id FROM employees WHERE email = ? LIMIT 1");
$checkStmt->execute([$email]);
if ($checkStmt->fetch()) {
    sendResponse(false, null, 'An employee with this email already exists.', 409);
}

// Generate sequential Uganda Local Government employee_no if not provided
$employeeNo = trim($input['employee_no'] ?? '');
if (empty($employeeNo)) {
    $currentYear = date('Y');
    $countStmt = $db->query("SELECT COUNT(*) AS total FROM employees");
    $totalCount = $countStmt->fetch()['total'] ?? 0;
    $sequence = str_pad($totalCount + 1, 3, '0', STR_PAD_LEFT);
    $employeeNo = "LG-{$currentYear}-{$sequence}";
}

// Optional Ugandan Identification fields
$middleName       = trim($input['middle_name'] ?? '');
$suffix           = trim($input['suffix'] ?? '');
$civilStatus      = trim($input['civil_status'] ?? 'Single');
$districtOfOrigin = trim($input['district_of_origin'] ?? 'Kampala');
$dateConfirmed    = !empty($input['date_confirmed']) ? trim($input['date_confirmed']) : null;
$status           = trim($input['status'] ?? 'Active');
$nin              = trim($input['nin'] ?? '');
$ippsNo           = trim($input['ipps_no'] ?? '');
$tin              = trim($input['tin'] ?? '');
$nssfNo           = trim($input['nssf_no'] ?? '');
$emergencyContact = trim($input['emergency_contact'] ?? '');
$emergencyPhone   = trim($input['emergency_phone'] ?? '');
$bankName         = trim($input['bank_name'] ?? 'Stanbic Bank Uganda');
$bankAccountNo    = trim($input['bank_account_no'] ?? '');

$db->beginTransaction();

try {
    $insertSql = "
        INSERT INTO employees (
            employee_no, ipps_no, first_name, middle_name, last_name, suffix,
            gender, birth_date, civil_status, email, phone, district_of_origin, address,
            department_id, position_id, employment_type, salary_scale, salary_grade, salary_step,
            basic_salary, date_hired, date_confirmed, status,
            nin, tin, nssf_no, gsis_bp, philhealth_no, pagibig_no,
            emergency_contact, emergency_phone, bank_name, bank_account_no
        ) VALUES (
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?, ?, ?,
            ?, ?, ?, ?
        )
    ";

    $stmt = $db->prepare($insertSql);
    $stmt->execute([
        $employeeNo, $ippsNo, $firstName, $middleName, $lastName, $suffix,
        $gender, $birthDate, $civilStatus, $email, $phone, $districtOfOrigin, $address,
        $departmentId, $positionId, $employmentType, $salaryScale, $salaryGrade, $salaryStep,
        $basicSalary, $dateHired, $dateConfirmed, $status,
        $nin, $tin, $nssfNo, $nssfNo, $nin, $ippsNo,
        $emergencyContact, $emergencyPhone, $bankName, $bankAccountNo
    ]);

    $newEmployeeId = $db->lastInsertId();

    // Seed default leave balances for current year (Uganda Standing Orders)
    $currentYear = intval(date('Y'));
    $leaveTypes = $db->query("SELECT id, annual_days_credit FROM leave_types")->fetchAll();
    $balStmt = $db->prepare("
        INSERT INTO employee_leave_balances (employee_id, leave_type_id, year, total_credits, used_days, pending_days, remaining_days)
        VALUES (?, ?, ?, ?, 0.00, 0.00, ?)
    ");
    foreach ($leaveTypes as $lt) {
        $balStmt->execute([$newEmployeeId, $lt['id'], $currentYear, $lt['annual_days_credit'], $lt['annual_days_credit']]);
    }

    // Optionally create user account for mobile login
    $createAccount = !empty($input['create_user_account']) ? (bool)$input['create_user_account'] : true;
    if ($createAccount) {
        $username = trim($input['username'] ?? strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $firstName . '.' . $lastName)));
        $rawPassword = !empty($input['password']) ? trim($input['password']) : 'Password@123';
        $passwordHash = password_hash($rawPassword, PASSWORD_BCRYPT);
        $role = in_array($input['role'] ?? '', ['hr_admin', 'dept_head', 'employee']) ? $input['role'] : 'employee';

        // Check if username unique, append random digits if collision
        $userCheck = $db->prepare("SELECT id FROM user_accounts WHERE username = ?");
        $userCheck->execute([$username]);
        if ($userCheck->fetch()) {
            $username .= rand(10, 99);
        }

        $userSql = "INSERT INTO user_accounts (employee_id, username, email, password_hash, role, status) VALUES (?, ?, ?, ?, ?, 'Active')";
        $userStmt = $db->prepare($userSql);
        $userStmt->execute([$newEmployeeId, $username, $email, $passwordHash, $role]);
    }

    logActivity($db, null, 'CREATE_EMPLOYEE', 'Employees', "New Uganda Local Government officer registered: {$employeeNo} - {$lastName}, {$firstName} ({$salaryScale})");

    $db->commit();

    sendResponse(true, [
        'id'          => $newEmployeeId,
        'employee_no' => $employeeNo,
        'full_name'   => "{$lastName}, {$firstName}",
        'currency'    => 'UGX'
    ], 'Employee registered successfully in Uganda Local Government HRIS.', 201);

} catch (Exception $e) {
    $db->rollBack();
    sendResponse(false, null, 'Failed to register employee: ' . $e->getMessage(), 500);
}
