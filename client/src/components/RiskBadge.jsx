export default function RiskBadge({ score, showLabel = false }) {
  if (score === undefined || score === null) {
    return <span className="text-slate-500">N/A</span>;
  }

  let colorClass, label;
  
  if (score >= 70) {
    colorClass = 'risk-high';
    label = 'High';
  } else if (score >= 40) {
    colorClass = 'risk-medium';
    label = 'Medium';
  } else {
    colorClass = 'risk-low';
    label = 'Low';
  }

  return (
    <span className={`badge ${colorClass} flex items-center gap-1`}>
      <span className="font-bold">{score}</span>
      {showLabel && <span className="text-xs opacity-80">({label})</span>}
    </span>
  );
}
