import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { obterPerfilMentorAtual } from '../../services/mentoriaApi.js';

export const PerfilMentorContext = createContext({});

export function usePerfilMentor() {
  return useContext(PerfilMentorContext);
}

export function useConsultarPerfilMentor(sessaoAtiva) {
  const token = sessaoAtiva ? sessionStorage.getItem('token') : null;
  const [resultado, setResultado] = useState(null);
  const pedidoAtual = useRef(0);

  const atualizarPerfil = useCallback(async () => {
    if (!token) return;
    const pedido = ++pedidoAtual.current;
    try {
      const perfil = await obterPerfilMentorAtual();
      if (pedido === pedidoAtual.current) setResultado({ token, perfil });
    } catch (error) {
      if (pedido === pedidoAtual.current) {
        setResultado({ token, erro: error.message || 'Não foi possível consultar seu perfil de mentor.' });
      }
    }
  }, [token]);

  useEffect(() => {
    if (!token) return undefined;
    let ativo = true;
    const pedidos = pedidoAtual;
    queueMicrotask(() => { if (ativo) atualizarPerfil(); });
    window.addEventListener('focus', atualizarPerfil);
    return () => {
      ativo = false;
      pedidos.current++;
      window.removeEventListener('focus', atualizarPerfil);
    };
  }, [token, atualizarPerfil]);

  const registrarPerfil = useCallback((perfil) => {
    if (sessionStorage.getItem('token') !== token) return;
    pedidoAtual.current++;
    setResultado({ token, perfil });
  }, [token]);

  const atual = token && resultado?.token === token ? resultado : null;
  return {
    perfilMentor: atual?.perfil ?? null,
    consultandoPerfil: Boolean(token && !atual),
    erroPerfil: atual?.erro ?? '',
    atualizarPerfil,
    registrarPerfil,
  };
}
