import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { customerAPI } from '../api';
import { 
  Search, 
  Filter,
  ChevronLeft,
  ChevronRight,
  Building2,
  Mail,
  Phone,
  AlertTriangle
} from 'lucide-react';
import RiskBadge from '../components/RiskBadge';
import TierBadge from '../components/TierBadge';

export default function Customers() {
  const [filters, setFilters] = useState({
    search: '',
    tier: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    skip: 0,
    limit: 20
  });

  const { data, isLoading } = useQuery({
    queryKey: ['customers', filters],
    queryFn: () => customerAPI.getAll(filters).then(res => res.data),
  });

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value, skip: 0 }));
  };

  const handlePageChange = (direction) => {
    setFilters(prev => ({
      ...prev,
      skip: direction === 'next' 
        ? prev.skip + prev.limit 
        : Math.max(0, prev.skip - prev.limit)
    }));
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Customers</h1>
        <p className="text-slate-400">Manage and view all your CRM customers</p>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-wrap gap-4">
          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                placeholder="Search customers..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>

          {/* Tier Filter */}
          <div className="w-48">
            <select
              value={filters.tier}
              onChange={(e) => handleFilterChange('tier', e.target.value)}
              className="input"
            >
              <option value="">All Tiers</option>
              <option value="enterprise">Enterprise</option>
              <option value="mid-market">Mid-Market</option>
              <option value="small-business">Small Business</option>
              <option value="startup">Startup</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="w-48">
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="input"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="churned">Churned</option>
              <option value="prospect">Prospect</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="w-48">
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="input"
            >
              <option value="createdAt">Date Added</option>
              <option value="name">Name</option>
              <option value="company">Company</option>
              <option value="churnRiskScore">Churn Risk</option>
              <option value="lastContactDate">Last Contact</option>
            </select>
          </div>
        </div>
      </div>

      {/* Customer List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="spinner w-10 h-10"></div>
        </div>
      ) : (
        <>
          <div className="grid gap-4">
            {data?.customers?.map((customer) => (
              <CustomerCard key={customer._id} customer={customer} />
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-6">
            <p className="text-slate-400">
              Showing {filters.skip + 1} - {Math.min(filters.skip + filters.limit, data?.total || 0)} of {data?.total || 0}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => handlePageChange('prev')}
                disabled={filters.skip === 0}
                className="btn btn-secondary disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                onClick={() => handlePageChange('next')}
                disabled={filters.skip + filters.limit >= (data?.total || 0)}
                className="btn btn-secondary disabled:opacity-50"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function CustomerCard({ customer }) {
  return (
    <Link
      to={`/customers/${customer._id}`}
      className="card hover:border-primary-500/50 transition-colors block"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center">
            <span className="text-lg font-semibold text-white">
              {customer.name?.charAt(0) || '?'}
            </span>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">{customer.name}</h3>
            <div className="flex items-center gap-4 text-sm text-slate-400 mt-1">
              <span className="flex items-center gap-1">
                <Building2 className="w-4 h-4" />
                {customer.company}
              </span>
              <span className="flex items-center gap-1">
                <Mail className="w-4 h-4" />
                {customer.email}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <TierBadge tier={customer.tier} />
          <RiskBadge score={customer.churnRiskScore} />
          <div className="text-right">
            <p className="text-sm text-slate-400">Last Contact</p>
            <p className="text-white">
              {customer.lastContactDate 
                ? new Date(customer.lastContactDate).toLocaleDateString() 
                : 'Never'}
            </p>
          </div>
        </div>
      </div>
    </Link>
  );
}
