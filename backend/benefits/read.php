<?php
/**
 * Republic of Uganda - Local Government HRIS
 * Statutory Benefits, Salary Scales & Reference Data Endpoint (UGX Currency)
 * GET /backend/benefits/read.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendResponse(false, null, 'Method not allowed. Use GET.', 405);
}

$db = Database::getConnection();
$employeeId = isset($_GET['employee_id']) && $_GET['employee_id'] !== '' ? intval($_GET['employee_id']) : null;

// Fetch statutory configurations
$statStmt = $db->query("SELECT * FROM statutory_benefits_config ORDER BY id ASC");
$statutory = $statStmt->fetchAll();

// Fetch salary grades schedule
$sgStmt = $db->query("SELECT * FROM salary_grades ORDER BY grade ASC, step ASC");
$salaryGrades = $sgStmt->fetchAll();

// Fetch leave types (Uganda Public Service Standing Orders)
$leaveStmt = $db->query("SELECT * FROM leave_types ORDER BY id ASC");
$leaveTypes = $leaveStmt->fetchAll();

// Fetch department list
$deptStmt = $db->query("SELECT * FROM vw_department_stats");
$departmentStats = $deptStmt->fetchAll();

$personalBenefits = null;

// If employee_id provided, calculate specific statutory shares in UGX
if ($employeeId) {
    $empStmt = $db->prepare("
        SELECT 
            e.*,
            p.title AS position_title,
            d.code AS department_code,
            d.name AS department_name
        FROM employees e
        JOIN positions p ON e.position_id = p.id
        JOIN departments d ON e.department_id = d.id
        WHERE e.id = ?
    ");
    $empStmt->execute([$employeeId]);
    $employee = $empStmt->fetch();

    if ($employee) {
        $monthlyBasic = floatval($employee['basic_salary']);
        $transportAllowance = 200000.00;
        
        $responsibilityAllowance = 0.00;
        $scale = strtoupper(trim($employee['salary_scale'] ?? ''));
        if ($scale === 'U1SE' || intval($employee['salary_grade']) === 1) {
            $responsibilityAllowance = 500000.00;
        } elseif ($scale === 'U2' || intval($employee['salary_grade']) === 2) {
            $responsibilityAllowance = 250000.00;
        }

        $gross = $monthlyBasic + $transportAllowance + $responsibilityAllowance;

        // Uganda NSSF: 5% employee, 10% government employer share
        $nssfEmployeeShare = round($gross * 0.05, 2);
        $nssfEmployerShare = round($gross * 0.10, 2);

        // Local Service Tax (LST)
        $lstMonthly = 25000.00;

        // Welfare / Union
        $welfareMonthly = 20000.00;

        // URA PAYE Graduated Income Tax
        $taxable = max(0, $gross - $nssfEmployeeShare);
        $payeTax = 0.00;
        if ($taxable <= 235000) {
            $payeTax = 0.00;
        } elseif ($taxable <= 335000) {
            $payeTax = ($taxable - 235000) * 0.10;
        } elseif ($taxable <= 410000) {
            $payeTax = 10000 + (($taxable - 335000) * 0.20);
        } elseif ($taxable <= 10000000) {
            $payeTax = 25000 + (($taxable - 410000) * 0.30);
        } else {
            $payeTax = 2902000 + (($taxable - 10000000) * 0.40);
        }
        $payeTax = round($payeTax, 2);

        $totalMonthlyDeductions = round($nssfEmployeeShare + $lstMonthly + $welfareMonthly + $payeTax, 2);
        $netMonthly = round($gross - $totalMonthlyDeductions, 2);

        $personalBenefits = [
            'employee_id'            => $employee['id'],
            'employee_no'            => $employee['employee_no'],
            'currency'               => 'UGX',
            'monthly_basic'          => $monthlyBasic,
            'transport_allowance'    => $transportAllowance,
            'responsibility_allw'    => $responsibilityAllowance,
            'gross_monthly'          => $gross,
            'nssf_employee_share'    => $nssfEmployeeShare,
            'nssf_employer_share'    => $nssfEmployerShare,
            'lst_monthly'            => $lstMonthly,
            'welfare_monthly'        => $welfareMonthly,
            'paye_tax_monthly'       => $payeTax,
            'total_employee_deduct'  => $totalMonthlyDeductions,
            'net_monthly'            => $netMonthly,
            'nin'                    => $employee['nin'],
            'ipps_no'                => $employee['ipps_no'],
            'nssf_no'                => $employee['nssf_no'],
            'tin'                    => $employee['tin'],
            'salary_scale'           => $employee['salary_scale'],
            'bank_name'              => $employee['bank_name'],
            'bank_account_no'        => $employee['bank_account_no'],
            // Aliases for backward compatibility
            'pera_monthly'           => $transportAllowance,
            'rata_monthly'           => $responsibilityAllowance,
            'gsis_employee_share'    => $nssfEmployeeShare,
            'gsis_employer_share'    => $nssfEmployerShare,
            'philhealth_emp_share'   => $lstMonthly,
            'philhealth_gov_share'   => 0.00,
            'pagibig_employee_share' => $welfareMonthly,
            'pagibig_employer_share' => 0.00,
            'gsis_bp'                => $employee['nssf_no'],
            'philhealth_no'          => $employee['nin'],
            'pagibig_no'             => $employee['ipps_no']
        ];
    }
}

sendResponse(true, [
    'statutory_benefits' => $statutory,
    'salary_grades'      => $salaryGrades,
    'leave_types'        => $leaveTypes,
    'department_stats'   => $departmentStats,
    'personal_benefits'  => $personalBenefits,
    'country'            => 'Republic of Uganda',
    'currency'           => 'UGX'
], 'Uganda Local Government benefits and statutory reference data retrieved successfully.');
