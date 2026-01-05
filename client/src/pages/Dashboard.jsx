import { useQuery } from '@tanstack/react-query';
import { analyticsAPI } from '../api';
import { 
  Users, 
  DollarSign, 
  ShoppingCart, 
  AlertTriangle,
  TrendingUp,
  Building2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const RISK_COLORS = ['#22c55e', '#eab308', '#ef4444'];

export default function Dashboard() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => analyticsAPI.getDashboard().then(res => res.data),
  });

  const { data: trendsData } = useQuery({
    queryKey: ['revenueTrends'],
    queryFn: () => analyticsAPI.getRevenueTrends('6months').then(res => res.data),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner w-12 h-12"></div>
      </div>
    );
  }

  const stats = dashboardData?.stats;
  const riskData = stats?.riskDistribution?.map((item, index) => ({
    name: index === 0 ? 'Low' : index === 1 ? 'Medium' : 'High',
    value: item.count,
    color: RISK_COLORS[index]
  })) || [];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-slate-400">Welcome to your Smart CRM Sales Agent</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={Users}
          label="Total Customers"
          value={stats?.customers?.total || 0}
          subtext={`${stats?.customers?.active || 0} active`}
          color="blue"
        />
        <StatCard
          icon={Building2}
          label="Enterprise Clients"
          value={stats?.customers?.enterprise || 0}
          subtext="High-value accounts"
          color="purple"
        />
        <StatCard
          icon={DollarSign}
          label="Revenue (30 days)"
          value={`$${(stats?.orders?.revenue || 0).toLocaleString()}`}
          subtext={`${stats?.orders?.last30Days || 0} orders`}
          color="green"
        />
        <StatCard
          icon={AlertTriangle}
          label="High Risk Customers"
          value={stats?.customers?.highRisk || 0}
          subtext="Need attention"
          color="red"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Revenue Trends */}
        <div className="lg:col-span-2 card">
          <h2 className="text-lg font-semibold text-white mb-4">Revenue Trends</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendsData?.trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `$${v/1000}k`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: '1px solid #334155',
                    borderRadius: '8px'
                  }}
                  formatter={(value) => [`$${value.toLocaleString()}`, 'Revenue']}
                />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Churn Risk Distribution */}
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">Churn Risk Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {riskData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1e293b', 
                    border: '1px solid #334155',
                    borderRadius: '8px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-4">
            {riskData.map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-sm text-slate-400">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Revenue by Tier */}
      <div className="card">
        <h2 className="text-lg font-semibold text-white mb-4">Revenue by Customer Tier (Last 90 Days)</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {stats?.revenueByTier?.map((tier) => (
            <div 
              key={tier._id} 
              className="bg-slate-700/30 rounded-lg p-4 border border-slate-700"
            >
              <p className="text-slate-400 text-sm capitalize">{tier._id}</p>
              <p className="text-2xl font-bold text-white mt-1">
                ${tier.revenue.toLocaleString()}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {tier.orders} orders
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, subtext, color }) {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-400',
    purple: 'bg-purple-500/10 text-purple-400',
    green: 'bg-green-500/10 text-green-400',
    red: 'bg-red-500/10 text-red-400',
  };

  return (
    <div className="card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-slate-400 text-sm">{label}</p>
          <p className="text-3xl font-bold text-white mt-2">{value}</p>
          <p className="text-sm text-slate-500 mt-1">{subtext}</p>
        </div>
        <div className={`p-3 rounded-lg ${colors[color]}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}
