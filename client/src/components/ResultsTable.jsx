import { useMemo } from 'react';
import RiskBadge from './RiskBadge';
import TierBadge from './TierBadge';

export default function ResultsTable({ data }) {
  // Dynamically determine columns from data
  const columns = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Get all unique keys from all objects
    const allKeys = new Set();
    data.forEach(item => {
      Object.keys(item).forEach(key => {
        // Skip internal MongoDB fields and nested objects
        if (!key.startsWith('_') && typeof item[key] !== 'object') {
          allKeys.add(key);
        }
        // Include specific nested fields we care about
        if (key === 'customerName' || key === 'customerEmail' || 
            key === 'company' || key === 'tier' || key === 'totalSpent' ||
            key === 'churnRiskScore' || key === 'orderCount' || key === 'lastOrderDate') {
          allKeys.add(key);
        }
      });
    });

    // Prioritize certain columns
    const priorityOrder = [
      'customerName', 'name', 'company', 'email', 'customerEmail',
      'tier', 'totalSpent', 'orderCount', 'lastOrderDate', 'churnRiskScore'
    ];

    const sorted = Array.from(allKeys).sort((a, b) => {
      const aIndex = priorityOrder.indexOf(a);
      const bIndex = priorityOrder.indexOf(b);
      if (aIndex === -1 && bIndex === -1) return a.localeCompare(b);
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });

    return sorted.slice(0, 8); // Limit columns for readability
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400">
        No results found
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col}>{formatColumnName(col)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, i) => (
            <tr key={row._id || i}>
              {columns.map(col => (
                <td key={col}>
                  <CellValue column={col} value={row[col]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function formatColumnName(name) {
  // Convert camelCase to Title Case with spaces
  return name
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .trim();
}

function CellValue({ column, value }) {
  if (value === undefined || value === null) {
    return <span className="text-slate-500">—</span>;
  }

  // Special rendering for known columns
  if (column === 'tier') {
    return <TierBadge tier={value} />;
  }

  if (column === 'churnRiskScore') {
    return <RiskBadge score={value} />;
  }

  if (column === 'totalSpent' || column === 'totalAmount' || column === 'revenue') {
    return <span className="text-green-400 font-medium">${Number(value).toLocaleString()}</span>;
  }

  if (column.toLowerCase().includes('date') || column.toLowerCase().includes('at')) {
    const date = new Date(value);
    if (!isNaN(date.getTime())) {
      return <span>{date.toLocaleDateString()}</span>;
    }
  }

  if (column === 'email' || column === 'customerEmail') {
    return <span className="text-primary-400">{value}</span>;
  }

  if (typeof value === 'boolean') {
    return value ? '✓' : '✗';
  }

  if (typeof value === 'number') {
    return <span>{value.toLocaleString()}</span>;
  }

  // Truncate long strings
  const strValue = String(value);
  if (strValue.length > 50) {
    return <span title={strValue}>{strValue.slice(0, 50)}...</span>;
  }

  return <span>{strValue}</span>;
}
