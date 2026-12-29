import { useEffect, useRef, type ReactNode } from 'react';

export function Modal({ title, tone, onClose, children }: { title: string; tone: 'won' | 'lost' | 'plain'; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('.primary')?.focus(); // otherwise showModal picks the close button
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} className={`modal ${tone}`} aria-labelledby="modal-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="modal-head">
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4 L16 16 M16 4 L4 16" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
        </button>
      </div>
      <div className="modal-body">{children}</div>
    </dialog>
  );
}
