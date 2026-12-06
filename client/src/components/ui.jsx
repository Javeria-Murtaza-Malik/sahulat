export const STATUS_STYLE = {
  Requested: 'bg-saffron-soft text-amber-900',
  Accepted: 'bg-blue-100 text-blue-900',
  'On the way': 'bg-indigo-100 text-indigo-900',
  'In Progress': 'bg-purple-100 text-purple-900',
  Completed: 'bg-pine-soft text-pine-dark',
  Cancelled: 'bg-red-100 text-red-800',
};

export const StatusBadge = ({ status }) => (
  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status] || 'bg-gray-100'}`}>{status}</span>
);

export const VerifiedBadge = () => (
  <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-pine-soft px-2 py-0.5 text-xs font-semibold text-pine-dark">✔ Verified</span>
);

export const ErrorText = ({ children }) => (children ? <p role="alert" className="err">{children}</p> : null);

export const Empty = ({ children }) => <p className="rounded-xl border border-dashed border-ink/20 p-6 text-center text-sm text-ink/60">{children}</p>;

export const STEPS = ['Requested', 'Accepted', 'On the way', 'In Progress', 'Completed'];
