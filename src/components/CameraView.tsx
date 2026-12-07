import { useEffect, useRef, type ReactNode } from 'react';
import { useApp } from '../app/AppContext';

/** يعرض فيديو الكاميرا الحي مع هيكل الوضعية المرسوم فوقه. */
export function CameraView({ className, children }: { className?: string; children?: ReactNode }) {
  const { engine } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    engine.attachView(box.current, overlay.current);
    return () => engine.attachView(null, null);
  }, [engine]);

  return (
    <div ref={box} className={className}>
      <canvas ref={overlay} className="cam-overlay" />
      {children}
    </div>
  );
}
