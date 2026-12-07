import { useApp } from '../app/AppContext';

export function Toast() {
  const { toastMsg } = useApp();
  if (!toastMsg) return null;
  return (
    <div className="toast" role="status">
      {toastMsg}
    </div>
  );
}
