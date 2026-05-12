export default function StatusBadge({ status }) {
  const cls = status === 'Completed' ? 'completed' : status === 'In Progress' ? 'in-progress' : 'pending';
  return <span className={`status-badge ${cls}`}>{status}</span>;
}
