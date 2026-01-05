import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '../api';
import { Link } from 'react-router-dom';
import { 
  AlertTriangle, 
  TrendingDown,
  Calendar,
  DollarSign,
  RefreshCw
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import TierBadge from '../components/TierBadge';

export default function ChurnRisk() {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['churnRisk'],
    queryFn: () => analyticsAPI.getChurnRisk().then(res => res.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner w-12 h-12"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-red-400" />
            Churn Risk Analysis
          </h1>
          <p className="text-slate-400">
            AI-powered prediction of customers at risk of churning
          </p>
        </div>
        <button 
          onClick={() => refetch()}
          disabled={isFetching}
          className="btn btn-secondary"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          Recalculate All
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <SummaryCard
          label="High Risk"
          value={data?.highRisk || 0}
          total={data?.totalCustomers || 0}
          color="red"
          description="Score 70-100"
        />
        <SummaryCard
          label="Medium Risk"
          value={data?.mediumRisk || 0}
          total={data?.totalCustomers || 0}
          color="yellow"
          description="Score 40-69"
        />
        <SummaryCard
          label="Low Risk"
          value={data?.lowRisk || 0}
          total={data?.totalCustomers || 0}
          color="green"
          description="Score 1-39"
        />
      </div>

      {/* Customer List */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">
          All Customers by Risk Score
        </h2>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Company</th>
                <th>Tier</th>
                <th>Risk Score</th>
                <th>Days Since Order</th>
                <th>Days Since Contact</th>
                <th>Total Spent</th>
                <th>Risk Factors</th>
              </tr>
            </thead>
            <tbody>
              {data?.customers?.map((customer) => (
                <tr key={customer.customerId}>
                  <td>
                    <Link 
                      to={`/customers/${customer.customerId}`}
                      className="text-primary-400 hover:text-primary-300"
                    >
                      {customer.customerName}
                    </Link>
                  </td>
                  <td className="text-slate-300">{customer.company}</td>
                  <td><TierBadge tier={customer.tier} /></td>
                  <td><RiskBadge score={customer.riskScore} showLabel /></td>
                  <td className="text-center">
                    <DaysIndicator days={customer.metrics?.daysSinceOrder} />
                  </td>
                  <td className="text-center">
                    <DaysIndicator days={customer.metrics?.daysSinceContact} />
                  </td>
                  <td className="text-green-400">
                    ${customer.metrics?.totalSpent?.toLocaleString() || 0}
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {customer.factors?.slice(0, 2).map((factor, i) => (
                        <span 
                          key={i}
                          className={`text-xs px-2 py-0.5 rounded ${
                            factor.impact === 'high' ? 'bg-red-500/20 text-red-400' :
                            factor.impact === 'medium' ? 'bg-yellow-500/20 text-yellow-400' :
                            factor.impact === 'positive' ? 'bg-green-500/20 text-green-400' :
                            'bg-slate-700 text-slate-400'
                          }`}
                        >
                          {factor.factor.length > 25 
                            ? factor.factor.slice(0, 25) + '...' 
                            : factor.factor}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SummaryCard({ label, value, total, color, description }) {
  const colors = {
    red: 'border-red-500/50 bg-red-500/10',
    yellow: 'border-yellow-500/50 bg-yellow-500/10',
    green: 'border-green-500/50 bg-green-500/10'
  };

  const textColors = {
    red: 'text-red-400',
    yellow: 'text-yellow-400',
    green: 'text-green-400'
  };

  const percentage = total > 0 ? Math.round((value / total) * 100) : 0;

  return (
    <div className={`card border ${colors[color]}`}>
      <div className="flex items-center justify-between mb-2">
        <span className={`text-lg font-semibold ${textColors[color]}`}>{label}</span>
        <span className="text-xs text-slate-400">{description}</span>
      </div>
      <div className="flex items-end gap-2">
        <span className={`text-4xl font-bold ${textColors[color]}`}>{value}</span>
        <span className="text-slate-400 mb-1">/ {total}</span>
      </div>
      <div className="mt-3 h-2 bg-slate-700 rounded-full overflow-hidden">
        <div 
          className={`h-full transition-all duration-500 ${
            color === 'red' ? 'bg-red-500' :
            color === 'yellow' ? 'bg-yellow-500' :
            'bg-green-500'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-xs text-slate-400 mt-2">{percentage}% of customers</p>
    </div>
  );
}

function DaysIndicator({ days }) {
  if (days === undefined) return <span className="text-slate-500">N/A</span>;
  
  const color = days > 60 ? 'text-red-400' :
                days > 30 ? 'text-yellow-400' :
                'text-green-400';
  
  return <span className={color}>{Math.round(days)} days</span>;
}
