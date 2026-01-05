import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { queryAPI, emailAPI } from '../api';
import toast from 'react-hot-toast';
import { 
  Send, 
  Loader2, 
  Database, 
  Mail, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Calendar
} from 'lucide-react';
import ResultsTable from '../components/ResultsTable';
import EmailDrafts from '../components/EmailDrafts';
import SequencePreview from '../components/SequencePreview';

const EXAMPLE_QUERIES = [
  "Show me the top 5 enterprise clients who spent over $5,000 last year but haven't placed an order in the last 30 days",
  "List all customers with churn risk score above 70",
  "Show me customers in the Technology industry sorted by total orders",
  "Find all mid-market customers who haven't been contacted in 60 days",
  "Get the top 10 customers by revenue in the last 6 months"
];

export default function QueryChat() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [emailDrafts, setEmailDrafts] = useState(null);
  const [sequences, setSequences] = useState(null);
  const [showPipeline, setShowPipeline] = useState(false);

  const queryMutation = useMutation({
    mutationFn: (q) => queryAPI.naturalLanguage(q),
    onSuccess: (response) => {
      setResults(response.data);
      setEmailDrafts(null);
      setSequences(null);
      toast.success(`Found ${response.data.resultCount} results`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to execute query');
    }
  });

  const emailMutation = useMutation({
    mutationFn: (customers) => emailAPI.generate(customers),
    onSuccess: (response) => {
      setEmailDrafts(response.data.emails);
      toast.success(`Generated ${response.data.emails.length} email drafts`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to generate emails');
    }
  });

  const sequenceMutation = useMutation({
    mutationFn: (customers) => emailAPI.generateBulkSequences(customers),
    onSuccess: (response) => {
      setSequences(response.data.sequences);
      toast.success(`Generated ${response.data.sequences.length} email sequences`);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to generate sequences');
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    queryMutation.mutate(query);
  };

  const handleExampleClick = (example) => {
    setQuery(example);
  };

  const handleGenerateEmails = () => {
    if (!results?.data?.length) return;
    emailMutation.mutate(results.data);
  };

  const handleGenerateSequences = () => {
    if (!results?.data?.length) return;
    sequenceMutation.mutate(results.data);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
          <Sparkles className="w-8 h-8 text-primary-400" />
          AI Query Assistant
        </h1>
        <p className="text-slate-400">
          Ask questions about your CRM data in plain English
        </p>
      </div>

      {/* Query Input */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="relative">
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything about your customers... e.g., 'Show me enterprise clients who haven't ordered in 30 days'"
            className="input min-h-[120px] pr-24 resize-none"
            rows={3}
          />
          <button
            type="submit"
            disabled={queryMutation.isPending || !query.trim()}
            className="absolute bottom-4 right-4 btn btn-primary"
          >
            {queryMutation.isPending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <Send className="w-4 h-4" />
                Query
              </>
            )}
          </button>
        </div>
      </form>

      {/* Example Queries */}
      <div className="mb-8">
        <p className="text-sm text-slate-400 mb-3">Try an example:</p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUERIES.map((example, i) => (
            <button
              key={i}
              onClick={() => handleExampleClick(example)}
              className="text-sm px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full transition-colors"
            >
              {example.length > 50 ? example.slice(0, 50) + '...' : example}
            </button>
          ))}
        </div>
      </div>

      {/* Results Section */}
      {results && (
        <div className="space-y-6 fade-in">
          {/* Query Info */}
          <div className="card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-white mb-1">Query Results</h2>
                <p className="text-slate-400 text-sm">{results.explanation}</p>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <Database className="w-4 h-4" />
                <span>{results.collection}</span>
                <span className="mx-2">•</span>
                <span>{results.resultCount} results</span>
              </div>
            </div>

            {/* Pipeline Toggle */}
            <button
              onClick={() => setShowPipeline(!showPipeline)}
              className="flex items-center gap-2 text-sm text-primary-400 hover:text-primary-300"
            >
              {showPipeline ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              {showPipeline ? 'Hide' : 'Show'} MongoDB Pipeline
            </button>
            
            {showPipeline && (
              <pre className="mt-3 p-4 bg-slate-900 rounded-lg overflow-x-auto text-xs text-slate-300">
                {JSON.stringify(results.pipeline, null, 2)}
              </pre>
            )}
          </div>

          {/* Results Table */}
          {results.data?.length > 0 && (
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Data</h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleGenerateEmails}
                    disabled={emailMutation.isPending}
                    className="btn btn-secondary"
                  >
                    {emailMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    Draft Emails
                  </button>
                  <button
                    onClick={handleGenerateSequences}
                    disabled={sequenceMutation.isPending}
                    className="btn btn-primary"
                  >
                    {sequenceMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Calendar className="w-4 h-4" />
                    )}
                    Create Sequences
                  </button>
                </div>
              </div>
              <ResultsTable data={results.data} />
            </div>
          )}

          {/* Email Drafts */}
          {emailDrafts && (
            <EmailDrafts emails={emailDrafts} />
          )}

          {/* Email Sequences */}
          {sequences && (
            <SequencePreview sequences={sequences} />
          )}
        </div>
      )}
    </div>
  );
}
