import { useParams } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { customerAPI, emailAPI } from '../api';
import toast from 'react-hot-toast';
import { 
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Calendar,
  DollarSign,
  ShoppingCart,
  AlertTriangle,
  Send,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import RiskBadge from '../components/RiskBadge';
import TierBadge from '../components/TierBadge';
import { useState } from 'react';

export default function CustomerDetail() {
  const { id } = useParams();
  const [generatedEmail, setGeneratedEmail] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: () => customerAPI.getById(id).then(res => res.data),
  });

  const { data: riskData } = useQuery({
    queryKey: ['customerRisk', id],
    queryFn: () => customerAPI.getChurnRisk(id).then(res => res.data),
  });

  const emailMutation = useMutation({
    mutationFn: (customer) => emailAPI.generate([customer]),
    onSuccess: (response) => {
      setGeneratedEmail(response.data.emails[0]);
      toast.success('Email draft generated!');
    },
    onError: () => {
      toast.error('Failed to generate email');
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="spinner w-12 h-12"></div>
      </div>
    );
  }

  const { customer, orders, interactions } = data;

  return (
    <div className="p-8">
      {/* Back Button */}
      <Link 
        to="/customers" 
        className="inline-flex items-center gap-2 text-slate-400 hover:text-white mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Customers
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-slate-700 rounded-full flex items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {customer.name?.charAt(0)}
            </span>
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">{customer.name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <TierBadge tier={customer.tier} />
              <span className={`badge ${
                customer.status === 'active' ? 'bg-green-500/20 text-green-400' :
                customer.status === 'inactive' ? 'bg-yellow-500/20 text-yellow-400' :
                'bg-red-500/20 text-red-400'
              }`}>
                {customer.status}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={() => emailMutation.mutate(customer)}
          disabled={emailMutation.isPending}
          className="btn btn-primary"
        >
          {emailMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Mail className="w-4 h-4" />
          )}
          Generate Outreach Email
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Info */}
        <div className="space-y-6">
          {/* Contact Info */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Contact Information</h2>
            <div className="space-y-3">
              <InfoRow icon={Building2} label="Company" value={customer.company} />
              <InfoRow icon={Mail} label="Email" value={customer.email} />
              <InfoRow icon={Phone} label="Phone" value={customer.phone || 'N/A'} />
              <InfoRow 
                icon={Calendar} 
                label="Customer Since" 
                value={new Date(customer.acquisitionDate).toLocaleDateString()} 
              />
            </div>
          </div>

          {/* Stats */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Purchase Summary</h2>
            <div className="grid grid-cols-2 gap-4">
              <StatBox 
                icon={DollarSign} 
                label="Total Spent" 
                value={`$${customer.totalSpent?.toLocaleString() || 0}`} 
              />
              <StatBox 
                icon={ShoppingCart} 
                label="Orders" 
                value={customer.orderCount || 0} 
              />
            </div>
          </div>

          {/* Churn Risk */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Churn Risk Analysis</h2>
              <RiskBadge score={customer.churnRiskScore} />
            </div>
            {riskData?.factors && (
              <div className="space-y-2">
                {riskData.factors.map((factor, i) => (
                  <div 
                    key={i}
                    className={`flex items-center justify-between text-sm p-2 rounded ${
                      factor.impact === 'high' ? 'bg-red-500/10' :
                      factor.impact === 'medium' ? 'bg-yellow-500/10' :
                      factor.impact === 'positive' ? 'bg-green-500/10' :
                      'bg-slate-700/30'
                    }`}
                  >
                    <span className="text-slate-300">{factor.factor}</span>
                    <span className={`font-medium ${
                      factor.points > 0 ? 'text-red-400' : 'text-green-400'
                    }`}>
                      {factor.points > 0 ? '+' : ''}{factor.points}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Middle Column - Orders */}
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">
            Order History ({orders?.length || 0})
          </h2>
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {orders?.map((order) => (
              <div 
                key={order._id}
                className="p-3 bg-slate-700/30 rounded-lg"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-white">{order.orderNumber}</span>
                  <span className="text-lg font-semibold text-green-400">
                    ${order.totalAmount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm text-slate-400">
                  <span>{new Date(order.orderDate).toLocaleDateString()}</span>
                  <span className={`badge ${
                    order.status === 'delivered' ? 'bg-green-500/20 text-green-400' :
                    order.status === 'shipped' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-yellow-500/20 text-yellow-400'
                  }`}>
                    {order.status}
                  </span>
                </div>
                {order.items?.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-600">
                    {order.items.slice(0, 2).map((item, i) => (
                      <p key={i} className="text-xs text-slate-400">
                        {item.quantity}x {item.productName}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Right Column - Interactions & Email */}
        <div className="space-y-6">
          {/* Generated Email */}
          {generatedEmail && (
            <div className="card border-primary-500/50">
              <h2 className="text-lg font-semibold text-white mb-4">Generated Email</h2>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-400 mb-1">Subject</p>
                  <p className="text-white font-medium">{generatedEmail.subject}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 mb-1">Body</p>
                  <p className="text-slate-300 whitespace-pre-wrap text-sm">
                    {generatedEmail.body}
                  </p>
                </div>
                <button className="btn btn-success w-full mt-4">
                  <Send className="w-4 h-4" />
                  Send via SendGrid
                </button>
              </div>
            </div>
          )}

          {/* Interactions */}
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">
              Recent Interactions ({interactions?.length || 0})
            </h2>
            <div className="space-y-3 max-h-[400px] overflow-y-auto">
              {interactions?.slice(0, 10).map((interaction) => (
                <div 
                  key={interaction._id}
                  className="p-3 bg-slate-700/30 rounded-lg"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="badge bg-slate-600 text-slate-300">
                      {interaction.type}
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(interaction.scheduledAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-white font-medium">
                    {interaction.subject}
                  </p>
                  {interaction.summary && (
                    <p className="text-xs text-slate-400 mt-1">
                      {interaction.summary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <Icon className="w-5 h-5 text-slate-400" />
      <div>
        <p className="text-xs text-slate-400">{label}</p>
        <p className="text-white">{value}</p>
      </div>
    </div>
  );
}

function StatBox({ icon: Icon, label, value }) {
  return (
    <div className="bg-slate-700/30 rounded-lg p-4 text-center">
      <Icon className="w-6 h-6 text-primary-400 mx-auto mb-2" />
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-slate-400">{label}</p>
    </div>
  );
}
