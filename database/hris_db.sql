-- =============================================================================
-- Republic of Uganda - Local Government Human Resources Information System (HRIS)
-- Database: hris_db
-- Target: MariaDB / MySQL 5.7+ / 8.0+
-- Designed for Uganda Ministry of Local Government & Public Service Commission
-- Kampala Capital City Local Government / District Local Government Administration
-- =============================================================================

CREATE DATABASE IF NOT EXISTS `hris_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `hris_db`;

SET FOREIGN_KEY_CHECKS = 0;
DROP VIEW IF EXISTS `vw_department_stats`;
DROP VIEW IF EXISTS `vw_payroll_overview`;
DROP VIEW IF EXISTS `vw_leave_summary`;
DROP VIEW IF EXISTS `vw_active_employees`;

DROP TABLE IF EXISTS `activity_logs`;
DROP TABLE IF EXISTS `payslips`;
DROP TABLE IF EXISTS `payroll_periods`;
DROP TABLE IF EXISTS `leave_requests`;
DROP TABLE IF EXISTS `employee_leave_balances`;
DROP TABLE IF EXISTS `leave_types`;
DROP TABLE IF EXISTS `user_accounts`;
DROP TABLE IF EXISTS `employees`;
DROP TABLE IF EXISTS `salary_grades`;
DROP TABLE IF EXISTS `positions`;
DROP TABLE IF EXISTS `departments`;
DROP TABLE IF EXISTS `statutory_benefits_config`;
SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 1. Departments / Directorates Table (Uganda Local Government Structure)
-- -----------------------------------------------------------------------------
CREATE TABLE `departments` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `name` VARCHAR(150) NOT NULL,
    `head_name` VARCHAR(120) NULL,
    `location` VARCHAR(150) NOT NULL DEFAULT 'District / City Hall Headquarters',
    `phone` VARCHAR(30) NULL,
    `email` VARCHAR(100) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 2. Positions Table (Uganda Public Service U-Scales)
-- -----------------------------------------------------------------------------
CREATE TABLE `positions` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(30) NOT NULL UNIQUE,
    `title` VARCHAR(150) NOT NULL,
    `department_id` INT NOT NULL,
    `salary_scale` VARCHAR(20) NOT NULL DEFAULT 'U4',
    `salary_grade` TINYINT NOT NULL DEFAULT 4,
    `educational_requirement` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_positions_dept` FOREIGN KEY (`department_id`) 
        REFERENCES `departments` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 3. Salary Scales Reference Table (Uganda Public Service Scales in UGX)
-- -----------------------------------------------------------------------------
CREATE TABLE `salary_grades` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `scale_code` VARCHAR(10) NOT NULL,
    `grade` TINYINT NOT NULL,
    `step` TINYINT NOT NULL DEFAULT 1,
    `monthly_rate` DECIMAL(12, 2) NOT NULL,
    `effective_year` SMALLINT NOT NULL DEFAULT 2026,
    UNIQUE KEY `uk_scale_step_year` (`scale_code`, `step`, `effective_year`),
    INDEX `idx_salary_grade` (`grade`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 4. Employees Table (Uganda Public Service 201 File Master Record)
-- -----------------------------------------------------------------------------
CREATE TABLE `employees` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `employee_no` VARCHAR(30) NOT NULL UNIQUE,
    `ipps_no` VARCHAR(30) NULL, -- Uganda Integrated Personnel and Payroll System No.
    `first_name` VARCHAR(60) NOT NULL,
    `middle_name` VARCHAR(60) NULL,
    `last_name` VARCHAR(60) NOT NULL,
    `suffix` VARCHAR(15) NULL,
    `gender` ENUM('Male', 'Female') NOT NULL,
    `birth_date` DATE NOT NULL,
    `civil_status` ENUM('Single', 'Married', 'Widowed', 'Divorced') NOT NULL DEFAULT 'Single',
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `phone` VARCHAR(30) NOT NULL,
    `district_of_origin` VARCHAR(100) NOT NULL DEFAULT 'Kampala',
    `address` VARCHAR(255) NOT NULL,
    `department_id` INT NOT NULL,
    `position_id` INT NOT NULL,
    `employment_type` ENUM('Permanent', 'Contract', 'Probationary', 'Temporary') NOT NULL DEFAULT 'Permanent',
    `salary_scale` VARCHAR(20) NOT NULL DEFAULT 'U4',
    `salary_grade` TINYINT NOT NULL DEFAULT 4,
    `salary_step` TINYINT NOT NULL DEFAULT 1,
    `basic_salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `date_hired` DATE NOT NULL,
    `date_confirmed` DATE NULL,
    `date_regularized` DATE NULL,
    `status` ENUM('Active', 'On Leave', 'Suspended', 'Seconded', 'Retired') NOT NULL DEFAULT 'Active',
    `nin` VARCHAR(30) NULL, -- Uganda National Identification Number (NIRA)
    `tin` VARCHAR(30) NULL, -- Uganda Revenue Authority (URA) TIN
    `nssf_no` VARCHAR(30) NULL, -- National Social Security Fund (NSSF) No.
    `gsis_bp` VARCHAR(30) NULL, -- Alias for backward compatibility
    `philhealth_no` VARCHAR(30) NULL, -- Alias for backward compatibility
    `pagibig_no` VARCHAR(30) NULL, -- Alias for backward compatibility
    `emergency_contact` VARCHAR(100) NULL,
    `emergency_phone` VARCHAR(30) NULL,
    `bank_name` VARCHAR(100) NOT NULL DEFAULT 'Stanbic Bank Uganda',
    `bank_account_no` VARCHAR(50) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_employees_department` FOREIGN KEY (`department_id`) 
        REFERENCES `departments` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT `fk_employees_position` FOREIGN KEY (`position_id`) 
        REFERENCES `positions` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX `idx_emp_no` (`employee_no`),
    INDEX `idx_emp_dept` (`department_id`),
    INDEX `idx_emp_type` (`employment_type`),
    INDEX `idx_emp_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 5. User Accounts Table
-- -----------------------------------------------------------------------------
CREATE TABLE `user_accounts` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `employee_id` INT NOT NULL UNIQUE,
    `username` VARCHAR(50) NOT NULL UNIQUE,
    `email` VARCHAR(100) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL,
    `role` ENUM('hr_admin', 'dept_head', 'employee') NOT NULL DEFAULT 'employee',
    `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
    `last_login` DATETIME NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_users_employee` FOREIGN KEY (`employee_id`) 
        REFERENCES `employees` (`id`) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 6. Leave Types Table (Uganda Public Service Standing Orders)
-- -----------------------------------------------------------------------------
CREATE TABLE `leave_types` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `code` VARCHAR(20) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `description` VARCHAR(255) NULL,
    `annual_days_credit` DECIMAL(6, 2) NOT NULL DEFAULT 30.00,
    `is_cumulative` TINYINT(1) NOT NULL DEFAULT 1,
    `is_payable` TINYINT(1) NOT NULL DEFAULT 0,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 7. Employee Leave Balances Table
-- -----------------------------------------------------------------------------
CREATE TABLE `employee_leave_balances` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `employee_id` INT NOT NULL,
    `leave_type_id` INT NOT NULL,
    `year` SMALLINT NOT NULL DEFAULT 2026,
    `total_credits` DECIMAL(6, 2) NOT NULL DEFAULT 30.00,
    `used_days` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `pending_days` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `remaining_days` DECIMAL(6, 2) NOT NULL DEFAULT 30.00,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_emp_leave_yr` (`employee_id`, `leave_type_id`, `year`),
    CONSTRAINT `fk_leave_bal_emp` FOREIGN KEY (`employee_id`) 
        REFERENCES `employees` (`id`) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT `fk_leave_bal_type` FOREIGN KEY (`leave_type_id`) 
        REFERENCES `leave_types` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 8. Leave Requests Table
-- -----------------------------------------------------------------------------
CREATE TABLE `leave_requests` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `application_no` VARCHAR(30) NOT NULL UNIQUE,
    `employee_id` INT NOT NULL,
    `leave_type_id` INT NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `days_requested` DECIMAL(6, 2) NOT NULL,
    `reason` TEXT NOT NULL,
    `status` ENUM('Pending', 'Approved', 'Rejected', 'Cancelled') NOT NULL DEFAULT 'Pending',
    `reviewed_by` INT NULL,
    `review_date` DATETIME NULL,
    `review_remarks` VARCHAR(255) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_leave_req_emp` FOREIGN KEY (`employee_id`) 
        REFERENCES `employees` (`id`) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT `fk_leave_req_type` FOREIGN KEY (`leave_type_id`) 
        REFERENCES `leave_types` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT `fk_leave_req_reviewer` FOREIGN KEY (`reviewed_by`) 
        REFERENCES `employees` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX `idx_leave_status` (`status`),
    INDEX `idx_leave_dates` (`start_date`, `end_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 9. Payroll Periods Table
-- -----------------------------------------------------------------------------
CREATE TABLE `payroll_periods` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `period_code` VARCHAR(30) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `start_date` DATE NOT NULL,
    `end_date` DATE NOT NULL,
    `payout_date` DATE NOT NULL,
    `currency` VARCHAR(10) NOT NULL DEFAULT 'UGX',
    `status` ENUM('Draft', 'Processing', 'Approved', 'Disbursed', 'Archived') NOT NULL DEFAULT 'Draft',
    `processed_by` INT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_period_processed_by` FOREIGN KEY (`processed_by`) 
        REFERENCES `employees` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 10. Payslips Table (Uganda Statutory Deductions in UGX)
-- -----------------------------------------------------------------------------
CREATE TABLE `payslips` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `payroll_period_id` INT NOT NULL,
    `employee_id` INT NOT NULL,
    `currency` VARCHAR(10) NOT NULL DEFAULT 'UGX',
    `basic_salary` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `pera_allowance` DECIMAL(12, 2) NOT NULL DEFAULT 200000.00, -- Transport / Commuter Allowance
    `rata_allowance` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,      -- Duty Facilitation / Responsibility Allowance
    `gross_compensation` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `gsis_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,       -- NSSF 5% Employee Contribution
    `philhealth_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00, -- Local Service Tax (LST)
    `pagibig_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,    -- Welfare / Union Dues
    `tax_deduction` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,        -- URA PAYE Withholding Tax
    `other_deductions` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `total_deductions` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `net_pay` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `status` ENUM('Generated', 'Certified', 'Released') NOT NULL DEFAULT 'Generated',
    `payment_method` VARCHAR(50) NOT NULL DEFAULT 'Stanbic Bank Direct EFT / Bank Transfer',
    `remarks` VARCHAR(255) NULL,
    `generated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY `uk_period_emp` (`payroll_period_id`, `employee_id`),
    CONSTRAINT `fk_payslip_period` FOREIGN KEY (`payroll_period_id`) 
        REFERENCES `payroll_periods` (`id`) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT `fk_payslip_emp` FOREIGN KEY (`employee_id`) 
        REFERENCES `employees` (`id`) ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX `idx_payslip_emp` (`employee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 11. Statutory Benefits & Policy Config (Uganda URA & NSSF Standard)
-- -----------------------------------------------------------------------------
CREATE TABLE `statutory_benefits_config` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `benefit_code` VARCHAR(20) NOT NULL UNIQUE,
    `name` VARCHAR(100) NOT NULL,
    `employee_rate_pct` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    `employer_rate_pct` DECIMAL(5, 2) NOT NULL DEFAULT 0.00,
    `fixed_amount` DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    `is_mandatory` TINYINT(1) NOT NULL DEFAULT 1,
    `ceiling_amount` DECIMAL(12, 2) NULL,
    `description` VARCHAR(255) NULL,
    `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- 12. Activity Logs Table
-- -----------------------------------------------------------------------------
CREATE TABLE `activity_logs` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `user_id` INT NULL,
    `action` VARCHAR(60) NOT NULL,
    `module` VARCHAR(50) NOT NULL,
    `description` TEXT NOT NULL,
    `ip_address` VARCHAR(45) NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_log_user` (`user_id`),
    INDEX `idx_log_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================================
-- TRIGGERS
-- =============================================================================

DELIMITER $$

-- Trigger 1: Increment pending leave days upon leave filing
DROP TRIGGER IF EXISTS `trg_leave_request_insert`$$
CREATE TRIGGER `trg_leave_request_insert`
AFTER INSERT ON `leave_requests`
FOR EACH ROW
BEGIN
    DECLARE v_year SMALLINT;
    SET v_year = YEAR(NEW.start_date);

    INSERT INTO `employee_leave_balances` 
        (`employee_id`, `leave_type_id`, `year`, `total_credits`, `used_days`, `pending_days`, `remaining_days`)
    VALUES 
        (NEW.employee_id, NEW.leave_type_id, v_year, 30.00, 0.00, NEW.days_requested, 30.00)
    ON DUPLICATE KEY UPDATE 
        `pending_days` = `pending_days` + NEW.days_requested;
END$$

-- Trigger 2: Update leave balances when request status changes (Approved / Rejected / Cancelled)
DROP TRIGGER IF EXISTS `trg_leave_status_update`$$
CREATE TRIGGER `trg_leave_status_update`
AFTER UPDATE ON `leave_requests`
FOR EACH ROW
BEGIN
    DECLARE v_year SMALLINT;
    SET v_year = YEAR(NEW.start_date);

    IF OLD.status = 'Pending' AND NEW.status = 'Approved' THEN
        UPDATE `employee_leave_balances`
        SET `pending_days` = GREATEST(0, `pending_days` - NEW.days_requested),
            `used_days` = `used_days` + NEW.days_requested,
            `remaining_days` = GREATEST(0, `remaining_days` - NEW.days_requested)
        WHERE `employee_id` = NEW.employee_id 
          AND `leave_type_id` = NEW.leave_type_id 
          AND `year` = v_year;
    
    ELSEIF OLD.status = 'Pending' AND NEW.status = 'Rejected' THEN
        UPDATE `employee_leave_balances`
        SET `pending_days` = GREATEST(0, `pending_days` - NEW.days_requested)
        WHERE `employee_id` = NEW.employee_id 
          AND `leave_type_id` = NEW.leave_type_id 
          AND `year` = v_year;

    ELSEIF OLD.status = 'Approved' AND NEW.status = 'Cancelled' THEN
        UPDATE `employee_leave_balances`
        SET `used_days` = GREATEST(0, `used_days` - OLD.days_requested),
            `remaining_days` = `remaining_days` + OLD.days_requested
        WHERE `employee_id` = NEW.employee_id 
          AND `leave_type_id` = NEW.leave_type_id 
          AND `year` = v_year;
    END IF;
END$$

-- Trigger 3: Initialize standard public service leave credits for new officers
DROP TRIGGER IF EXISTS `trg_employee_init_balances`$$
CREATE TRIGGER `trg_employee_init_balances`
AFTER INSERT ON `employees`
FOR EACH ROW
BEGIN
    DECLARE v_current_year SMALLINT;
    SET v_current_year = YEAR(CURRENT_DATE());

    INSERT IGNORE INTO `employee_leave_balances`
        (`employee_id`, `leave_type_id`, `year`, `total_credits`, `used_days`, `pending_days`, `remaining_days`)
    VALUES
        (NEW.id, 1, v_current_year, 30.00, 0.00, 0.00, 30.00), -- Annual Leave
        (NEW.id, 2, v_current_year, 30.00, 0.00, 0.00, 30.00), -- Sick Leave
        (NEW.id, 3, v_current_year, 60.00, 0.00, 0.00, 60.00), -- Maternity Leave
        (NEW.id, 4, v_current_year, 4.00,  0.00, 0.00, 4.00);  -- Paternity Leave
END$$

DELIMITER ;

-- =============================================================================
-- VIEWS
-- =============================================================================

CREATE OR REPLACE VIEW `vw_active_employees` AS
SELECT 
    e.id,
    e.employee_no,
    e.ipps_no,
    CONCAT(e.last_name, ', ', e.first_name, IF(e.middle_name IS NOT NULL AND e.middle_name != '', CONCAT(' ', SUBSTRING(e.middle_name, 1, 1), '.'), ''), IF(e.suffix IS NOT NULL AND e.suffix != '', CONCAT(' ', e.suffix), '')) AS full_name,
    e.first_name,
    e.last_name,
    e.gender,
    e.birth_date,
    e.civil_status,
    e.email,
    e.phone,
    e.district_of_origin,
    e.address,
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
    e.nin,
    e.tin,
    e.nssf_no,
    e.bank_name,
    e.bank_account_no,
    u.id AS user_account_id,
    u.username,
    u.role AS user_role,
    u.status AS user_status
FROM `employees` e
INNER JOIN `departments` d ON e.department_id = d.id
INNER JOIN `positions` p ON e.position_id = p.id
LEFT JOIN `user_accounts` u ON e.id = u.employee_id;

CREATE OR REPLACE VIEW `vw_leave_summary` AS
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
    lr.created_at,
    COALESCE(elb.remaining_days, 0) AS current_balance
FROM `leave_requests` lr
INNER JOIN `employees` e ON lr.employee_id = e.id
INNER JOIN `departments` d ON e.department_id = d.id
INNER JOIN `leave_types` lt ON lr.leave_type_id = lt.id
LEFT JOIN `employees` r ON lr.reviewed_by = r.id
LEFT JOIN `employee_leave_balances` elb ON (elb.employee_id = lr.employee_id AND elb.leave_type_id = lr.leave_type_id AND elb.year = YEAR(lr.start_date));

CREATE OR REPLACE VIEW `vw_payroll_overview` AS
SELECT 
    ps.id AS payslip_id,
    ps.payroll_period_id,
    pp.period_code,
    pp.name AS period_name,
    pp.start_date AS period_start,
    pp.end_date AS period_end,
    pp.payout_date,
    pp.currency,
    ps.employee_id,
    e.employee_no,
    e.ipps_no,
    CONCAT(e.last_name, ', ', e.first_name) AS employee_name,
    d.code AS department_code,
    d.name AS department_name,
    p.title AS position_title,
    e.salary_scale,
    e.employment_type,
    ps.basic_salary,
    ps.pera_allowance,
    ps.rata_allowance,
    ps.gross_compensation,
    ps.gsis_deduction,
    ps.philhealth_deduction,
    ps.pagibig_deduction,
    ps.tax_deduction,
    ps.other_deductions,
    ps.total_deductions,
    ps.net_pay,
    ps.status AS payslip_status,
    ps.payment_method,
    ps.generated_at
FROM `payslips` ps
INNER JOIN `payroll_periods` pp ON ps.payroll_period_id = pp.id
INNER JOIN `employees` e ON ps.employee_id = e.id
INNER JOIN `departments` d ON e.department_id = d.id
INNER JOIN `positions` p ON e.position_id = p.id;

CREATE OR REPLACE VIEW `vw_department_stats` AS
SELECT 
    d.id AS department_id,
    d.code AS department_code,
    d.name AS department_name,
    d.head_name,
    COUNT(e.id) AS total_employees,
    SUM(CASE WHEN e.employment_type = 'Permanent' THEN 1 ELSE 0 END) AS permanent_count,
    SUM(CASE WHEN e.employment_type = 'Contract' THEN 1 ELSE 0 END) AS contract_count,
    SUM(CASE WHEN e.employment_type = 'Temporary' THEN 1 ELSE 0 END) AS temporary_count,
    COALESCE(SUM(e.basic_salary), 0.00) AS total_monthly_basic,
    COALESCE((
        SELECT COUNT(*) 
        FROM `leave_requests` lr 
        JOIN `employees` emp ON lr.employee_id = emp.id 
        WHERE emp.department_id = d.id AND lr.status = 'Pending'
    ), 0) AS pending_leaves_count
FROM `departments` d
LEFT JOIN `employees` e ON d.id = e.department_id AND e.status = 'Active'
GROUP BY d.id, d.code, d.name, d.head_name;

-- =============================================================================
-- SEED DATA (Uganda Local Government Administration)
-- =============================================================================

-- Departments / Directorates
INSERT INTO `departments` (`id`, `code`, `name`, `head_name`, `location`, `phone`, `email`) VALUES
(1, 'DAHRM', 'Directorate of Administration & Human Resource Management', 'Dr. Amina Namubiru', '1st Floor, Main Administration Wing', '+256 414 123001', 'administration@localgov.go.ug'),
(2, 'DFEP',  'Directorate of Finance & Economic Planning (Treasury)', 'Hon. Patrick Okello', 'Ground Floor, Revenue Hall', '+256 414 123002', 'finance@localgov.go.ug'),
(3, 'DPHS',  'Directorate of Public Health & Environment Services', 'Dr. Grace Akello, MD', 'City Health Complex', '+256 414 123003', 'health@localgov.go.ug'),
(4, 'DETS',  'Directorate of Engineering & Technical Services', 'Engr. Joseph Mukasa', 'Works & Engineering Yard', '+256 414 123004', 'engineering@localgov.go.ug'),
(5, 'DEDU',  'Directorate of Education & Sports', 'Mr. Moses Ssemwogerere', '2nd Floor, Civic Block', '+256 414 123005', 'education@localgov.go.ug'),
(6, 'OCT',   'Office of the Town Clerk / Chief Administrative Officer', 'Hon. Charles Byaruhanga', 'Executive Chambers', '+256 414 123000', 'townclerk@localgov.go.ug');

-- Positions with Ugandan Public Service Scales
INSERT INTO `positions` (`id`, `code`, `title`, `department_id`, `salary_scale`, `salary_grade`, `educational_requirement`) VALUES
(1, 'DAHRM-DIR',  'Director, Administration & Human Resource Management', 1, 'U1SE', 1, 'Master\'s in HR Management / Public Administration'),
(2, 'DAHRM-PHRO', 'Principal Human Resource Officer', 1, 'U2', 2, 'Postgraduate Diploma in HRM + Bachelors'),
(3, 'DAHRM-HRO',  'Human Resource Officer (Personnel Officer)', 1, 'U4', 4, 'Bachelor\'s Degree in HRM or Social Sciences'),
(4, 'DFEP-DIR',   'Director of Finance & Local Government Treasury', 2, 'U1SE', 1, 'CPA (Uganda) / Master\'s in Finance'),
(5, 'DFEP-SACC',  'Senior Accountant / Chief Cashier', 2, 'U3', 3, 'B.Com / BBA Accounting + CPA Level II'),
(6, 'DPHS-SMO',   'Senior Medical Officer', 3, 'U3-Med', 3, 'MBChB Medicine + Registered with UMDPC'),
(7, 'DPHS-NSO',   'Nursing Officer', 3, 'U4-Med', 4, 'BS Nursing + Registered with UNMC'),
(8, 'DETS-SENG',  'Senior Civil Engineer (Infrastructure)', 4, 'U3-Eng', 3, 'BSc Civil Engineering + Registered with UERB'),
(9, 'DEDU-SEO',   'Senior Education Officer', 5, 'U3', 3, 'Bachelor of Education + Postgrad Dip in Ed. Admin'),
(10, 'GEN-RA',    'Records Assistant / Office Attendant', 1, 'U7', 7, 'Diploma in Records & Archives Management');

-- Salary Scales (Monthly Rates in Uganda Shillings - UGX)
INSERT INTO `salary_grades` (`scale_code`, `grade`, `step`, `monthly_rate`, `effective_year`) VALUES
('U1SE', 1, 1, 6500000.00, 2026),
('U1',   1, 1, 4800000.00, 2026),
('U2',   2, 1, 3400000.00, 2026),
('U3',   3, 1, 2400000.00, 2026),
('U4',   4, 1, 1500000.00, 2026),
('U5',   5, 1, 950000.00,  2026),
('U6',   6, 1, 650000.00,  2026),
('U7',   7, 1, 450000.00,  2026);

-- Leave Types (Uganda Public Service Standing Orders)
INSERT INTO `leave_types` (`id`, `code`, `name`, `description`, `annual_days_credit`, `is_cumulative`, `is_payable`) VALUES
(1, 'AL',  'Annual Leave', 'Standard annual leave for civil service personnel (30 working days).', 30.00, 1, 0),
(2, 'SL',  'Sick Leave', 'Medical leave granted upon formal certificate from a registered physician.', 30.00, 1, 0),
(3, 'ML',  'Maternity Leave', '60 working days paid maternity leave under Uganda Employment Act.', 60.00, 0, 0),
(4, 'PL',  'Paternity Leave', '4 working days paid paternity leave for married male officers.', 4.00, 0, 0),
(5, 'CL',  'Compassionate Leave', 'Leave for bereavement or urgent family emergencies.', 14.00, 0, 0),
(6, 'STL', 'Study Leave', 'Approved civil service training or professional development leave.', 90.00, 0, 0);

-- Statutory Benefits Configuration (Uganda NSSF, URA PAYE, LST)
INSERT INTO `statutory_benefits_config` (`id`, `benefit_code`, `name`, `employee_rate_pct`, `employer_rate_pct`, `fixed_amount`, `is_mandatory`, `ceiling_amount`, `description`) VALUES
(1, 'NSSF_MEMBER', 'NSSF Employee Contribution', 5.00, 10.00, 0.00, 1, NULL, 'Mandatory 5% employee and 10% employer share under NSSF Act.'),
(2, 'PAYE_TAX',    'Uganda Revenue Authority PAYE', 30.00, 0.00, 0.00, 1, NULL, 'Standard progressive PAYE income tax under URA Income Tax Act.'),
(3, 'LST_TAX',     'Local Service Tax (LST)', 0.00, 0.00, 25000.00, 1, NULL, 'Mandatory statutory monthly Local Service Tax deducted for Local Government.'),
(4, 'TRANS_ALLW',  'Civil Service Commuter Transport Allowance', 0.00, 0.00, 200000.00, 0, NULL, 'Monthly standard commuter transport facilitation.'),
(5, 'RESP_ALLW',   'Director Responsibility & Facilitation Allowance', 0.00, 0.00, 500000.00, 0, NULL, 'Monthly responsibility allowance for senior executive heads.');

-- Employees Master Data (Uganda Local Government Officers)
INSERT INTO `employees` (`id`, `employee_no`, `ipps_no`, `first_name`, `middle_name`, `last_name`, `suffix`, `gender`, `birth_date`, `civil_status`, `email`, `phone`, `district_of_origin`, `address`, `department_id`, `position_id`, `employment_type`, `salary_scale`, `salary_grade`, `salary_step`, `basic_salary`, `date_hired`, `date_confirmed`, `date_regularized`, `status`, `nin`, `tin`, `nssf_no`, `gsis_bp`, `philhealth_no`, `pagibig_no`, `emergency_contact`, `emergency_phone`, `bank_name`, `bank_account_no`) VALUES
(1, 'LG-2020-001', 'IPPS-100234', 'Amina', 'Kavuma', 'Namubiru', 'Dr.', 'Female', '1980-04-12', 'Married', 'admin.hr@localgov.go.ug', '+256 772 100001', 'Wakiso', 'Plot 45, Kyadondo Road, Nakasero, Kampala', 1, 1, 'Permanent', 'U1SE', 1, 1, 6500000.00, '2020-01-15', '2020-07-15', '2020-07-15', 'Active', 'CM8001234567AB', '1001234567', 'NSSF-10023456', 'NSSF-10023456', 'CM8001234567AB', '1001234567', 'Dr. David Namubiru (Spouse)', '+256 772 100002', 'Stanbic Bank Uganda', '9030012345678'),
(2, 'LG-2021-045', 'IPPS-100298', 'Patrick', 'Ocen', 'Okello', 'Hon.', 'Male', '1982-08-25', 'Married', 'treasurer.okello@localgov.go.ug', '+256 772 200045', 'Gulu', 'Plot 12, Lumumba Avenue, Kampala', 2, 4, 'Permanent', 'U1SE', 1, 1, 6500000.00, '2021-03-01', '2021-09-01', '2021-09-01', 'Active', 'CM8209876543CD', '1002987654', 'NSSF-10029876', 'NSSF-10029876', 'CM8209876543CD', '1002987654', 'Sarah Okello (Spouse)', '+256 772 200046', 'Centenary Bank Uganda', '3100023456789'),
(3, 'LG-2022-112', 'IPPS-100345', 'Brenda', 'Nanziri', 'Nakato', '', 'Female', '1995-11-14', 'Single', 'brenda.nakato@localgov.go.ug', '+256 772 300112', 'Mukono', 'Plot 88, Jinja Road, Bweyogerere, Wakiso', 1, 3, 'Permanent', 'U4', 4, 1, 1500000.00, '2022-06-15', '2022-12-15', '2022-12-15', 'Active', 'CF9503456789EF', '1003456789', 'NSSF-10034567', 'NSSF-10034567', 'CF9503456789EF', '1003456789', 'Grace Nanziri (Mother)', '+256 772 300113', 'Stanbic Bank Uganda', '9030034567890'),
(4, 'LG-2023-198', 'IPPS-100456', 'Joseph', 'Kato', 'Mukasa', 'Engr.', 'Male', '1987-02-18', 'Married', 'joseph.mukasa@localgov.go.ug', '+256 772 400198', 'Masaka', 'Plot 15, Entebbe Road, Lubowa', 4, 8, 'Permanent', 'U3', 3, 1, 2400000.00, '2023-02-01', '2023-08-01', '2023-08-01', 'Active', 'CM8704567890GH', '1004567890', 'NSSF-10045678', 'NSSF-10045678', 'CM8704567890GH', '1004567890', 'Harriet Mukasa (Spouse)', '+256 772 400199', 'DFCU Bank Uganda', '0188045678901'),
(5, 'LG-2024-305', 'IPPS-100567', 'Grace', 'Auma', 'Akello', 'Dr.', 'Female', '1985-06-30', 'Married', 'grace.akello@localgov.go.ug', '+256 772 500305', 'Lira', 'Plot 6, Mulago Hill Road, Kampala', 3, 6, 'Permanent', 'U3', 3, 1, 2400000.00, '2024-01-10', '2024-07-10', '2024-07-10', 'Active', 'CF8505678901IJ', '1005678901', 'NSSF-10056789', 'NSSF-10056789', 'CF8505678901IJ', '1005678901', 'Dr. Peter Akello (Spouse)', '+256 772 500306', 'Absa Bank Uganda', '6000056789012'),
(6, 'LG-2025-510', 'IPPS-100678', 'Ronald', 'Sserunjogi', 'Kato', '', 'Male', '1998-09-05', 'Single', 'ronald.kato@localgov.go.ug', '+256 772 600510', 'Mpigi', 'Plot 22, Bombo Road, Kawempe', 1, 10, 'Contract', 'U7', 7, 1, 450000.00, '2025-03-01', NULL, NULL, 'Active', 'CM9806789012KL', '1006789012', 'NSSF-10067890', 'NSSF-10067890', 'CM9806789012KL', '1006789012', 'Esther Kato (Sister)', '+256 772 600511', 'Centenary Bank Uganda', '3100067890123');

-- User Accounts
-- Password for admin_hr: Admin@123
-- Password for depthead_treasury: DeptHead@123
-- Password for staff_maria & staff_brenda: Staff@123
INSERT INTO `user_accounts` (`id`, `employee_id`, `username`, `email`, `password_hash`, `role`, `status`) VALUES
(1, 1, 'admin_hr', 'admin.hr@localgov.go.ug', '$2y$10$At9WtB6vx0z5IV67bRPNpeD6xT2RlkV9LD9t0EU40lRZ3DZcmuZJK', 'hr_admin', 'Active'),
(2, 2, 'depthead_treasury', 'treasurer.okello@localgov.go.ug', '$2y$10$.1msBSkxcyYBvb37fPJcSeTwGToKNODh3mb8n5LVehp7i/irgtr5e', 'dept_head', 'Active'),
(3, 3, 'staff_maria', 'brenda.nakato@localgov.go.ug', '$2y$10$kuimuC8KzHfdtiKx/3fdl..6seDwobx31P4t/Oe5tLOS55CVPrq2S', 'employee', 'Active');

-- Initial Leave Balances for Year 2026 (Uganda Standing Orders: 30 Annual Leave, 30 Sick Leave)
INSERT INTO `employee_leave_balances` (`employee_id`, `leave_type_id`, `year`, `total_credits`, `used_days`, `pending_days`, `remaining_days`) VALUES
-- Dr. Amina Namubiru (Admin)
(1, 1, 2026, 30.00, 3.00, 0.00, 27.00),
(1, 2, 2026, 30.00, 0.00, 0.00, 30.00),
-- Hon. Patrick Okello (Dept Head)
(2, 1, 2026, 30.00, 2.00, 0.00, 28.00),
(2, 2, 2026, 30.00, 0.00, 0.00, 30.00),
-- Brenda Nakato (Staff)
(3, 1, 2026, 30.00, 4.00, 2.00, 24.00),
(3, 2, 2026, 30.00, 1.00, 0.00, 29.00),
-- Joseph Mukasa
(4, 1, 2026, 30.00, 0.00, 0.00, 30.00),
(4, 2, 2026, 30.00, 0.00, 0.00, 30.00),
-- Grace Akello
(5, 1, 2026, 30.00, 0.00, 0.00, 30.00),
(5, 2, 2026, 30.00, 0.00, 0.00, 30.00),
-- Ronald Kato
(6, 1, 2026, 21.00, 0.00, 0.00, 21.00),
(6, 2, 2026, 21.00, 0.00, 0.00, 21.00)
ON DUPLICATE KEY UPDATE 
    `total_credits` = VALUES(`total_credits`),
    `used_days` = VALUES(`used_days`),
    `pending_days` = VALUES(`pending_days`),
    `remaining_days` = VALUES(`remaining_days`);

-- Leave Requests
INSERT INTO `leave_requests` (`id`, `application_no`, `employee_id`, `leave_type_id`, `start_date`, `end_date`, `days_requested`, `reason`, `status`, `reviewed_by`, `review_date`, `review_remarks`) VALUES
(1, 'LV-2026-0001', 3, 1, '2026-08-10', '2026-08-14', 4.00, 'Annual rest and personal travel to Jinja.', 'Approved', 1, '2026-08-05 14:30:00', 'Approved per Public Service Standing Orders.'),
(2, 'LV-2026-0002', 3, 2, '2026-08-22', '2026-08-22', 1.00, 'Medical review at Mulago National Referral Hospital.', 'Approved', 1, '2026-08-23 09:15:00', 'Medical certificate noted.'),
(3, 'LV-2026-0003', 3, 1, '2026-10-01', '2026-10-02', 2.00, 'Family commitment in Mukono District.', 'Pending', NULL, NULL, NULL),
(4, 'LV-2026-0004', 2, 1, '2026-07-15', '2026-07-16', 2.00, 'Attending graduation ceremony in Gulu.', 'Approved', 1, '2026-07-10 11:00:00', 'Approved by Chief Administrative Officer.'),
(5, 'LV-2026-0005', 6, 1, '2026-09-18', '2026-09-19', 2.00, 'Personal private affairs.', 'Rejected', 1, '2026-09-17 16:45:00', 'Urgent council records audit in progress.');

-- Payroll Periods (Monthly Local Government Cutoffs in UGX)
INSERT INTO `payroll_periods` (`id`, `period_code`, `name`, `start_date`, `end_date`, `payout_date`, `currency`, `status`, `processed_by`) VALUES
(1, '2026-08', 'August 2026 Public Service Payroll', '2026-08-01', '2026-08-31', '2026-08-28', 'UGX', 'Disbursed', 1),
(2, '2026-09', 'September 2026 Public Service Payroll', '2026-09-01', '2026-09-30', '2026-09-28', 'UGX', 'Approved', 1);

-- Payslips for Period 2 (September 2026 - Monthly Public Service Payroll in UGX)
-- NSSF: 5% employee; LST: UGX 25,000; Transport Allw: UGX 200,000; Responsibility Allw: UGX 500,000
-- PAYE: URA Progressive tax calculation
INSERT INTO `payslips` (`id`, `payroll_period_id`, `employee_id`, `currency`, `basic_salary`, `pera_allowance`, `rata_allowance`, `gross_compensation`, `gsis_deduction`, `philhealth_deduction`, `pagibig_deduction`, `tax_deduction`, `other_deductions`, `total_deductions`, `net_pay`, `status`, `payment_method`, `remarks`) VALUES
-- Dr. Amina Namubiru: Basic 6,500,000, Transport 200,000, Responsibility 500,000 -> Gross 7,200,000 | NSSF 325,000, LST 25,000, PAYE 1,970,500 -> Total Ded 2,320,500 -> Net 4,879,500
(1, 2, 1, 'UGX', 6500000.00, 200000.00, 500000.00, 7200000.00, 325000.00, 25000.00, 0.00, 1970500.00, 0.00, 2320500.00, 4879500.00, 'Certified', 'Stanbic Bank Direct EFT', 'Public Service Payroll U1SE with Responsibility Allowance'),
-- Hon. Patrick Okello: Basic 6,500,000, Transport 200,000, Responsibility 500,000 -> Gross 7,200,000 | Net 4,879,500
(2, 2, 2, 'UGX', 6500000.00, 200000.00, 500000.00, 7200000.00, 325000.00, 25000.00, 0.00, 1970500.00, 0.00, 2320500.00, 4879500.00, 'Certified', 'Centenary Bank EFT', 'Public Service Payroll U1SE with Treasury Facilitation'),
-- Brenda Nakato: Basic 1,500,000, Transport 200,000 -> Gross 1,700,000 | NSSF 75,000, LST 25,000, PAYE 320,500 -> Total Ded 420,500 -> Net 1,279,500
(3, 2, 3, 'UGX', 1500000.00, 200000.00, 0.00, 1700000.00, 75000.00, 25000.00, 0.00, 320500.00, 0.00, 420500.00, 1279500.00, 'Certified', 'Stanbic Bank Direct EFT', 'Public Service Payroll U4 Scale'),
-- Engr. Joseph Mukasa: Basic 2,400,000, Transport 200,000 -> Gross 2,600,000 | NSSF 120,000, LST 25,000, PAYE 590,500 -> Total Ded 735,500 -> Net 1,864,500
(4, 2, 4, 'UGX', 2400000.00, 200000.00, 0.00, 2600000.00, 120000.00, 25000.00, 0.00, 590500.00, 0.00, 735500.00, 1864500.00, 'Certified', 'DFCU Bank EFT', 'Public Service Payroll U3-Eng Scale'),
-- Dr. Grace Akello: Basic 2,400,000, Transport 200,000 -> Gross 2,600,000 | Net 1,864,500
(5, 2, 5, 'UGX', 2400000.00, 200000.00, 0.00, 2600000.00, 120000.00, 25000.00, 0.00, 590500.00, 0.00, 735500.00, 1864500.00, 'Certified', 'Absa Bank Uganda EFT', 'Public Service Payroll U3-Med Scale'),
-- Ronald Kato: Basic 450,000, Transport 100,000 -> Gross 550,000 | NSSF 22,500, LST 10,000, PAYE 42,000 -> Total Ded 74,500 -> Net 475,500
(6, 2, 6, 'UGX', 450000.00, 100000.00, 0.00, 550000.00, 22500.00, 10000.00, 0.00, 42000.00, 0.00, 74500.00, 475500.00, 'Certified', 'Centenary Bank EFT', 'Public Service Support Staff Payroll U7');

-- Activity Log Seed
INSERT INTO `activity_logs` (`user_id`, `action`, `module`, `description`, `ip_address`) VALUES
(1, 'SYSTEM_INIT', 'Core', 'Uganda Local Government HRIS Database schema initialized with Ministry of Local Government standards.', '127.0.0.1'),
(1, 'LOGIN_SUCCESS', 'Auth', 'Officer Dr. Amina Namubiru logged into Public Service Portal.', '127.0.0.1'),
(1, 'PAYROLL_GENERATED', 'Payroll', 'Public Service Payroll Period 2026-09 approved and transmitted to Bank of Uganda / Commercial Banks.', '127.0.0.1');
