import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { emailAPI } from '../api';
import toast from 'react-hot-toast';
import { Mail, Send, Loader2, Check, X, Edit2 } from 'lucide-react';

export default function EmailDrafts({ emails }) {
  const [selectedEmails, setSelectedEmails] = useState(new Set(emails.map(e => e.customerId)));
  const [editingId, setEditingId] = useState(null);
  const [editedEmails, setEditedEmails] = useState({});

  const sendMutation = useMutation({
    mutationFn: (emailsToSend) => emailAPI.send(emailsToSend),
    onSuccess: (response) => {
      const successful = response.data.results.filter(r => r.success).length;
      toast.success(`Sent ${successful} emails successfully!`);
    },
    onError: () => {
      toast.error('Failed to send emails');
    }
  });

  const toggleEmail = (id) => {
    const newSelected = new Set(selectedEmails);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedEmails(newSelected);
  };

  const handleSendSelected = () => {
    const emailsToSend = emails
      .filter(e => selectedEmails.has(e.customerId))
      .map(e => ({
        ...e,
        ...(editedEmails[e.customerId] || {})
      }));
    
    if (emailsToSend.length === 0) {
      toast.error('No emails selected');
      return;
    }

    sendMutation.mutate(emailsToSend);
  };

  const handleEditSave = (id, field, value) => {
    setEditedEmails(prev => ({
      ...prev,
      [id]: {
        ...(prev[id] || {}),
        [field]: value
      }
    }));
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <Mail className="w-5 h-5 text-primary-400" />
          <h3 className="text-lg font-semibold text-white">
            Email Drafts ({emails.length})
          </h3>
        </div>
        <button
          onClick={handleSendSelected}
          disabled={sendMutation.isPending || selectedEmails.size === 0}
          className="btn btn-success"
        >
          {sendMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          Send {selectedEmails.size} Selected via SendGrid
        </button>
      </div>

      <div className="space-y-4">
        {emails.map((email) => (
          <EmailCard
            key={email.customerId}
            email={email}
            isSelected={selectedEmails.has(email.customerId)}
            onToggle={() => toggleEmail(email.customerId)}
            isEditing={editingId === email.customerId}
            onStartEdit={() => setEditingId(email.customerId)}
            onSaveEdit={() => setEditingId(null)}
            editedValues={editedEmails[email.customerId] || {}}
            onEditChange={(field, value) => handleEditSave(email.customerId, field, value)}
          />
        ))}
      </div>
    </div>
  );
}

function EmailCard({ 
  email, 
  isSelected, 
  onToggle, 
  isEditing, 
  onStartEdit, 
  onSaveEdit,
  editedValues,
  onEditChange 
}) {
  const subject = editedValues.subject || email.subject;
  const body = editedValues.body || email.body;

  return (
    <div className={`p-4 rounded-lg border transition-colors ${
      isSelected 
        ? 'bg-primary-500/10 border-primary-500/50' 
        : 'bg-slate-700/30 border-slate-700'
    }`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggle}
            className={`w-6 h-6 rounded border flex items-center justify-center transition-colors ${
              isSelected
                ? 'bg-primary-500 border-primary-500 text-white'
                : 'border-slate-500 text-transparent hover:border-slate-400'
            }`}
          >
            <Check className="w-4 h-4" />
          </button>
          <div>
            <p className="font-medium text-white">{email.customerName}</p>
            <p className="text-sm text-slate-400">{email.customerEmail}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing ? (
            <button
              onClick={onStartEdit}
              className="btn btn-secondary text-xs py-1 px-2"
            >
              <Edit2 className="w-3 h-3" />
              Edit
            </button>
          ) : (
            <button
              onClick={onSaveEdit}
              className="btn btn-primary text-xs py-1 px-2"
            >
              <Check className="w-3 h-3" />
              Done
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="ml-9">
        {isEditing ? (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => onEditChange('subject', e.target.value)}
                className="input text-sm py-2"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Body</label>
              <textarea
                value={body}
                onChange={(e) => onEditChange('body', e.target.value)}
                className="input text-sm py-2 min-h-[120px]"
                rows={5}
              />
            </div>
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-300 mb-1">
              <span className="text-slate-500">Subject:</span> {subject}
            </p>
            <p className="text-sm text-slate-400 whitespace-pre-wrap">
              {body?.length > 200 ? body.slice(0, 200) + '...' : body}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
