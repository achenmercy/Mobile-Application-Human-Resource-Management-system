<?php
/**
 * Republic of Uganda - Local Government HRIS
 * Employees Directory & Profile Endpoint (UGX Currency & U-Scales)
 * GET /backend/employees/read.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed. Use GET.', 405);
}

$db = Database::getConnection();

$id             = isset($_GET['id']) ? intval($_GET['id']) : null;
$employeeNo     = isset($_GET['employee_no']) ? trim($_GET['employee_no']) : null;
$departmentId   = isset($_GET['department_id']) && $_GET['department_id'] !== '' ? intval($_GET['department_id']) : null;
$employmentType = isset($_GET['employment_type']) && $_GET['employment_type'] !== '' ? trim($_GET['employment_type']) : null;
$status         = isset($_GET['status']) && $_GET['status'] !== '' ? trim($_GET['status']) : null;
$search         = isset($_GET['search']) ? trim($_GET['search']) : null;

// Case 1: Fetch single employee details with 201 file, leave credits, and recent payslips
if ($id || $employeeNo) {
    $where = $id ? "e.id = :id" : "e.employee_no = :emp_no";
    $param = $id ? [':id' => $id] : [':emp_no' => $employeeNo];

    $sql = "
        SELECT 
            e.*,
            d.code AS department_code,
            d.name AS department_name,
            d.head_name AS department_head,
            p.code AS position_code,
            p.title AS position_title,
            p.educational_requirement,
            u.id AS user_account_id,
            u.username,
            u.role AS user_role,
            u.status AS user_status,
            u.last_login
        FROM employees e
        INNER JOIN departments d ON e.department_id = d.id
        INNER JOIN positions p ON e.position_id = p.id
        LEFT JOIN user_accounts u ON e.id = u.employee_id
        WHERE {$where}
        LIMIT 1
    ";

    $stmt = $db->prepare($sql);
    $stmt->execute($param);
    $employee = $stmt->fetch();

    if (!$employee) {
        sendResponse(false, null, 'Employee not found.', 404);
    }

    // Format full name
    $middleInitial = !empty($employee['middle_name']) ? ' ' . strtoupper(substr($employee['middle_name'], 0, 1)) . '.' : '';
    $suffixPart = !empty($employee['suffix']) ? ' ' . $employee['suffix'] : '';
    $employee['full_name'] = $employee['first_name'] . $middleInitial . ' ' . $employee['last_name'] . $suffixPart;

    // Fetch leave balances for current year
    $currentYear = intval(date('Y'));
    $balStmt = $db->prepare("
        SELECT 
            elb.*,
            lt.code AS leave_code,
            lt.name AS leave_name,
            lt.is_cumulative
        FROM employee_leave_balances elb
        INNER JOIN leave_types lt ON elb.leave_type_id = lt.id
        WHERE elb.employee_id = ? AND elb.year = ?
        ORDER BY lt.id ASC
    ");
    $balStmt->execute([$employee['id'], $currentYear]);
    $employee['leave_balances'] = $balStmt->fetchAll();

    // Fetch last 5 payslips
    $payStmt = $db->prepare("
        SELECT 
            ps.*,
            pp.period_code,
            pp.name AS period_name,
            pp.payout_date
        FROM payslips ps
        INNER JOIN payroll_periods pp ON ps.payroll_period_id = pp.id
        WHERE ps.employee_id = ?
        ORDER BY pp.start_date DESC
        LIMIT 5
    ");
    $payStmt->execute([$employee['id']]);
    $employee['recent_payslips'] = $payStmt->fetchAll();

    sendResponse(true, $employee, 'Uganda civil service personnel details retrieved successfully.');
}

// Case 2: List employees with search and filters
$whereClauses = ["1=1"];
$params = [];

if ($departmentId) {
    $whereClauses[] = "e.department_id = :dept_id";
    $params[':dept_id'] = $departmentId;
}

if ($employmentType) {
    $whereClauses[] = "e.employment_type = :emp_type";
    $params[':emp_type'] = $employmentType;
}

if ($status) {
    $whereClauses[] = "e.status = :status";
    $params[':status'] = $status;
}

if (!empty($search)) {
    $whereClauses[] = "(
        e.employee_no LIKE :s1 
        OR e.first_name LIKE :s2 
        OR e.last_name LIKE :s3 
        OR e.email LIKE :s4 
        OR e.nin LIKE :s5
        OR e.ipps_no LIKE :s6
        OR p.title LIKE :s7
    )";
    $searchTerm = '%' . $search . '%';
    $params[':s1'] = $searchTerm;
    $params[':s2'] = $searchTerm;
    $params[':s3'] = $searchTerm;
    $params[':s4'] = $searchTerm;
    $params[':s5'] = $searchTerm;
    $params[':s6'] = $searchTerm;
    $params[':s7'] = $searchTerm;
}

$whereSql = implode(' AND ', $whereClauses);

$listSql = "
    SELECT 
        e.id,
        e.employee_no,
        e.ipps_no,
        e.nin,
        e.tin,
        e.nssf_no,
        e.first_name,
        e.middle_name,
        e.last_name,
        e.suffix,
        e.gender,
        e.email,
        e.phone,
        e.district_of_origin,
        e.department_id,
        d.code AS department_code,
        d.name AS department_name,
        e.position_id,
        p.code AS position_code,
        p.title AS position_title,
        e.employment_type,
        e.salary_scale,
        e.salary_grade,
        e.salary_step,
        e.basic_salary,
        e.date_hired,
        e.status,
        e.bank_name,
        e.bank_account_no,
        u.role AS user_role
    FROM employees e
    INNER JOIN departments d ON e.department_id = d.id
    INNER JOIN positions p ON e.position_id = p.id
    LEFT JOIN user_accounts u ON e.id = u.employee_id
    WHERE {$whereSql}
    ORDER BY d.code ASC, e.last_name ASC
";

$stmt = $db->prepare($listSql);
$stmt->execute($params);
$employees = $stmt->fetchAll();

// Add formatted full_name to each employee
foreach ($employees as &$emp) {
    $middleInitial = !empty($emp['middle_name']) ? ' ' . strtoupper(substr($emp['middle_name'], 0, 1)) . '.' : '';
    $suffixPart = !empty($emp['suffix']) ? ' ' . $emp['suffix'] : '';
    $emp['full_name'] = $emp['last_name'] . ', ' . $emp['first_name'] . $middleInitial . $suffixPart;
}
unset($emp);

// Also fetch departments and positions lookup for mobile filtering UI
$deptStmt = $db->query("SELECT id, code, name FROM departments ORDER BY code ASC");
$departments = $deptStmt->fetchAll();

$posStmt = $db->query("SELECT id, code, title, department_id, salary_scale, salary_grade FROM positions ORDER BY title ASC");
$positions = $posStmt->fetchAll();

// Summary stats
$summary = [
    'total_count'        => count($employees),
    'permanent_count'    => count(array_filter($employees, fn($e) => $e['employment_type'] === 'Permanent')),
    'contract_count'     => count(array_filter($employees, fn($e) => $e['employment_type'] === 'Contract')),
    'probationary_count' => count(array_filter($employees, fn($e) => $e['employment_type'] === 'Probationary')),
    'temporary_count'    => count(array_filter($employees, fn($e) => $e['employment_type'] === 'Temporary')),
    'casual_count'       => count(array_filter($employees, fn($e) => $e['employment_type'] === 'Temporary' || $e['employment_type'] === 'Contract')),
];

sendResponse(true, [
    'employees'   => $employees,
    'summary'     => $summary,
    'departments' => $departments,
    'positions'   => $positions,
    'country'     => 'Republic of Uganda',
    'currency'    => 'UGX'
], 'Uganda Local Government personnel retrieved successfully.');
