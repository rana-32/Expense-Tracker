# Personal Expense Tracker

A modern, responsive personal finance application for tracking income,
expenses, budgets, and personal debts and lending. The application is
designed to run entirely in the browser, with **LocalStorage** as its
only persistent data store.

## Features

### Expense Tracking

-   Record and manage personal expenses.
-   Organize transactions by category.
-   Review and monitor spending.
-   Keep expense calculations separate from debt and lending activity.

### Income Tracking

-   Record and manage regular income.
-   Review income transactions and summaries.
-   Borrowed money and repayments are not treated as regular income.

### Debt & Lending Management

Track money you owe to others and money others owe you.

#### I Owe Others

Maintain records of money borrowed from other people, including: -
Person's name - Borrowed amount and borrowing date - Amount repaid and
remaining balance - Optional notes

#### Others Owe Me

Maintain records of money lent to other people, including: - Person's
name - Lent amount and lending date - Amount received back and remaining
balance - Optional notes

#### Payments and History

-   Add, edit, and delete debt or lending records.
-   Record partial repayments and partial payments received.
-   Keep payment histories separate for each record.
-   Automatically calculate outstanding balances.
-   Display **Pending**, **Partially Paid**, or **Paid** status.
-   Prevent a payment from exceeding the outstanding balance.
-   Support multiple records for the same person.

#### Debt & Lending Dashboard

View summaries for: - Total amount you owe - Total amount others owe
you - Total amount repaid - Total amount received back

The dashboard can also show recent transactions, pending payments, and
person-wise outstanding balances.

#### Search, Filters, and Sorting

-   Search by person's name.
-   Filter by debt/lending category and payment status.
-   Filter records by date.
-   Sort by highest outstanding balance, newest, or oldest.

### Data Export and Import

-   Export application data as JSON.
-   Import previously exported JSON data.
-   Include debt, lending, and payment-history records in exports and
    imports.
-   Preserve existing application data when integrating the new feature.

## Technology Stack

The project uses JavaScript only.

-   **Frontend:** React.js or Next.js (JavaScript)
-   **Language:** JavaScript (`.js` and `.jsx`)
-   **Markup:** HTML5
-   **Styling:** CSS3 and/or Tailwind CSS
-   **Charts:** Recharts or Chart.js (if used)
-   **Icons:** Lucide React (if used)
-   **Persistence:** Browser LocalStorage

> TypeScript, `.ts`/`.tsx` files, backend services, and external
> databases are not part of this project. LocalStorage is the only
> persistent storage layer.

## Architecture and Data Storage

The application should follow the existing project architecture and
reuse its current components, design system, and LocalStorage utilities.

Suggested LocalStorage keys for Debt & Lending:

``` text
expenseTracker_debts
expenseTracker_lendings
expenseTracker_debtPayments
```

All debt and lending calculations should remain separate from regular
income and expense calculations.

### Financial Calculation Rules

For borrowed money:

``` text
Remaining Debt = Total Borrowed - Total Repaid
```

For lent money:

``` text
Remaining Receivable = Total Lent - Total Received Back
```

Financial classification rules:

-   Borrowed money is **not** regular income.
-   Lent money is **not** a regular expense.
-   Repayments are **not** regular expenses.
-   Money received back is **not** new income.

Balances and dashboard summaries should update after each relevant
operation.

## Getting Started

The exact commands depend on the existing project setup. For a typical
React or Next.js project:

1.  Clone the repository:

    ``` bash
    git clone <your-repository-url>
    ```

2.  Open the project directory:

    ``` bash
    cd <project-directory>
    ```

3.  Install dependencies:

    ``` bash
    npm install
    ```

4.  Start the development server using the script configured in
    `package.json`:

    ``` bash
    npm run dev
    ```

5.  Open the local URL printed in your terminal.

If the project uses a different development command, follow the scripts
listed in `package.json`.

## Project Requirements

-   Use JavaScript only; use `.js` and `.jsx` files.
-   Do not introduce TypeScript or `.ts`/`.tsx` files.
-   Do not add a backend or database.
-   Use browser LocalStorage for persistent data.
-   Keep the application responsive across desktop, tablet, and mobile
    screens.
-   Reuse the existing UI and application architecture.
-   Do not redesign or replace existing features when adding new
    functionality.

## Data and Privacy

Application data is stored in the browser's LocalStorage on the device
and browser profile being used. Clearing browser site data can
permanently remove locally stored records. Export important data
regularly and keep JSON backups in a safe location.

## Contributing

1.  Create a feature branch.
2.  Make focused changes that follow the existing project structure and
    style.
3.  Test all affected features, including existing expense and income
    workflows.
4.  Verify LocalStorage persistence and JSON import/export.
5.  Submit a pull request describing the changes.

## License

Add the license that applies to this repository. If no license has been
selected, the project should be treated as proprietary by default.
