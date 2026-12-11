/* قيم مؤقتة بين الشاشات */

let pendingBlend = null;

export function setPendingBlend(value) {
  pendingBlend = value;
}

export function takePendingBlend() {
  const value = pendingBlend;
  pendingBlend = null;
  return value;
}
