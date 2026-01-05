'use client';

import { useState } from 'react';
import { MonthlyBreakdown } from '../types';

interface SavingsChartProps {
    breakdowns: MonthlyBreakdown[];
    formatMoney: (amount: number) => string;
}

export default function SavingsChart({ breakdowns, formatMoney }: SavingsChartProps) {
    const [hoveredData, setHoveredData] = useState<{ b: MonthlyBreakdown, i: number } | null>(null);

    if (breakdowns.length === 0) {
        return <div className="chart-wrapper"><p>Veri yok</p></div>;
    }

    const maxValue = Math.max(...breakdowns.map(b => Math.abs(b.savings)), 1);
    const chartHeight = 220;
    const barSpace = 70; // Her ay için sabit genişlik
    const barWidth = 35;
    const chartPadding = 40;
    const totalWidth = breakdowns.length * barSpace + chartPadding;

    return (
        <div className="chart-wrapper">
            <div className="chart-scroll-container" style={{ overflowX: 'auto', paddingBottom: '10px' }}>
                <div
                    className="chart-inner-wrapper"
                    style={{
                        width: totalWidth < 700 ? '100%' : totalWidth,
                        minWidth: '100%',
                        position: 'relative',
                        display: 'flex',
                        justifyContent: 'center'
                    }}
                >
                    <div style={{ position: 'relative', width: totalWidth }}>
                        <svg
                            width={totalWidth}
                            height={chartHeight + 80}
                            className="savings-chart"
                            style={{ display: 'block' }}
                        >
                            {/* Zero Line */}
                            <line
                                x1="0"
                                y1={chartHeight / 2 + 20}
                                x2={totalWidth}
                                y2={chartHeight / 2 + 20}
                                className="zero-line"
                            />

                            {breakdowns.map((b, i) => {
                                const barHeight = Math.max(8, (Math.abs(b.savings) / maxValue) * (chartHeight / 2));
                                const isPositive = b.savings >= 0;
                                const x = chartPadding / 2 + i * barSpace;
                                const y = isPositive
                                    ? chartHeight / 2 + 20 - barHeight
                                    : chartHeight / 2 + 20;

                                return (
                                    <g
                                        key={`${b.month}-${b.year}`}
                                        transform={`translate(${x}, 0)`}
                                        onMouseEnter={() => setHoveredData({ b, i })}
                                        onMouseLeave={() => setHoveredData(null)}
                                        className="chart-group"
                                    >
                                        {/* Interaction Area */}
                                        <rect
                                            width={barSpace}
                                            height={chartHeight + 80}
                                            fill="transparent"
                                            style={{ cursor: 'pointer' }}
                                        />

                                        <defs>
                                            <linearGradient id={`grad-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                                <stop offset="0%" stopColor={isPositive ? '#10b981' : '#ef4444'} />
                                                <stop offset="100%" stopColor={isPositive ? '#059669' : '#dc2626'} />
                                            </linearGradient>
                                        </defs>

                                        <rect
                                            x={(barSpace - barWidth) / 2}
                                            y={y}
                                            width={barWidth}
                                            height={barHeight}
                                            fill={`url(#grad-${i})`}
                                            rx="6"
                                            className={`chart-bar-rect ${hoveredData?.i === i ? 'active' : ''}`}
                                        />

                                        <text x={barSpace / 2} y={chartHeight + 45} textAnchor="middle" className="chart-label-month">
                                            {b.monthName.slice(0, 3)}
                                        </text>
                                        <text x={barSpace / 2} y={chartHeight + 60} textAnchor="middle" className="chart-label-year">
                                            {b.year}
                                        </text>
                                    </g>
                                );
                            })}
                        </svg>

                        {/* Premium Tooltip */}
                        {hoveredData && (
                            <div
                                className="chart-premium-tooltip"
                                style={{
                                    left: hoveredData.i * barSpace + chartPadding / 2 + barSpace / 2,
                                    bottom: '75%',
                                    position: 'absolute'
                                }}
                            >
                                <div className="tooltip-header">{hoveredData.b.monthName} {hoveredData.b.year}</div>
                                <div className={`tooltip-main-val ${hoveredData.b.savings >= 0 ? 'pos' : 'neg'}`}>
                                    {formatMoney(hoveredData.b.savings)}
                                </div>
                                <div className="tooltip-sub">
                                    <div className="sub-row"><span>Gelir:</span> <span>{formatMoney(hoveredData.b.totalIncome)}</span></div>
                                    <div className="sub-row"><span>Gider:</span> <span>{formatMoney(hoveredData.b.totalExpense)}</span></div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
