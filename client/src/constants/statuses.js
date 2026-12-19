export const STATUSES = [
  { value: 'applied', label: 'Applied' },
  { value: 'oa', label: 'Online Assessment' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
];

export const ACTIVE_STATUSES = ['applied', 'oa', 'interview'];

export const statusLabel = (value) =>
  STATUSES.find((s) => s.value === value)?.label ?? value;