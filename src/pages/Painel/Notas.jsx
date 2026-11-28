import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { notasAPI } from '../../dashboard/notasApi';
import './Notas.css';

function contextoDaNota(nota, objetivos) {
  if (nota.etapaId != null) {
    const ilha = objetivos.flatMap((mapa) => mapa.etapas ?? []).find((etapa) => etapa.id === nota.etapaId);
    return ilha ? `Ilha · ${ilha.texto}` : 'Nota de ilha';
  }
  if (nota.objetivoId != null) {
    const mapa = objetivos.find((item) => item.id === nota.objetivoId);
    return mapa ? `Mapa · ${mapa.nome}` : 'Nota de mapa';
  }
  return 'Independente';
}

export default function Notas({ objetivos, onNavegar }) {
  const [notas, setNotas] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    notasAPI.listar().then(
      (resposta) => { if (ativo) setNotas(resposta); },
      (falha) => { if (ativo) setErro(falha.message || 'Não foi possível carregar suas anotações.'); },
    );
    return () => { ativo = false; };
  }, []);

  return (
    <article className="painel-card painel-resumo-notas" id="anotacoes">
      <h3>Anotações</h3>
      {erro ? <p role="alert">{erro}</p> : notas == null ? (
        <p role="status">Carregando anotações…</p>
      ) : notas.length ? (
        <ul>
          {notas.slice(0, 3).map((nota) => (
            <li key={nota.id}>
              <button type="button" onClick={() => onNavegar('Anotações', { notaId: nota.id })}>
                <Icon name="notebook" size={18} />
                <span><strong>{nota.titulo || 'Sem título'}</strong><small>{contextoDaNota(nota, objetivos)}</small></span>
              </button>
            </li>
          ))}
        </ul>
      ) : <p>Suas anotações aparecerão aqui.</p>}
      <button className="painel-abrir-notas" type="button" onClick={() => onNavegar('Anotações')}>
        Abrir anotações <Icon name="arrowRight" size={16} />
      </button>
    </article>
  );
}
