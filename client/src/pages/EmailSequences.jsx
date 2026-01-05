import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { emailAPI } from '../api';
import toast from 'react-hot-toast';
import { 
  Mail, 
  Calendar,
  CheckCircle,
  Clock,
  Pause,
  Play,
  XCircle,
  Send
} from 'lucide-react';
import TierBadge from '../components/TierBadge';

export default function EmailSequences() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['sequences'],
    queryFn: () => emailAPI.getSequences({}).then(res => res.data),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => emailAPI.updateSequenceStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries(['sequences']);
      toast.success('Sequence status updated');
    },
    onError: () => {
      toast.error('Failed to update sequence');
    }
  });

  const executeStepMutation = useMutation({
    mutationFn: ({ id, stepNumber }) => emailAPI.executeStep(id, stepNumber),
    onSuccess: () => {
      queryClient.invalidateQueries(['sequences']);
      toast.success('Email sent successfully');
    },
    onError: () => {
      toast.error('Failed to send email');
    }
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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
          <Mail className="w-8 h-8 text-primary-400" />
          Email Sequences
        </h1>
        <p className="text-slate-400">
          Manage automated 3-step email sequences for re-engagement
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <StatCard 
          label="Active Sequences" 
          value={data?.sequences?.filter(s => s.status === 'active').length || 0}
          color="blue"
        />
        <StatCard 
          label="Completed" 
          value={data?.sequences?.filter(s => s.status === 'completed').length || 0}
          color="green"
        />
        <StatCard 
          label="Paused" 
          value={data?.sequences?.filter(s => s.status === 'paused').length || 0}
          color="yellow"
        />
        <StatCard 
          label="Cancelled" 
          value={data?.sequences?.filter(s => s.status === 'cancelled').length || 0}
          color="red"
        />
      </div>

      {/* Sequences List */}
      {data?.sequences?.length === 0 ? (
        <div className="card text-center py-12">
          <Mail className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">No Email Sequences</h3>
          <p className="text-slate-400">
            Generate email sequences from the AI Query page by selecting customers and clicking "Create Sequences"
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {data?.sequences?.map((sequence) => (
            <SequenceCard 
              key={sequence._id}
              sequence={sequence}
              onStatusChange={(status) => statusMutation.mutate({ id: sequence._id, status })}
              onExecuteStep={(stepNumber) => executeStepMutation.mutate({ id: sequence._id, stepNumber })}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }) {
  const colors = {
    blue: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
    green: 'bg-green-500/10 border-green-500/30 text-green-400',
    yellow: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
    red: 'bg-red-500/10 border-red-500/30 text-red-400'
  };

  return (
    <div className={`card border ${colors[color]}`}>
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${colors[color].split(' ').pop()}`}>{value}</p>
    </div>
  );
}

function SequenceCard({ sequence, onStatusChange, onExecuteStep }) {
  const customer = sequence.customerId;

  const statusColors = {
    active: 'bg-green-500/20 text-green-400',
    paused: 'bg-yellow-500/20 text-yellow-400',
    completed: 'bg-blue-500/20 text-blue-400',
    cancelled: 'bg-red-500/20 text-red-400'
  };

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">{sequence.sequenceName}</h3>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-slate-400">{customer?.name || 'Unknown'}</span>
            {customer?.tier && <TierBadge tier={customer.tier} />}
            <span className="text-sm text-slate-500">{customer?.email}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${statusColors[sequence.status]}`}>
            {sequence.status}
          </span>
          {sequence.status === 'active' && (
            <button
              onClick={() => onStatusChange('paused')}
              className="btn btn-secondary text-sm py-1 px-3"
            >
              <Pause className="w-3 h-3" />
              Pause
            </button>
          )}
          {sequence.status === 'paused' && (
            <button
              onClick={() => onStatusChange('active')}
              className="btn btn-success text-sm py-1 px-3"
            >
              <Play className="w-3 h-3" />
              Resume
            </button>
          )}
        </div>
      </div>

      {/* Steps */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {sequence.steps?.map((step) => (
          <StepCard 
            key={step.stepNumber}
            step={step}
            onExecute={() => onExecuteStep(step.stepNumber)}
            canExecute={sequence.status === 'active' && step.status === 'pending'}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-700 text-sm text-slate-400">
        <span className="flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          Started: {new Date(sequence.startedAt).toLocaleDateString()}
        </span>
        {sequence.completedAt && (
          <span className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-green-400" />
            Completed: {new Date(sequence.completedAt).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}

function StepCard({ step, onExecute, canExecute }) {
  const stepLabels = {
    1: 'Day 1 - Check-in',
    2: 'Day 7 - Value Update',
    3: 'Day 14 - Special Offer'
  };

  const statusIcons = {
    pending: Clock,
    sent: CheckCircle,
    opened: CheckCircle,
    clicked: CheckCircle,
    replied: CheckCircle
  };

  const StatusIcon = statusIcons[step.status] || Clock;

  return (
    <div className={`bg-slate-700/30 rounded-lg p-4 ${
      step.status === 'sent' ? 'border border-green-500/30' : ''
    }`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-slate-400">
          {stepLabels[step.stepNumber] || `Step ${step.stepNumber}`}
        </span>
        <StatusIcon className={`w-4 h-4 ${
          step.status === 'pending' ? 'text-slate-400' : 'text-green-400'
        }`} />
      </div>
      <p className="font-medium text-white text-sm mb-1">{step.subject}</p>
      <p className="text-xs text-slate-400 line-clamp-2">{step.body?.slice(0, 100)}...</p>
      
      {step.sentAt && (
        <p className="text-xs text-green-400 mt-2">
          Sent: {new Date(step.sentAt).toLocaleString()}
        </p>
      )}
      
      {canExecute && (
        <button
          onClick={onExecute}
          className="btn btn-primary text-xs py-1 px-3 mt-3 w-full"
        >
          <Send className="w-3 h-3" />
          Send Now
        </button>
      )}
    </div>
  );
}
