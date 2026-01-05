'use client';

import { useState } from 'react';
import { useFinanceStorage } from '../hooks/useFinanceStorage';
import { FinanceData, MonthlyBreakdown, MONTH_NAMES_TR, Transaction, Adjustment } from '../types';
import SavingsChart from './SavingsChart';

function getMonthsBetween(
    startMonth: number, startYear: number,
    endMonth: number, endYear: number
): { month: number; year: number }[] {
    const months: { month: number; year: number }[] = [];
    let currentMonth = startMonth;
    let currentYear = startYear;

    while (currentYear < endYear || (currentYear === endYear && currentMonth <= endMonth)) {
        months.push({ month: currentMonth, year: currentYear });
        currentMonth++;
        if (currentMonth > 12) {
            currentMonth = 1;
            currentYear++;
        }
    }
    return months;
}

function isAfterOrEqual(m1: number, y1: number, m2: number, y2: number): boolean {
    return y1 > y2 || (y1 === y2 && m1 >= m2);
}

function calculateAdjustedAmount(
    baseAmount: number,
    transactionId: string,
    month: number,
    year: number,
    adjustments: Adjustment[]
): number {
    const relevantAdjustments = adjustments
        .filter(a => a.transactionId === transactionId && isAfterOrEqual(month, year, a.startMonth, a.startYear))
        .sort((a, b) => (a.startYear * 12 + a.startMonth) - (b.startYear * 12 + b.startMonth));

    let amount = baseAmount;
    for (const adj of relevantAdjustments) {
        amount = amount * (1 + adj.percent / 100);
    }
    return amount;
}

function calculateMonthlyBreakdowns(data: FinanceData): MonthlyBreakdown[] {
    const { transactions, adjustments, viewStartMonth, viewStartYear, viewEndMonth, viewEndYear } = data;
    const months = getMonthsBetween(viewStartMonth, viewStartYear, viewEndMonth, viewEndYear);

    return months.map(({ month, year }) => {
        const monthTransactions = transactions.filter(t => {
            if (t.isRecurring) {
                // Check if within start/end range
                const afterStart = !t.startMonth || !t.startYear ||
                    isAfterOrEqual(month, year, t.startMonth, t.startYear);
                const beforeEnd = !t.endMonth || !t.endYear ||
                    isAfterOrEqual(t.endMonth, t.endYear, month, year);
                if (!afterStart || !beforeEnd) return false;

                if (t.recurringMonths && t.recurringMonths.length > 0) {
                    return t.recurringMonths.includes(month);
                }
                return true;
            } else {
                return t.month === month && t.year === year;
            }
        });

        const incomeTransactions = monthTransactions
            .filter(t => t.type === 'income')
            .map(t => ({ t, adjustedAmount: calculateAdjustedAmount(t.amount, t.id, month, year, adjustments) }));
        const expenseTransactions = monthTransactions
            .filter(t => t.type === 'expense')
            .map(t => ({ t, adjustedAmount: calculateAdjustedAmount(t.amount, t.id, month, year, adjustments) }));

        const totalIncome = incomeTransactions.reduce((sum, { adjustedAmount }) => sum + adjustedAmount, 0);
        const totalExpense = expenseTransactions.reduce((sum, { adjustedAmount }) => sum + adjustedAmount, 0);
        const savings = totalIncome - totalExpense;

        return {
            month,
            year,
            monthName: MONTH_NAMES_TR[month - 1],
            totalIncome,
            totalExpense,
            savings,
            incomeTransactions,
            expenseTransactions,
        };
    });
}

function formatMoney(amount: number): string {
    return new Intl.NumberFormat('tr-TR', {
        style: 'currency',
        currency: 'TRY',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export default function FinanceDashboard() {
    const {
        data,
        isLoaded,
        addTransaction,
        removeTransaction,
        updateTransaction,
        addAdjustment,
        removeAdjustment,
        updateDateRange,
    } = useFinanceStorage();

    const [form, setForm] = useState({
        description: '',
        amount: '',
        type: 'income' as 'income' | 'expense',
        isRecurring: true,
        month: '1',
        year: '2026',
        startMonth: '1',
        startYear: '2026',
        endMonth: '12',
        endYear: '2026',
        hasEndDate: false,
    });

    const [adjForm, setAdjForm] = useState({
        transactionId: '',
        percent: '',
        startMonth: '2',
        startYear: '2026',
    });

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState({
        description: '',
        amount: '',
        type: 'income' as 'income' | 'expense',
        isRecurring: true,
        month: '1',
        year: '2026',
        startMonth: '1',
        startYear: '2026',
        endMonth: '12',
        endYear: '2026',
        hasEndDate: false,
    });

    if (!isLoaded) {
        return (
            <div className="loading">
                <div className="loading-spinner"></div>
                <p>Yükleniyor...</p>
            </div>
        );
    }

    const breakdowns = calculateMonthlyBreakdowns(data);
    const totalSavings = breakdowns.reduce((sum, b) => sum + b.savings, 0);
    const recurringTransactions = data.transactions.filter(t => t.isRecurring);

    const handleAddTransaction = (e: React.FormEvent) => {
        e.preventDefault();
        if (form.description && form.amount) {
            addTransaction({
                description: form.description,
                amount: parseFloat(form.amount),
                type: form.type,
                isRecurring: form.isRecurring,
                month: form.isRecurring ? undefined : parseInt(form.month),
                year: form.isRecurring ? undefined : parseInt(form.year),
                startMonth: form.isRecurring ? parseInt(form.startMonth) : undefined,
                startYear: form.isRecurring ? parseInt(form.startYear) : undefined,
                endMonth: form.isRecurring && form.hasEndDate ? parseInt(form.endMonth) : undefined,
                endYear: form.isRecurring && form.hasEndDate ? parseInt(form.endYear) : undefined,
            });
            setForm(prev => ({ ...prev, description: '', amount: '' }));
        }
    };

    const handleAddAdjustment = (e: React.FormEvent) => {
        e.preventDefault();
        if (adjForm.transactionId && adjForm.percent) {
            addAdjustment({
                transactionId: adjForm.transactionId,
                percent: parseFloat(adjForm.percent),
                startMonth: parseInt(adjForm.startMonth),
                startYear: parseInt(adjForm.startYear),
            });
            setAdjForm(prev => ({ ...prev, percent: '' }));
        }
    };

    const handleEditClick = (t: Transaction) => {
        setEditingId(t.id);
        setEditForm({
            description: t.description,
            amount: t.amount.toString(),
            type: t.type,
            isRecurring: t.isRecurring,
            month: (t.month || 1).toString(),
            year: (t.year || 2026).toString(),
            startMonth: (t.startMonth || 1).toString(),
            startYear: (t.startYear || 2026).toString(),
            endMonth: (t.endMonth || 12).toString(),
            endYear: (t.endYear || 2026).toString(),
            hasEndDate: !!t.endYear,
        });
    };

    const handleEditSave = () => {
        if (editingId && editForm.description && editForm.amount) {
            updateTransaction(editingId, {
                description: editForm.description,
                amount: parseFloat(editForm.amount),
                type: editForm.type,
                isRecurring: editForm.isRecurring,
                month: editForm.isRecurring ? undefined : parseInt(editForm.month),
                year: editForm.isRecurring ? undefined : parseInt(editForm.year),
                startMonth: editForm.isRecurring ? parseInt(editForm.startMonth) : undefined,
                startYear: editForm.isRecurring ? parseInt(editForm.startYear) : undefined,
                endMonth: editForm.isRecurring && editForm.hasEndDate ? parseInt(editForm.endMonth) : undefined,
                endYear: editForm.isRecurring && editForm.hasEndDate ? parseInt(editForm.endYear) : undefined,
            });
            setEditingId(null);
        }
    };

    const handleDateRangeChange = (field: string, value: string) => {
        const val = parseInt(value);
        if (field === 'startMonth') updateDateRange(val, data.viewStartYear, data.viewEndMonth, data.viewEndYear);
        else if (field === 'startYear') updateDateRange(data.viewStartMonth, val, data.viewEndMonth, data.viewEndYear);
        else if (field === 'endMonth') updateDateRange(data.viewStartMonth, data.viewStartYear, val, data.viewEndYear);
        else if (field === 'endYear') updateDateRange(data.viewStartMonth, data.viewStartYear, data.viewEndMonth, val);
    };

    const years = [2025, 2026, 2027, 2028, 2029, 2030];

    return (
        <div className="dashboard">
            <header className="header">
                <h1>💰 Finans Takip</h1>
                <p className="subtitle">Birikim Projeksiyonu</p>
            </header>

            {/* Date Range Selector */}
            <section className="section date-range-section">
                <h2>📅 Dönem Seçimi</h2>
                <div className="date-range-grid">
                    <div className="date-range-group">
                        <label>Başlangıç</label>
                        <div className="date-selects">
                            <select value={data.viewStartMonth} onChange={e => handleDateRangeChange('startMonth', e.target.value)}>
                                {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                            </select>
                            <select value={data.viewStartYear} onChange={e => handleDateRangeChange('startYear', e.target.value)}>
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="date-range-group">
                        <label>Bitiş</label>
                        <div className="date-selects">
                            <select value={data.viewEndMonth} onChange={e => handleDateRangeChange('endMonth', e.target.value)}>
                                {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                            </select>
                            <select value={data.viewEndYear} onChange={e => handleDateRangeChange('endYear', e.target.value)}>
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
            </section>

            {/* Total Savings Card */}
            <div className="total-card">
                <h2>Toplam Birikim</h2>
                <div className={`total-amount ${totalSavings >= 0 ? 'positive' : 'negative'}`}>
                    {formatMoney(totalSavings)}
                </div>
                <p className="total-period">
                    {MONTH_NAMES_TR[data.viewStartMonth - 1]} {data.viewStartYear} - {MONTH_NAMES_TR[data.viewEndMonth - 1]} {data.viewEndYear}
                </p>
            </div>

            {/* Savings Chart */}
            <section className="section">
                <h2>📈 Birikim Grafiği</h2>
                <SavingsChart breakdowns={breakdowns} formatMoney={formatMoney} />
            </section>

            {/* Add Transaction Form */}
            <section className="section form-section">
                <h2>➕ İşlem Ekle</h2>
                <form onSubmit={handleAddTransaction} className="form transaction-form">
                    <input
                        type="text"
                        placeholder="Açıklama (ör: Maaş, Kira)"
                        value={form.description}
                        onChange={e => setForm(p => ({ ...p, description: e.target.value }))}
                        required
                    />
                    <input
                        type="number"
                        placeholder="Tutar (TL)"
                        value={form.amount}
                        onChange={e => setForm(p => ({ ...p, amount: e.target.value }))}
                        required
                    />
                    <select
                        value={form.type}
                        onChange={e => setForm(p => ({ ...p, type: e.target.value as 'income' | 'expense' }))}
                    >
                        <option value="income">💰 Gelir</option>
                        <option value="expense">💸 Gider</option>
                    </select>
                    <div className="recurring-toggle">
                        <label className={`toggle-btn ${form.isRecurring ? 'active' : ''}`}>
                            <input
                                type="radio"
                                name="recurring"
                                checked={form.isRecurring}
                                onChange={() => setForm(p => ({ ...p, isRecurring: true }))}
                            />
                            🔄 Tekrarlı
                        </label>
                        <label className={`toggle-btn ${!form.isRecurring ? 'active' : ''}`}>
                            <input
                                type="radio"
                                name="recurring"
                                checked={!form.isRecurring}
                                onChange={() => setForm(p => ({ ...p, isRecurring: false }))}
                            />
                            1️⃣ Tek Seferlik
                        </label>
                    </div>

                    {form.isRecurring ? (
                        <div className="recurring-period-form">
                            <div className="period-group">
                                <span>Başlangıç:</span>
                                <div className="one-time-date">
                                    <select value={form.startMonth} onChange={e => setForm(p => ({ ...p, startMonth: e.target.value }))}>
                                        {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                                    </select>
                                    <select value={form.startYear} onChange={e => setForm(p => ({ ...p, startYear: e.target.value }))}>
                                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div className="period-group">
                                <label className="has-end-check">
                                    <input
                                        type="checkbox"
                                        checked={form.hasEndDate}
                                        onChange={e => setForm(p => ({ ...p, hasEndDate: e.target.checked }))}
                                    />
                                    Bitiş Tarihi Var
                                </label>
                                {form.hasEndDate && (
                                    <div className="one-time-date">
                                        <select value={form.endMonth} onChange={e => setForm(p => ({ ...p, endMonth: e.target.value }))}>
                                            {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                                        </select>
                                        <select value={form.endYear} onChange={e => setForm(p => ({ ...p, endYear: e.target.value }))}>
                                            {years.map(y => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        <div className="one-time-date">
                            <select value={form.month} onChange={e => setForm(p => ({ ...p, month: e.target.value }))}>
                                {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                            </select>
                            <select value={form.year} onChange={e => setForm(p => ({ ...p, year: e.target.value }))}>
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                    )}
                    <button type="submit">Ekle</button>
                </form>
            </section>

            {/* Add Adjustment Form */}
            {recurringTransactions.length > 0 && (
                <section className="section form-section">
                    <h2>📊 Zam/İndirim Ekle</h2>
                    <p className="form-hint">Tekrarlı işlemler için belirli bir aydan itibaren yüzde artış/azalış ekleyin</p>
                    <form onSubmit={handleAddAdjustment} className="form adjustment-form">
                        <select
                            value={adjForm.transactionId}
                            onChange={e => setAdjForm(p => ({ ...p, transactionId: e.target.value }))}
                            required
                        >
                            <option value="">İşlem Seçin</option>
                            {recurringTransactions.map(t => (
                                <option key={t.id} value={t.id}>
                                    {t.description} ({formatMoney(t.amount)})
                                </option>
                            ))}
                        </select>
                        <div className="percent-input">
                            <input
                                type="number"
                                placeholder="Yüzde"
                                value={adjForm.percent}
                                onChange={e => setAdjForm(p => ({ ...p, percent: e.target.value }))}
                                required
                            />
                            <span>%</span>
                        </div>
                        <div className="date-selects">
                            <select value={adjForm.startMonth} onChange={e => setAdjForm(p => ({ ...p, startMonth: e.target.value }))}>
                                {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                            </select>
                            <select value={adjForm.startYear} onChange={e => setAdjForm(p => ({ ...p, startYear: e.target.value }))}>
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                        <button type="submit">Zam/İndirim Ekle</button>
                    </form>
                    {data.adjustments.length > 0 && (
                        <ul className="entry-list adjustment-list">
                            {data.adjustments.map(adj => {
                                const t = data.transactions.find(t => t.id === adj.transactionId);
                                return (
                                    <li key={adj.id} className={adj.percent >= 0 ? 'income' : 'expense'}>
                                        <span>
                                            {adj.percent >= 0 ? '📈' : '📉'} {t?.description}: {adj.percent > 0 ? '+' : ''}{adj.percent}%
                                            ({MONTH_NAMES_TR[adj.startMonth - 1]} {adj.startYear}&apos;den itibaren)
                                        </span>
                                        <button onClick={() => removeAdjustment(adj.id)} className="remove-btn">✕</button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </section>
            )}

            {/* Transactions List */}
            <section className="section form-section">
                <h2>📋 İşlemler</h2>
                {data.transactions.length === 0 ? (
                    <p className="empty-message">Henüz işlem eklenmedi. Maaş, kira gibi işlemlerinizi ekleyin.</p>
                ) : (
                    <ul className="entry-list">
                        {data.transactions.map(t => (
                            <li key={t.id} className={t.type}>
                                {editingId === t.id ? (
                                    <div className="edit-form">
                                        <input
                                            type="text"
                                            value={editForm.description}
                                            onChange={e => setEditForm(p => ({ ...p, description: e.target.value }))}
                                        />
                                        <input
                                            type="number"
                                            value={editForm.amount}
                                            onChange={e => setEditForm(p => ({ ...p, amount: e.target.value }))}
                                        />
                                        <select
                                            value={editForm.type}
                                            onChange={e => setEditForm(p => ({ ...p, type: e.target.value as 'income' | 'expense' }))}
                                        >
                                            <option value="income">Gelir</option>
                                            <option value="expense">Gider</option>
                                        </select>
                                        <select
                                            value={editForm.isRecurring ? 'recurring' : 'onetime'}
                                            onChange={e => setEditForm(p => ({ ...p, isRecurring: e.target.value === 'recurring' }))}
                                        >
                                            <option value="recurring">Tekrarlı</option>
                                            <option value="onetime">Tek Seferlik</option>
                                        </select>
                                        {editForm.isRecurring ? (
                                            <div className="edit-period-row">
                                                <div className="edit-date-group">
                                                    <span>Baş:</span>
                                                    <select value={editForm.startMonth} onChange={e => setEditForm(p => ({ ...p, startMonth: e.target.value }))}>
                                                        {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                                                    </select>
                                                    <select value={editForm.startYear} onChange={e => setEditForm(p => ({ ...p, startYear: e.target.value }))}>
                                                        {years.map(y => <option key={y} value={y}>{y}</option>)}
                                                    </select>
                                                </div>
                                                <div className="edit-date-group">
                                                    <label>
                                                        <input
                                                            type="checkbox"
                                                            checked={editForm.hasEndDate}
                                                            onChange={e => setEditForm(p => ({ ...p, hasEndDate: e.target.checked }))}
                                                        />
                                                        Bit:
                                                    </label>
                                                    {editForm.hasEndDate && (
                                                        <>
                                                            <select value={editForm.endMonth} onChange={e => setEditForm(p => ({ ...p, endMonth: e.target.value }))}>
                                                                {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                                                            </select>
                                                            <select value={editForm.endYear} onChange={e => setEditForm(p => ({ ...p, endYear: e.target.value }))}>
                                                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                                                            </select>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <select value={editForm.month} onChange={e => setEditForm(p => ({ ...p, month: e.target.value }))}>
                                                    {MONTH_NAMES_TR.map((name, i) => <option key={i} value={i + 1}>{name}</option>)}
                                                </select>
                                                <select value={editForm.year} onChange={e => setEditForm(p => ({ ...p, year: e.target.value }))}>
                                                    {years.map(y => <option key={y} value={y}>{y}</option>)}
                                                </select>
                                            </>
                                        )}
                                        <button onClick={handleEditSave} className="save-btn">✓</button>
                                        <button onClick={() => setEditingId(null)} className="cancel-btn">✕</button>
                                    </div>
                                ) : (
                                    <>
                                        <span>
                                            {t.type === 'income' ? '📈' : '📉'} {t.description}: {formatMoney(t.amount)}
                                            {t.isRecurring ? (
                                                ` 🔄 (${MONTH_NAMES_TR[(t.startMonth || 1) - 1]} ${t.startYear || 2026}${t.endYear ? ` - ${MONTH_NAMES_TR[(t.endMonth || 1) - 1]} ${t.endYear}` : ''})`
                                            ) : (
                                                ` (${MONTH_NAMES_TR[(t.month || 1) - 1]} ${t.year})`
                                            )}
                                        </span>
                                        <div className="action-buttons">
                                            <button onClick={() => handleEditClick(t)} className="edit-btn">✎</button>
                                            <button onClick={() => removeTransaction(t.id)} className="remove-btn">✕</button>
                                        </div>
                                    </>
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* Monthly Breakdown */}
            <section className="section">
                <h2>📊 Aylık Detay</h2>
                <div className="monthly-table-container">
                    <table className="monthly-table">
                        <thead>
                            <tr>
                                <th>Ay</th>
                                <th>Gelir</th>
                                <th>Gider</th>
                                <th>Birikim</th>
                            </tr>
                        </thead>
                        <tbody>
                            {breakdowns.map(b => (
                                <tr key={`${b.month}-${b.year}`}>
                                    <td>{b.monthName} {b.year}</td>
                                    <td className="income">{formatMoney(b.totalIncome)}</td>
                                    <td className="expense">{formatMoney(b.totalExpense)}</td>
                                    <td className={b.savings >= 0 ? 'positive' : 'negative'}>{formatMoney(b.savings)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
}
