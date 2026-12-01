import IlustracaoIlhaFarol from '../../components/IlustracaoIlhaFarol';
import CarrosselMapas from '../../components/CarrosselMapas';
import Icon from '../../components/Icon';
import { percentualProgressoObjetivo } from '../../dashboard/objectiveTree';

export default function Objetivos({ objetivos, onNavegar, carregando, erro }) {
  const vazio = objetivos.length === 0;
  const podeCriar = !vazio || (!carregando && !erro);

  return (
    <article className="painel-card painel-ilhas-card min-w-0" id="mapas">
      <h3>Meus mapas</h3>
      {vazio ? (
        carregando ? <p role="status" className="painel-mapas-status">Carregando mapas…</p>
          : erro ? <p className="painel-mapas-status">Seus mapas estão indisponíveis no momento.</p>
            : (
              <div className="painel-mapas-vazio">
                <IlustracaoIlhaFarol className="painel-mapa-ilustracao-vazio" />
                <h4>Crie seu primeiro mapa</h4>
                <p>Organize seus estudos em pequenas etapas.</p>
              </div>
            )
      ) : (
        <CarrosselMapas label="Meus mapas" cartoesInteiros>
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
        </CarrosselMapas>
      )}
      {podeCriar && (
        <div className={`painel-mapas-acoes${vazio ? ' painel-mapas-acoes-centro' : ''}`}>
          <button className="mare-botao mare-botao-primario" type="button" onClick={() => onNavegar('Ilhas', { abrirModal: true })}>
            Criar mapa <Icon name="arrowRight" size={16} />
          </button>
          <button className="mare-botao" type="button" onClick={() => onNavegar('Ilhas', { abrirModalIa: true })}>
            <Icon name="sparkles" size={16} /> Criar com IA
          </button>
        </div>
      )}
    </article>
  );
}
