import IlustracaoIlhaFarol from '../../components/IlustracaoIlhaFarol';
import CarrosselMapas from '../../components/CarrosselMapas';
import Icon from '../../components/Icon';
import { percentualProgressoObjetivo } from '../../dashboard/objectiveTree';

export default function Objetivos({ objetivos, onNavegar }) {
  return (
    <article className="painel-card painel-ilhas-card min-w-0" id="mapas">
      <h3>Meus mapas</h3>
      <CarrosselMapas label="Meus mapas">
        {objetivos.map((mapa) => {
          const percentual = percentualProgressoObjetivo(mapa);
          const ilhas = mapa.etapas?.length ?? 0;
          return (
            <button
              type="button"
              className="painel-mapa"
              key={mapa.id}
              onClick={() => onNavegar('Ilhas', { objetivoId: mapa.id })}
            >
              <IlustracaoIlhaFarol className="painel-mapa-ilustracao" />
              <span className="painel-mapa-topo">{ilhas} {ilhas === 1 ? 'ilha' : 'ilhas'}</span>
              <strong>{mapa.nome}</strong>
              {percentual != null && (
                <span className="painel-mapa-progresso">
                  <progress value={percentual} max="100" aria-label="Progresso do mapa" />
                  {percentual}%
                </span>
              )}
            </button>
          );
        })}
        <button className="painel-mapa-criar" type="button" onClick={() => onNavegar('Ilhas', { abrirModal: true })}>
          <Icon name="plus" size={28} />
          Criar mapa
        </button>
        <button className="painel-mapa-criar" type="button" onClick={() => onNavegar('Ilhas', { abrirModalIa: true })}>
          <Icon name="sparkles" size={28} />
          Criar com IA
        </button>
      </CarrosselMapas>
    </article>
  );
}
