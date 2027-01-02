import { createRoot } from 'react-dom/client';
import { NotificationBell } from './NotificationBell';

export function mountBell(host: HTMLElement) {
  const root = createRoot(host);
  root.render(<NotificationBell />);
  return () => root.unmount();
}
