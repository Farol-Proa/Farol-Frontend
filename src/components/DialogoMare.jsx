import { useLayoutEffect, useRef } from 'react';

export default function DialogoMare({ children, onFechar, bloqueado = false, className = '', ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialogo = ref.current;
    const acionador = document.activeElement;
    dialogo.showModal();
    return () => {
      dialogo.close();
      // O React remove o diálogo ao fechar. Preserve o foco se o acionador ainda existir.
      if (acionador instanceof HTMLElement && acionador.isConnected) {
        acionador.focus({ preventScroll: true });
      }
    };
  }, []);

  return (
    <dialog ref={ref} className={`mare-dialogo ${className}`} {...props}
      onCancel={(evento) => {
        evento.preventDefault();
        if (!bloqueado) onFechar();
      }}
      onClick={(evento) => {
        if (bloqueado || evento.target !== ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        if (evento.clientX < rect.left || evento.clientX > rect.right ||
            evento.clientY < rect.top || evento.clientY > rect.bottom) onFechar();
      }}>
      {children}
    </dialog>
  );
}
