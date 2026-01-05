export default function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = {
    sm: 'w-6 h-6',
    md: 'w-10 h-10',
    lg: 'w-16 h-16'
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className={`spinner ${sizes[size]}`} />
    </div>
  );
}

export function FullPageLoader({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
      <div className="spinner w-12 h-12 mb-4" />
      <p className="text-slate-400">{message}</p>
    </div>
  );
}
