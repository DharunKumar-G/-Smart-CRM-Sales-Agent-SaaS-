import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { emailAPI } from '../api';
import toast from 'react-hot-toast';
import { Calendar, Save, Loader2, Check, ChevronDown, ChevronUp } from 'lucide-react';

export default function SequencePreview({ sequences }) {
  const [expandedId, setExpandedId] = useState(null);
  const [savedSequences, setSavedSequences] = useState(new Set());

  const saveMutation = useMutation({
    mutationFn: (sequence) => emailAPI.saveSequence(sequence),
    onSuccess: (_, sequence) => {
      setSavedSequences(prev => new Set([...prev, sequence.customerId]));
      toast.success('Sequence saved and activated!');
    },
    onError: () => {
      toast.error('Failed to save sequence');
    }
  });

  const handleSaveAll = async () => {
    for (const sequence of sequences) {
      if (!savedSequences.has(sequence.customerId) && sequence.success) {
        await saveMutation.mutateAsync(sequence);
      }
    }
    toast.success('All sequences saved!');
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Calendar className="w-5 h-5 text-primary-400" />
          <h3 className="text-lg font-semibold text-white">
            Email Sequences ({sequences.length})
          </h3>
        </div>
        <button
          onClick={handleSaveAll}
          disabled={saveMutation.isPending}
          className="btn btn-success"
        >
          {saveMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save & Activate All
        </button>
      </div>

      <p className="text-sm text-slate-400 mb-4">
        Each sequence includes 3 automated emails: Day 1 (Check-in), Day 7 (Value Update), Day 14 (Special Offer)
      </p>

      <div className="space-y-3">
        {sequences.map((sequence) => (
          <SequenceCard
            key={sequence.customerId}
            sequence={sequence}
            isExpanded={expandedId === sequence.customerId}
            onToggle={() => setExpandedId(
              expandedId === sequence.customerId ? null : sequence.customerId
            )}
            isSaved={savedSequences.has(sequence.customerId)}
            onSave={() => saveMutation.mutate(sequence)}
            isSaving={saveMutation.isPending}
          />
        ))}
      </div>
    </div>
  );
}

function SequenceCard({ sequence, isExpanded, onToggle, isSaved, onSave, isSaving }) {
  if (!sequence.success) {
    return (
      <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
        <p className="text-red-400">
          Failed to generate sequence for {sequence.customerName}: {sequence.error}
        </p>
      </div>
    );
  }

  return (
    <div className={`rounded-lg border transition-colors ${
      isSaved 
        ? 'bg-green-500/10 border-green-500/30' 
        : 'bg-slate-700/30 border-slate-700'
    }`}>
      {/* Header */}
      <div 
        className="p-4 flex items-center justify-between cursor-pointer"
        onClick={onToggle}
      >
        <div className="flex items-center gap-3">
          {isSaved && <Check className="w-5 h-5 text-green-400" />}
          <div>
            <p className="font-medium text-white">{sequence.customerName}</p>
            <p className="text-sm text-slate-400">
              {sequence.company} • {sequence.customerEmail}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {!isSaved && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSave();
              }}
              disabled={isSaving}
              className="btn btn-primary text-sm py-1 px-3"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save
            </button>
          )}
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-slate-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-400" />
          )}
        </div>
      </div>

      {/* Expanded Content */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3">
          {sequence.steps?.map((step) => (
            <StepPreview key={step.stepNumber} step={step} />
          ))}
        </div>
      )}
    </div>
  );
}

function StepPreview({ step }) {
  const dayLabels = {
    0: 'Day 1 - Check-in',
    7: 'Day 7 - Value Update',
    14: 'Day 14 - Special Offer'
  };

  return (
    <div className="bg-slate-800/50 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-primary-400">
          {dayLabels[step.dayOffset] || `Day ${step.dayOffset + 1}`}
        </span>
        <span className="text-xs text-slate-500">
          Sends {step.dayOffset} days after start
        </span>
      </div>
      <p className="font-medium text-white text-sm mb-1">
        {step.subject}
      </p>
      <p className="text-xs text-slate-400 line-clamp-2">
        {step.body}
      </p>
    </div>
  );
}
