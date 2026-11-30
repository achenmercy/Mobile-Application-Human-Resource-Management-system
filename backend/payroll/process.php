<?php
/**
 * Republic of Uganda - Local Government HRIS
 * Process Payroll Endpoint (UGX Currency, NSSF 5%, Local Service Tax, URA PAYE)
 * POST /backend/payroll/process.php
 */

require_once __DIR__ . '/../config/database.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, null, 'Method not allowed. Use POST.', 405);
}

$input = getRequestBody();
$periodId = isset($input['payroll_period_id']) ? intval($input['payroll_period_id']) : null;
$processedBy = isset($input['processed_by']) ? intval($input['processed_by']) : null;

// Optional: create period on the fly if requested
$periodName = trim($input['name'] ?? '');
$startDate  = trim($input['start_date'] ?? '');
$endDate    = trim($input['end_date'] ?? '');
$payoutDate = trim($input['payout_date'] ?? '');

$db = Database::getConnection();

// Create new period if params provided and periodId is missing
if (!$periodId && !empty($periodName) && !empty($startDate) && !empty($endDate)) {
    $periodCode = 'UG-LG-' . date('Y-m', strtotime($startDate));
    $payoutDate = !empty($payoutDate) ? $payoutDate : $endDate;

    $stmt = $db->prepare("
        INSERT INTO payroll_periods (period_code, name, start_date, end_date, payout_date, currency, status, processed_by)
        VALUES (?, ?, ?, ?, ?, 'UGX', 'Processing', ?)
    ");
    $stmt->execute([$periodCode, $periodName, $startDate, $endDate, $payoutDate, $processedBy]);
    $periodId = $db->lastInsertId();
}

if (!$periodId) {
    sendResponse(false, null, 'Payroll period ID is required.', 400);
}

// Fetch period info
$periodStmt = $db->prepare("SELECT * FROM payroll_periods WHERE id = ?");
$periodStmt->execute([$periodId]);
$period = $periodStmt->fetch();

if (!$period) {
    sendResponse(false, null, 'Payroll period not found.', 404);
}

// Fetch all active civil service employees
$empStmt = $db->query("
    SELECT e.*, p.title AS position_title, d.code AS department_code 
    FROM employees e 
    JOIN positions p ON e.position_id = p.id
    JOIN departments d ON e.department_id = d.id
    WHERE e.status = 'Active'
");
$activeEmployees = $empStmt->fetchAll();

if (empty($activeEmployees)) {
    sendResponse(false, null, 'No active civil service personnel found to process.', 400);
}

$db->beginTransaction();

try {
    $processedCount = 0;
    $totalDisbursed = 0;

    $upsertStmt = $db->prepare("
        INSERT INTO payslips (
            payroll_period_id, employee_id, currency, basic_salary, pera_allowance, rata_allowance,
            gross_compensation, gsis_deduction, philhealth_deduction, pagibig_deduction,
            tax_deduction, other_deductions, total_deductions, net_pay, status, payment_method, remarks
        ) VALUES (
            ?, ?, 'UGX', ?, ?, ?,
            ?, ?, ?, ?,
            ?, ?, ?, ?, 'Certified', 'Stanbic Bank Uganda Direct EFT', ?
        )
        ON DUPLICATE KEY UPDATE
            currency = 'UGX',
            basic_salary = VALUES(basic_salary),
            pera_allowance = VALUES(pera_allowance),
            rata_allowance = VALUES(rata_allowance),
            gross_compensation = VALUES(gross_compensation),
            gsis_deduction = VALUES(gsis_deduction),
            philhealth_deduction = VALUES(philhealth_deduction),
            pagibig_deduction = VALUES(pagibig_deduction),
            tax_deduction = VALUES(tax_deduction),
            other_deductions = VALUES(other_deductions),
            total_deductions = VALUES(total_deductions),
            net_pay = VALUES(net_pay),
            status = 'Certified',
            payment_method = 'Stanbic Bank Uganda Direct EFT',
            remarks = VALUES(remarks)
    ");

    foreach ($activeEmployees as $emp) {
        $monthlyBasic = floatval($emp['basic_salary']);

        // Uganda Public Service Standard Allowances:
        // 1. Commuter Transport Facilitation Allowance (UGX 200,000)
        $transportAllowance = 200000.00;

        // 2. Responsibility / Executive Facilitation Allowance for Senior Directors (U1SE/U1/U2)
        $responsibilityAllowance = 0.00;
        $scale = strtoupper(trim($emp['salary_scale'] ?? ''));
        if ($scale === 'U1SE' || intval($emp['salary_grade']) === 1) {
            $responsibilityAllowance = 500000.00;
        } elseif ($scale === 'U2' || intval($emp['salary_grade']) === 2) {
            $responsibilityAllowance = 250000.00;
        }

        // Gross Compensation in UGX
        $gross = round($monthlyBasic + $transportAllowance + $responsibilityAllowance, 2);

        // Uganda Statutory Deductions:
        // 1. NSSF Employee Contribution: 5% of gross earnings
        $nssfEmployee = round($gross * 0.05, 2);

        // 2. Local Service Tax (LST): Mandatory Local Government statutory monthly deduction (UGX 25,000)
        $lstDeduction = 25000.00;

        // 3. Civil Service Welfare / Union Association Dues
        $welfareDeduction = 20000.00;

        // 4. Uganda Revenue Authority (URA) Graduated PAYE Income Tax Calculation
        // Taxable Income = Gross Earnings - NSSF 5% (NSSF is tax-deductible in Uganda)
        $taxableIncome = max(0, $gross - $nssfEmployee);

        $payeTax = 0.00;
        if ($taxableIncome <= 235000) {
            $payeTax = 0.00;
        } elseif ($taxableIncome <= 335000) {
            $payeTax = ($taxableIncome - 235000) * 0.10;
        } elseif ($taxableIncome <= 410000) {
            $payeTax = 10000 + (($taxableIncome - 335000) * 0.20);
        } elseif ($taxableIncome <= 10000000) {
            $payeTax = 25000 + (($taxableIncome - 410000) * 0.30);
        } else {
            // Above UGX 10,000,000: 30% of bracket + 40% of excess
            $payeTax = 2902000 + (($taxableIncome - 10000000) * 0.40);
        }
        $payeTax = round($payeTax, 2);

        $totalDeductions = round($nssfEmployee + $lstDeduction + $welfareDeduction + $payeTax, 2);
        $netPay = round($gross - $totalDeductions, 2);

        $remarks = "Uganda Local Government Monthly Payroll - {$emp['salary_scale']} - {$emp['employment_type']}";

        $upsertStmt->execute([
            $periodId,
            $emp['id'],
            $monthlyBasic,
            $transportAllowance,
            $responsibilityAllowance,
            $gross,
            $nssfEmployee,       // gsis_deduction column used for NSSF (5%)
            $lstDeduction,       // philhealth_deduction column used for Local Service Tax (LST)
            $welfareDeduction,   // pagibig_deduction column used for Welfare / Union Dues
            $payeTax,            // tax_deduction column used for URA PAYE
            0.00,
            $totalDeductions,
            $netPay,
            $remarks
        ]);

        $processedCount++;
        $totalDisbursed += $netPay;
    }

    // Update period status to Approved
    $upPeriod = $db->prepare("UPDATE payroll_periods SET status = 'Approved', processed_by = ? WHERE id = ?");
    $upPeriod->execute([$processedBy, $periodId]);

    logActivity($db, $processedBy, 'PAYROLL_PROCESSED', 'Payroll', "Uganda LG payroll processed for period ID {$periodId} ({$processedCount} payslips, Net: UGX " . number_format($totalDisbursed, 2) . ")");

    $db->commit();

    sendResponse(true, [
        'period_id'       => $periodId,
        'period_name'     => $period['name'],
        'currency'        => 'UGX',
        'processed_count' => $processedCount,
        'total_disbursed' => round($totalDisbursed, 2)
    ], "Payroll successfully calculated and certified for {$processedCount} personnel in Uganda Shillings (UGX).");

} catch (Exception $e) {
    $db->rollBack();
    sendResponse(false, null, 'Payroll processing error: ' . $e->getMessage(), 500);
}
