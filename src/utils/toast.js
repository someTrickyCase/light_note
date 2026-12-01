let queue = [];
const listeners = new Set();

function notify() {
  for (const listener of listeners) { listener(); }
}

const newToastId = () => `t-${Math.random().toString(36).slice(2, 8)}`;

export function pushToast({ tone = "info", msg, ttl = 5000 }) {
  const id = newToastId();
  queue = [...queue, { id, tone, msg, ttl }];
  notify();
  if (ttl > 0) { setTimeout(() => dismissToast(id), ttl); }
  return id;
}

export function updateToast(id, changes) {
  queue = queue.map((toast) =>
    (toast.id === id ? { ...toast, ...changes } : toast));
  notify();
}

export function dismissToast(id) {
  queue = queue.filter((toast) => toast.id !== id);
  notify();
}

export function subscribeToToasts(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getToastQueue() {
  return queue;
}
