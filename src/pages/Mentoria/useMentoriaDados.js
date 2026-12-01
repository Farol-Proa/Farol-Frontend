import { useState, useEffect, useCallback, useRef } from 'react';
import {
  carregarMentoriaDoMentorado,
  listarMentoradosDoMentor,
  listarSolicitacoesDoMentor,
} from '../../services/mentoriaApi.js';

export function useMentoriaDados(comoMentor, habilitado = true) {
  const [resultado, setResultado] = useState(null);
  const pedidoAtual = useRef(0);

  const recarregar = useCallback(async () => {
    const pedido = ++pedidoAtual.current;
    try {
      let dados;
      if (comoMentor) {
        const [mentorados, solicitacoes] = await Promise.all([
          listarMentoradosDoMentor(),
          listarSolicitacoesDoMentor(),
        ]);
        dados = {
          mentorados: mentorados ?? [],
          solicitacoes: (solicitacoes ?? []).filter((item) => item.status === 'PENDENTE'),
        };
      } else {
        dados = await carregarMentoriaDoMentorado();
      }
      if (pedido === pedidoAtual.current) setResultado({ dados });
    } catch (error) {
      if (pedido === pedidoAtual.current) {
        setResultado({ erro: error.message || 'Não foi possível carregar a mentoria.' });
      }
    }
  }, [comoMentor]);

  useEffect(() => {
    if (!habilitado) return;
    let ativo = true;
    const pedidos = pedidoAtual;
    queueMicrotask(() => { if (ativo) recarregar(); });
    return () => { ativo = false; pedidos.current++; };
  }, [habilitado, recarregar]);

  return {
    carregando: resultado === null,
    ...resultado,
    recarregar,
  };
}
