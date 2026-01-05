'use client';

import { useState } from 'react';
import { MonthlyBreakdown } from '../types';

interface SavingsChartProps {
    breakdowns: MonthlyBreakdown[];
    formatMoney: (amount: number) => string;
}

export default function SavingsChart({ breakdowns, formatMoney }: SavingsChartProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    if (breakdowns.length === 0) {
        return <div className="sv-empty">Veri bulunamadı</div>;
    }

    const maxValue = Math.max(...breakdowns.map(b => Math.abs(b.savings)), 1);
    const chartHeight = 200;
    const viewWidth = 800;
    const viewHeight = 350; // Yazılar için alanı genişlettik
    const padding = 60;

    const usableWidth = viewWidth - (padding * 2);
    const barSpace = usableWidth / breakdowns.length;
    const barWidth = Math.min(35, barSpace * 0.7);

    return (
        <div className="sv-chart-container">
            <div className="sv-chart-inner">
                <svg
                    viewBox={`0 0 ${viewWidth} ${viewHeight}`}
                    className="sv-svg"
                    preserveAspectRatio="xMidYMid meet"
                >
                    {/* Orta Çizgi */}
                    <line
                        x1={padding}
                        y1={chartHeight / 2 + 30}
                        x2={viewWidth - padding}
                        y2={chartHeight / 2 + 30}
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="2"
                        strokeDasharray="6,6"
                    />

                    {breakdowns.map((b, i) => {
                        const barHeight = (Math.abs(b.savings) / maxValue) * (chartHeight / 2);
                        const isPositive = b.savings >= 0;
                        const x = padding + i * barSpace + (barSpace - barWidth) / 2;
                        const y = isPositive
                            ? chartHeight / 2 + 30 - barHeight
                            : chartHeight / 2 + 30;

                        return (
                            <g
                                key={`${b.month}-${b.year}`}
                                onMouseEnter={() => setHoveredIndex(i)}
                                onMouseLeave={() => setHoveredIndex(null)}
                                style={{ cursor: 'pointer' }}
                            >
                                <defs>
                                    <linearGradient id={`sv-grad-${i}`} x1="0%" y1="0%" x2="0%" y2="100%">
                                        <stop offset="0%" stopColor={isPositive ? '#10b981' : '#f87171'} />
                                        <stop offset="100%" stopColor={isPositive ? '#059669' : '#b91c1c'} />
                                    </linearGradient>
                                </defs>

                                <rect
                                    x={x}
                                    y={y}
                                    width={barWidth}
                                    height={Math.max(6, barHeight)}
                                    fill={`url(#sv-grad-${i})`}
                                    rx="5"
                                    className={`sv-bar-rect ${hoveredIndex === i ? 'sv-focused' : ''}`}
                                />

                                {/* Ay Yazısı - Parlak Beyaz */}
                                <text
                                    x={x + barWidth / 2}
                                    y={chartHeight + 70}
                                    textAnchor="middle"
                                    fill="#ffffff"
                                    style={{ fontSize: '14px', fontWeight: '800' }}
                                >
                                    {b.monthName.slice(0, 3).toUpperCase()}
                                </text>

                                {/* Yıl Yazısı - Gri */}
                                <text
                                    x={x + barWidth / 2}
                                    y={chartHeight + 90}
                                    textAnchor="middle"
                                    fill="#9ca3af"
                                    style={{ fontSize: '11px', fontWeight: '500' }}
                                >
                                    {b.year}
                                </text>

                                {/* Mouse Yakalama Alanı */}
                                <rect
                                    x={padding + i * barSpace}
                                    y={0}
                                    width={barSpace}
                                    height={viewHeight}
                                    fill="transparent"
                                />
                            </g>
                        );
                    })}
                </svg>

                {/* Tooltip - Sabitlenmiş Renkler */}
                {hoveredIndex !== null && (
                    <div
                        className="sv-floating-tip visible"
                        style={{
                            left: `${(padding + hoveredIndex * barSpace + barSpace / 2) / viewWidth * 100}%`,
                            top: '5%'
                        }}
                    >
                        <div className="sv-tip-h">{breakdowns[hoveredIndex].monthName} {breakdowns[hoveredIndex].year}</div>
                        <div className={`sv-tip-v ${breakdowns[hoveredIndex].savings >= 0 ? 'pos' : 'neg'}`}>
                            {formatMoney(breakdowns[hoveredIndex].savings)}
                        </div>
                        <div className="sv-tip-details">
                            <div className="sv-row"><span>Gelir:</span> <strong>{formatMoney(breakdowns[hoveredIndex].totalIncome)}</strong></div>
                            <div className="sv-row"><span>Gider:</span> <strong>{formatMoney(breakdowns[hoveredIndex].totalExpense)}</strong></div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
