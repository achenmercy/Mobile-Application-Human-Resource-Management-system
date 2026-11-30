# Local Government Human Resources Information System

A mobile-first Human Resources Information System (HRIS) prototype for Uganda
local government and public-service workflows. The project combines an Expo /
React Native application, a plain-PHP JSON API, and a MySQL/MariaDB database.
The interface and sample data use Uganda civil-service terminology and UGX.

## What the system does

After sign-in, the mobile application provides four main areas:

- **Overview dashboard** — shows the signed-in officer's profile and salary
  scale, personnel totals, pending leave, payroll totals, directorate
  distribution, and shortcuts to the other sections.
- **Personnel directory** — searches employees by name, employee number, NIN,
  IPPS number, email, or position; filters by department; displays employee
  profile details, leave balances, and recent payslips; and lets HR
  administrators register an employee.
- **Leave administration** — lists leave requests and filters them by status.
  Employees can submit a request with leave type, dates, number of working
  days, and reason. HR administrators and department heads can review pending
  requests and approve or reject them. Leave balances are maintained by
  database triggers.
- **Payroll and payslips** — displays payroll periods and payslips, including
  gross pay, deductions, and net pay. HR administrators can create or select a
  payroll period and process payroll for active employees.

The payroll endpoint applies the allowances and deductions currently encoded
in the PHP implementation, including transport and responsibility allowances,
NSSF, Local Service Tax, welfare/union dues, and graduated PAYE. Treat these
amounts and rules as prototype business logic: verify them with the appropriate
Ugandan authorities before relying on them for real payroll.

The API also exposes statutory benefits and reference data, including salary
grades, leave types, department statistics, and employee-specific benefit
calculations.

> **Scope note:** QR codes are not an HRIS feature. An Expo QR code, if
> generated, is only a development link for opening the mobile app in Expo Go.

## Technology

- **Mobile:** React Native 0.88, React 19, Expo SDK 58 (`expo` 58.0.5)
- **Backend:** PHP with PDO and JSON responses
- **Database:** MySQL or MariaDB, using InnoDB and `utf8mb4`
- **Local development environment:** XAMPP (Apache, PHP, MySQL/MariaDB)

## Project layout

```text
.
├── backend/
│   ├── auth/                 # Sign-in endpoint
│   ├── benefits/             # Benefits and reference data
│   ├── config/               # PDO connection and shared API helpers
│   ├── employees/            # Employee list, details, and creation
│   ├── payroll/              # Payroll list, payslip lookup, and processing
│   └── vacations/            # Leave list, filing, and review
├── database/
│   └── hris_db.sql           # Schema, views, triggers, and sample data
├── mobile/
│   ├── src/api/              # API configuration and endpoint clients
│   ├── src/components/       # Shared UI components
│   ├── src/context/          # Authentication/session state
│   ├── src/screens/          # Dashboard, directory, leave, login, payroll
│   ├── App.js                # App navigation and providers
│   └── app.json              # Expo configuration (SDK 58)
├── package.json              # Root convenience scripts
└── README.md
```

## Requirements

- Node.js and npm
- PHP with PDO MySQL enabled
- MySQL or MariaDB
- Apache and MySQL/MariaDB running (for example, from XAMPP)
- Expo Go for running the project on a physical phone

## Local setup

### 1. Place the project under XAMPP

The expected Windows location is:

```text
C:\xampp\htdocs\Human Resource Information System
```

The PHP API is served from:

```text
http://localhost/Human%20Resource%20Information%20System/backend
```

### 2. Create and seed the database

In phpMyAdmin, import `database/hris_db.sql`, or run it with the MySQL/MariaDB
client. The script creates the `hris_db` database, tables, views, triggers, and
sample records.

> **Warning:** The SQL script drops and recreates the HRIS tables and views
> before loading sample data. Do not import it into a database containing data
> you need. Back up important data first.

The default PHP connection settings are in
`backend/config/database.php`: host `localhost`, database `hris_db`, username
`root`, and a blank password. Change these settings to match your local
database account.

### 3. Start the mobile app

From the project root:

```powershell
npm start
```

This delegates to the mobile package. Alternatively:

```powershell
Set-Location "C:\xampp\htdocs\Human Resource Information System\mobile"
npm install
npx expo start --lan
```

Use the Expo Go app to scan the QR code shown by Expo. The phone and computer
must be on the same reachable network. If the API cannot be reached from a
phone, verify Windows Firewall and Apache access, then update the host in the
login screen's **Server Configuration** or change the fallback host in
`mobile/src/api/apiConfig.js`.

The mobile app defaults to Expo's detected host when available and currently
uses `192.168.14.251` as its fallback. That address is specific to a local
network and may need to be changed on another computer or Wi-Fi network. For
web, the API client uses `localhost`.

Root convenience commands:

| Command | Action |
| --- | --- |
| `npm start` | Start Expo for the mobile app |
| `npm run mobile` | Start Expo for the mobile app |
| `npm run android` | Start Expo with the Android target |
| `npm run ios` | Start Expo with the iOS target |
| `npm run web` | Start Expo for web |

Run `npx expo` from the `mobile` folder if you want to invoke the locally
installed Expo CLI directly. The root package does not declare Expo itself.

## PHP API

All endpoints are under
`/Human%20Resource%20Information%20System/backend`. Requests and responses use
JSON unless otherwise noted. Successful responses generally contain
`success`, `message`, `timestamp`, and (when applicable) `data`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/auth/login.php` | Verify username/email and password; return user details and a generated token |
| `GET` | `/employees/read.php` | List/search/filter employees; accepts `search`, `department_id`, `employment_type`, and `status` |
| `GET` | `/employees/read.php?id={id}` | Return one employee profile with current-year leave balances and recent payslips |
| `GET` | `/employees/read.php?employee_no={number}` | Look up an employee by employee number |
| `POST` | `/employees/create.php` | Create an employee and, by default, a linked account and current-year leave balances |
| `GET` | `/vacations/list.php` | List leave requests; accepts `employee_id`, `department_id`, and `status` filters |
| `POST` | `/vacations/create.php` | File a leave request |
| `POST` | `/vacations/update_status.php` | Approve, reject, or cancel a leave request |
| `GET` | `/payroll/list.php` | List payroll periods and payslips; accepts `period_id`, `employee_id`, or `department_id` |
| `GET` | `/payroll/list.php?payslip_id={id}` | Return one payslip |
| `POST` | `/payroll/process.php` | Process payroll for active employees for an existing or newly supplied period |
| `GET` | `/benefits/read.php` | Return statutory benefits, salary grades, leave types, and department statistics |
| `GET` | `/benefits/read.php?employee_id={id}` | Also calculate employee-specific benefit figures |

The benefits endpoint can be used as a basic connection check:

```text
http://localhost/Human%20Resource%20Information%20System/backend/benefits/read.php
```

## Database contents

The SQL file defines these primary tables:

- `departments`, `positions`, and `salary_grades`
- `employees` and `user_accounts`
- `leave_types`, `employee_leave_balances`, and `leave_requests`
- `payroll_periods` and `payslips`
- `statutory_benefits_config` and `activity_logs`

It also defines reporting views for active employees, leave summaries, payroll
overviews, and department statistics. Database triggers initialize employee
leave balances and adjust balances when leave requests are filed or reviewed.
The SQL file includes sample organizations, employee records, accounts, leave
requests, and payroll data for development.

## Roles

The database and application recognize three role values:

- `hr_admin` — HR administration, employee enrolment, and payroll actions
- `dept_head` — department-level leave review
- `employee` — employee self-service workflows such as filing leave and
  viewing personal payroll information

The current mobile interface uses the role to show or filter some screens and
actions. The login endpoint returns a generated token, but the other PHP API
endpoints do not currently validate that token or enforce authorization
server-side. Do not expose this prototype to an untrusted network or use it for
real employee records until server-side authentication and authorization have
been implemented.

## Development and security notes

- The login screen contains demo profile presets. Remove or replace them before
  deploying or sharing a build.
- The default database connection uses the local `root` account with a blank
  password. Use a dedicated least-privilege database account and non-default
  secrets outside local development.
- Do not commit real credentials, employee data, or `.env` files.
- The API currently sends permissive CORS headers. Restrict allowed origins
  before deployment.
- The PHP API uses prepared statements for its parameterized queries and
  `password_verify` for login password checks.
- Requests from physical devices use the computer's LAN address; `localhost`
  on a phone refers to the phone itself, not the XAMPP computer.

## Current limitations

- The app is a prototype with sample data and embedded business rules.
- Role checks are primarily in the client UI; the API does not enforce them.
- Session token validation, hardened production secrets, and production
  deployment configuration still need implementation.
- No attendance, recruitment workflow, document upload, or in-app QR
  attendance feature is currently implemented.
