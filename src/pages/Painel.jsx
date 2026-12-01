import { useState, useEffect } from 'react';
import { avancarMesCalendario } from '../dashboard/taskDates';
import Sidebar from '../components/Sidebar';
import './Painel.css';
import Calendario from './Painel/Calendario';
import Notas from './Painel/Notas';
import Objetivos from './Painel/Objetivos';
import Tarefas from './Painel/Tarefas';
import MentoriaMentorado from '../components/MentoriaMentorado';
import Planos from './Planos';
import CardIntensivoFarol from '../components/CardIntensivoFarol';
import { obterPreferencias } from '../services/preferenciasUsuario';

function chaveDataLocal(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function Painel({
  objetivos,
  tarefas,
  activeItem,
  onNavegar,
  onLogout,
  onAlternarTarefa,
  onRemoverTarefa,
  carregando,
  erro,
}) {
  const usuario = JSON.parse(sessionStorage.getItem('usuario') || '{}');
  const [dataSelecionada, setDataSelecionada] = useState(() => chaveDataLocal(new Date()));
  const [mesExibido, setMesExibido] = useState(() => {
    const hoje = new Date();
    return new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  });
  const [preferencias, setPreferencias] = useState(() => obterPreferencias(usuario));

  useEffect(() => {
    function sincronizarPreferencias(evento) {
      if (evento?.detail) {
        setPreferencias(evento.detail);
      } else {
        setPreferencias(obterPreferencias(usuario));
      }
    }

    window.addEventListener('farol:preferencias-atualizadas', sincronizarPreferencias);
    return () => {
      window.removeEventListener('farol:preferencias-atualizadas', sincronizarPreferencias);
    };
  }, [usuario]);

  function mudarMes(diferenca) {
    const proximoEstado = avancarMesCalendario(mesExibido, diferenca);
    setMesExibido(proximoEstado.mesExibido);
    setDataSelecionada(proximoEstado.dataSelecionada);
  }

  const configPainel = preferencias.painel || {};
  const exibirFrase = configPainel.fraseDoDia !== false;
  const exibirNotas = configPainel.notasDiarias !== false;
  const exibirCalendario = configPainel.calendario !== false;
  const exibirJornada = configPainel.minhaJornada !== false;
  const exibirIlhas = configPainel.minhasIlhas !== false;
  const exibirTarefas = configPainel.tarefasSemana !== false;
  const todosModulosDesativados = !exibirFrase && !exibirNotas && !exibirCalendario && !exibirJornada && !exibirIlhas && !exibirTarefas;

  return (
    <div className="farol-workspace painel painel-farol bg-farol-dashboard text-farol-text">
      <Sidebar activeItem={activeItem} onNavegar={onNavegar} onLogout={onLogout} />

      <main className="painel-main min-w-0 flex-1" id="inicio">
        <header className="painel-topbar">
          <div>
            <h1>{activeItem || 'Início'}</h1>
          </div>
          <div className="painel-avatar" aria-label={`Perfil de ${usuario.nome || 'usuário'}`}>
            {usuario.nome?.charAt(0).toUpperCase() || 'U'}
          </div>
        </header>

        {activeItem === 'Planos' ? (
          <Planos usuario={usuario} onNavegar={onNavegar} />
        ) : (
          <>
            {exibirFrase && (
              <section className="painel-welcome">
                <div>
                  <h2>Olá, {usuario.nome?.split(' ')[0] || 'visitante'}!</h2>
                  <p>“Qualquer ideia é estupidamente útil”</p>
                </div>

                <div className="painel-greeting">
                  <strong>Minha jornada começa hoje.</strong>
                  <span aria-hidden="true">☀</span>
                  <p>Bom dia!</p>
                </div>
              </section>
            )}

            {erro && (
              <p role="alert" className="painel-card">
                {erro}
              </p>
            )}
            {carregando && (
              <p role="status" className="text-xs text-farol-muted">
                Carregando seus dados...
              </p>
            )}

            {todosModulosDesativados && (
              <div className="painel-card my-6 p-8 text-center text-farol-muted">
                <p className="text-base font-semibold text-slate-200">
                  Todos os módulos do painel foram desativados.
                </p>
                <p className="mt-1 text-xs">
                  Você pode reativar as seções a qualquer momento na tela de Configurações.
                </p>
                <button
                  type="button"
                  onClick={() => onNavegar('Configurações')}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#315CF5] px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-600"
                >
                  Personalizar Painel
                </button>
              </div>
            )}

            <div className="painel-area-estudos">
              {(exibirNotas || exibirCalendario || exibirIlhas) && (
                <div className="painel-coluna-estudos">
                  {(exibirNotas || exibirCalendario) && (
                    <div className="painel-grid">
                      {exibirNotas && activeItem === 'Início' && (
                        <Notas objetivos={objetivos} onNavegar={onNavegar} />
                      )}
                      {exibirCalendario && (
                        <Calendario
                          mesExibido={mesExibido}
                          dataSelecionada={dataSelecionada}
                          tarefas={tarefas}
                          onMudarMes={mudarMes}
                          onSelecionarData={setDataSelecionada}
                          onNavegar={onNavegar}
                        />
                      )}
                    </div>
                  )}
                  {exibirIlhas && <Objetivos objetivos={objetivos} onNavegar={onNavegar} carregando={carregando} erro={erro} />}
                </div>
              )}
              {(exibirTarefas || exibirJornada) && (
                <section className="painel-coluna-tarefas" aria-label="Tarefas e ofensiva">
                  {exibirTarefas && (
                    <Tarefas
                      objetivos={objetivos}
                      onNavegar={onNavegar}
                      tarefas={tarefas}
                      onAlternarTarefa={onAlternarTarefa}
                      onRemoverTarefa={onRemoverTarefa}
                    />
                  )}
                  {exibirJornada && <CardIntensivoFarol />}
                </section>
              )}
            </div>

            <section className="mt-6">
              <MentoriaMentorado />
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Painel;
