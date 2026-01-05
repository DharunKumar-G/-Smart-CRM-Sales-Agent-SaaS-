export default function TierBadge({ tier }) {
  const tierClasses = {
    enterprise: 'badge-enterprise',
    'mid-market': 'badge-mid-market',
    'small-business': 'badge-small-business',
    startup: 'badge-startup'
  };

  const tierLabels = {
    enterprise: 'Enterprise',
    'mid-market': 'Mid-Market',
    'small-business': 'Small Business',
    startup: 'Startup'
  };

  return (
    <span className={`badge ${tierClasses[tier] || 'bg-slate-700 text-slate-300'}`}>
      {tierLabels[tier] || tier}
    </span>
  );
}
