export interface Adjustment {
    id: string;
    transactionId: string; // Which transaction this adjusts
    percent: number; // Positive for increase, negative for decrease
    startMonth: number;
    startYear: number;
}

export interface Transaction {
    id: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    isRecurring: boolean;
    recurringMonths?: number[];
    // For recurring: start and end period
    startMonth?: number;
    startYear?: number;
    endMonth?: number;
    endYear?: number;
    // For one-time: specific month and year
    month?: number;
    year?: number;
}

export interface FinanceData {
    transactions: Transaction[];
    adjustments: Adjustment[];
    viewStartMonth: number;
    viewStartYear: number;
    viewEndMonth: number;
    viewEndYear: number;
}

export interface MonthlyBreakdown {
    month: number;
    year: number;
    monthName: string;
    totalIncome: number;
    totalExpense: number;
    savings: number;
    incomeTransactions: { t: Transaction; adjustedAmount: number }[];
    expenseTransactions: { t: Transaction; adjustedAmount: number }[];
}

export const MONTH_NAMES_TR = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

export const DEFAULT_FINANCE_DATA: FinanceData = {
    transactions: [],
    adjustments: [],
    viewStartMonth: 1,
    viewStartYear: 2026,
    viewEndMonth: 12,
    viewEndYear: 2026,
};
