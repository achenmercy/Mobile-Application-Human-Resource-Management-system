<?php
/**
 * Republic of Uganda - Local Government HRIS
 * Payroll List & Payslip Lookup Endpoint (UGX Currency, NSSF, URA PAYE)
 * GET /backend/payroll/list.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed. Use GET.', 405);
}

$db = Database::getConnection();

$periodId     = isset($_GET['period_id']) && $_GET['period_id'] !== '' ? intval($_GET['period_id']) : null;
$employeeId   = isset($_GET['employee_id']) && $_GET['employee_id'] !== '' ? intval($_GET['employee_id']) : null;
$departmentId = isset($_GET['department_id']) && $_GET['department_id'] !== '' ? intval($_GET['department_id']) : null;
$payslipId    = isset($_GET['payslip_id']) && $_GET['payslip_id'] !== '' ? intval($_GET['payslip_id']) : null;

// Case 1: Fetch single payslip breakdown by ID
if ($payslipId) {
    $stmt = $db->prepare("
        SELECT 
            ps.*,
            pp.period_code,
            pp.name AS period_name,
            pp.start_date AS period_start,
            pp.end_date AS period_end,
            pp.payout_date,
            e.employee_no,
            e.ipps_no,
            e.nin,
            e.tin,
            e.nssf_no,
            e.first_name,
            e.middle_name,
            e.last_name,
            e.suffix,
            e.bank_name,
            e.bank_account_no,
            d.code AS department_code,
            d.name AS department_name,
            p.title AS position_title,
            e.salary_scale,
            e.salary_grade,
            e.salary_step
        FROM payslips ps
        INNER JOIN payroll_periods pp ON ps.payroll_period_id = pp.id
        INNER JOIN employees e ON ps.employee_id = e.id
        INNER JOIN departments d ON e.department_id = d.id
        INNER JOIN positions p ON e.position_id = p.id
        WHERE ps.id = ?
        LIMIT 1
    ");
    $stmt->execute([$payslipId]);
    $payslip = $stmt->fetch();

    if (!$payslip) {
        sendResponse(false, null, 'Payslip not found.', 404);
    }

    $middleInitial = !empty($payslip['middle_name']) ? ' ' . strtoupper(substr($payslip['middle_name'], 0, 1)) . '.' : '';
    $suffixPart = !empty($payslip['suffix']) ? ' ' . $payslip['suffix'] : '';
    $payslip['full_name'] = $payslip['last_name'] . ', ' . $payslip['first_name'] . $middleInitial . $suffixPart;

    sendResponse(true, $payslip, 'Uganda Local Government payslip retrieved successfully.');
}

// Fetch all available payroll periods for selector
$periodsStmt = $db->query("
    SELECT 
        pp.*,
        COUNT(ps.id) AS total_payslips,
        COALESCE(SUM(ps.gross_compensation), 0.00) AS period_gross,
        COALESCE(SUM(ps.total_deductions), 0.00) AS period_deductions,
        COALESCE(SUM(ps.net_pay), 0.00) AS period_net
    FROM payroll_periods pp
    LEFT JOIN payslips ps ON pp.id = ps.payroll_period_id
    GROUP BY pp.id
    ORDER BY pp.start_date DESC
");
$periods = $periodsStmt->fetchAll();

// Default to most recent period if none specified
if (!$periodId && !empty($periods) && !$employeeId) {
    $periodId = $periods[0]['id'];
}

// Fetch payslips matching filters
$whereClauses = ["1=1"];
$params = [];

if ($periodId) {
    $whereClauses[] = "ps.payroll_period_id = :period_id";
    $params[':period_id'] = $periodId;
}

if ($employeeId) {
    $whereClauses[] = "ps.employee_id = :emp_id";
    $params[':emp_id'] = $employeeId;
}

if ($departmentId) {
    $whereClauses[] = "e.department_id = :dept_id";
    $params[':dept_id'] = $departmentId;
}

$whereSql = implode(' AND ', $whereClauses);

$sql = "
    SELECT 
        ps.*,
        pp.period_code,
        pp.name AS period_name,
        pp.payout_date,
        e.employee_no,
        e.ipps_no,
        e.nin,
        e.tin,
        e.nssf_no,
        e.first_name,
        e.middle_name,
        e.last_name,
        e.suffix,
        e.salary_scale,
        e.bank_name,
        e.bank_account_no,
        d.code AS department_code,
        d.name AS department_name,
        p.title AS position_title
    FROM payslips ps
    INNER JOIN payroll_periods pp ON ps.payroll_period_id = pp.id
    INNER JOIN employees e ON ps.employee_id = e.id
    INNER JOIN departments d ON e.department_id = d.id
    INNER JOIN positions p ON e.position_id = p.id
    WHERE {$whereSql}
    ORDER BY d.code ASC, e.last_name ASC
";

$stmt = $db->prepare($sql);
$stmt->execute($params);
$payslips = $stmt->fetchAll();

$totalGross = 0;
$totalDeductions = 0;
$totalNet = 0;

foreach ($payslips as &$ps) {
    $middleInitial = !empty($ps['middle_name']) ? ' ' . strtoupper(substr($ps['middle_name'], 0, 1)) . '.' : '';
    $suffixPart = !empty($ps['suffix']) ? ' ' . $ps['suffix'] : '';
    $ps['full_name'] = $ps['last_name'] . ', ' . $ps['first_name'] . $middleInitial . $suffixPart;

    $totalGross += floatval($ps['gross_compensation']);
    $totalDeductions += floatval($ps['total_deductions']);
    $totalNet += floatval($ps['net_pay']);
}
unset($ps);

$totals = [
    'count'            => count($payslips),
    'currency'         => 'UGX',
    'total_gross'      => round($totalGross, 2),
    'total_deductions' => round($totalDeductions, 2),
    'total_net'        => round($totalNet, 2)
];

sendResponse(true, [
    'periods'          => $periods,
    'selected_period'  => $periodId,
    'currency'         => 'UGX',
    'payslips'         => $payslips,
    'totals'           => $totals
], 'Uganda Local Government payroll records retrieved successfully.');
