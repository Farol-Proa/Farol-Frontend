import { useEffect, useRef } from 'react';

// showModal isola o restante da página e o navegador devolve o foco ao acionador ao fechar.
export default function DialogoMare({ children, onFechar, bloqueado = false, className = '', ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialogo = ref.current;
    dialogo.showModal();
    return () => dialogo.close();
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
