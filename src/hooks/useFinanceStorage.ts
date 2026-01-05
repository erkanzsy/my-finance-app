'use client';

import { useState, useEffect, useCallback } from 'react';
import { FinanceData, DEFAULT_FINANCE_DATA, Transaction, Adjustment } from '../types';

const STORAGE_KEY = 'finance-tracker-data-v4';

export function useFinanceStorage() {
    const [data, setData] = useState<FinanceData>(DEFAULT_FINANCE_DATA);
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                // Ensure all fields from DEFAULT_FINANCE_DATA are present
                const mergedData = {
                    ...DEFAULT_FINANCE_DATA,
                    ...parsed,
                    // Specifically ensure view dates are from parsed if they exist
                    viewStartMonth: parsed.viewStartMonth ?? DEFAULT_FINANCE_DATA.viewStartMonth,
                    viewStartYear: parsed.viewStartYear ?? DEFAULT_FINANCE_DATA.viewStartYear,
                    viewEndMonth: parsed.viewEndMonth ?? DEFAULT_FINANCE_DATA.viewEndMonth,
                    viewEndYear: parsed.viewEndYear ?? DEFAULT_FINANCE_DATA.viewEndYear,
                };
                setData(mergedData);
            } catch (e) {
                console.error("Failed to parse storage:", e);
                setData(DEFAULT_FINANCE_DATA);
            }
        }
        setIsLoaded(true);
    }, []);

    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        }
    }, [data, isLoaded]);

    const addTransaction = useCallback((transaction: Omit<Transaction, 'id'>) => {
        setData(prev => ({
            ...prev,
            transactions: [...prev.transactions, { ...transaction, id: crypto.randomUUID() }],
        }));
    }, []);

    const removeTransaction = useCallback((id: string) => {
        setData(prev => ({
            ...prev,
            transactions: prev.transactions.filter(t => t.id !== id),
            adjustments: prev.adjustments.filter(a => a.transactionId !== id),
        }));
    }, []);

    const updateTransaction = useCallback((id: string, updates: Partial<Omit<Transaction, 'id'>>) => {
        setData(prev => ({
            ...prev,
            transactions: prev.transactions.map(t =>
                t.id === id ? { ...t, ...updates } : t
            ),
        }));
    }, []);

    const addAdjustment = useCallback((adjustment: Omit<Adjustment, 'id'>) => {
        setData(prev => ({
            ...prev,
            adjustments: [...prev.adjustments, { ...adjustment, id: crypto.randomUUID() }],
        }));
    }, []);

    const removeAdjustment = useCallback((id: string) => {
        setData(prev => ({
            ...prev,
            adjustments: prev.adjustments.filter(a => a.id !== id),
        }));
    }, []);

    const updateDateRange = useCallback((
        startMonth: number,
        startYear: number,
        endMonth: number,
        endYear: number
    ) => {
        setData(prev => ({
            ...prev,
            viewStartMonth: startMonth,
            viewStartYear: startYear,
            viewEndMonth: endMonth,
            viewEndYear: endYear,
        }));
    }, []);

    const resetData = useCallback(() => {
        setData(DEFAULT_FINANCE_DATA);
    }, []);

    return {
        data,
        isLoaded,
        addTransaction,
        removeTransaction,
        updateTransaction,
        addAdjustment,
        removeAdjustment,
        updateDateRange,
        resetData,
    };
}
