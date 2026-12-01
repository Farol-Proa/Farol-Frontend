import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';
import ErrorBoundary from '../components/ErrorBoundary.jsx';
import MentoradoWorkspace from './Mentoria/MentoradoWorkspace.jsx';
import MentorWorkspace, { MenuPrincipalMentor } from './Mentoria/MentorWorkspace.jsx';
import CandidaturaMentor, { EstadoCandidaturaMentor } from './Mentoria/CandidaturaMentor.jsx';
import { usePerfilMentor } from './Mentoria/perfilMentor.js';
import { useMentoriaDados } from './Mentoria/useMentoriaDados.js';
import './MentoriaWorkspace.css';

function ErroMentoria({ mensagem, onTentar }) {
  return (
    <div className="mare-aviso-erro mentoria-erro">
      <p role="alert"><Icon name="alertCircle" size={18} />{mensagem}</p>
      <button type="button" className="mare-botao" onClick={onTentar}>Tentar novamente</button>
    </div>
  );
}

function ConteudoMentoria({ comoMentor, perfilMentor, objetivos, tarefas, onNavegar, consulta, abaMentor, onSelecionarAbaMentor }) {
  const { carregando, erro, dados, recarregar } = consulta;
  if (carregando) return <p role="status" className="text-sm text-farol-muted">Carregando mentoria…</p>;
  if (erro) return <ErroMentoria mensagem={erro} onTentar={recarregar} />;

  return (
    <ErrorBoundary fallbackTitle="Falha ao abrir a mentoria" onRetry={recarregar}>
      {comoMentor ? (
        <MentorWorkspace {...dados} perfilMentor={perfilMentor} onRecarregar={recarregar}
          abaEscolhida={abaMentor} setAbaAtiva={onSelecionarAbaMentor} />
      ) : (
        <MentoradoWorkspace {...dados}
          mentoresDisponiveis={dados.mentoresDisponiveis.filter((mentor) => String(mentor.id) !== String(perfilMentor?.id))}
          objetivos={objetivos} tarefas={tarefas} onRecarregar={recarregar}
          onNavegar={onNavegar} />
      )}
    </ErrorBoundary>
  );
}

export default function MentoriaWorkspace({
  onNavegar,
  onLogout,
  objetivos = [],
  tarefas = [],
  comoMentor = false,
  inscricao = false,
}) {
  const acesso = usePerfilMentor();
  const { perfilMentor, consultandoPerfil, erroPerfil, atualizarPerfil } = acesso;
  const aprovado = perfilMentor?.status === 'APROVADO';
  const [abaMentor, setAbaMentor] = useState('visao-geral');
  const consulta = useMentoriaDados(comoMentor, !inscricao && (!comoMentor || aprovado));

  if (comoMentor && !consultandoPerfil && !erroPerfil && !aprovado) {
    return <Navigate to="/mentoria" replace />;
  }
  if (inscricao && perfilMentor) return <Navigate to="/mentoria" replace />;

  const titulo = comoMentor ? 'Área do mentor' : inscricao ? 'Candidatura a mentor voluntário' : 'Mentoria';
  const precisaPerfil = comoMentor || inscricao;
  const exibirMenuMentor = comoMentor && aprovado;
  return (
    <div className="farol-workspace farol-mentoria-workspace">
      <Sidebar activeItem="Mentoria" onNavegar={onNavegar} onLogout={onLogout} />
      <main className="farol-mentoria-main">
        <header className={`farol-mentoria-header${exibirMenuMentor ? ' mentor-cabecalho' : ''}`}>
          <h1 className={exibirMenuMentor ? 'sr-only' : undefined}>{titulo}</h1>
          {exibirMenuMentor && (
            <MenuPrincipalMentor aba={abaMentor} onSelecionar={setAbaMentor} totalSolicitacoes={consulta.dados?.solicitacoes.length} />
          )}
          {precisaPerfil ? (
            <Link to="/mentoria" className={exibirMenuMentor ? 'mare-botao mentor-sair' : 'mare-botao'}>
              <Icon name="arrowLeft" size={16} />
              {comoMentor ? 'Sair da área do mentor' : 'Voltar à mentoria'}
            </Link>
          ) : aprovado ? (
            <Link to="/mentoria/mentor" className="mare-botao mare-botao-primario">
              Abrir área do mentor <Icon name="arrowRight" size={16} />
            </Link>
          ) : null}
        </header>

        <div className="farol-mentoria-content">
          {precisaPerfil && consultandoPerfil ? (
            <p role="status" className="text-sm text-farol-muted">Consultando seu perfil…</p>
          ) : precisaPerfil && erroPerfil ? (
            <ErroMentoria mensagem={erroPerfil} onTentar={atualizarPerfil} />
          ) : inscricao ? (
            <CandidaturaMentor {...acesso} />
          ) : (
            <>
              {!comoMentor && !aprovado && !consultandoPerfil && (
                erroPerfil
                  ? <ErroMentoria mensagem={erroPerfil} onTentar={atualizarPerfil} />
                  : <EstadoCandidaturaMentor {...acesso} />
              )}
              <ConteudoMentoria comoMentor={comoMentor} perfilMentor={perfilMentor} consulta={consulta}
                abaMentor={abaMentor} onSelecionarAbaMentor={setAbaMentor}
                objetivos={objetivos} tarefas={tarefas} onNavegar={onNavegar} />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
