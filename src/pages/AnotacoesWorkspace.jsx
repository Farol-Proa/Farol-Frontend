import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Icon from '../components/Icon';
import DialogoMare from '../components/DialogoMare';
import BlockNoteEditor from '../components/Editor/BlockNoteEditor';
import { notasAPI } from '../dashboard/notasApi';
import { lerRascunho, removerRascunho, salvarRascunho } from '../dashboard/rascunhoLocal';
import {
  dadosAtualizacaoNota,
  estadoInicialNotas,
  extrairPreviaDocumento,
  extrairTextoDocumento,
  notasReducer,
  rascunhoNotasSujo,
} from '../dashboard/notasState';
import './AnotacoesWorkspace.css';

function encontrarIlhaEMapa(objetivos, etapaId) {
  if (!etapaId) return { ilha: null, mapa: null };
  for (const objetivo of objetivos) {
    const ilha = (objetivo.etapas ?? []).find((etapa) => String(etapa.id) === String(etapaId));
    if (ilha) return { ilha, mapa: objetivo };
  }
  return { ilha: null, mapa: null };
}

function formatarDataAmigavel(isoString) {
  if (!isoString) return '';
  try {
    const data = new Date(isoString);
    if (Number.isNaN(data.getTime())) return '';
    return data.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function AnotacoesWorkspace({
  objetivos = [],
  contexto = null,
  onNavegar = () => {},
  onLogout = () => {},
  onNotasRascunhoSujo = () => {},
  onRegistrarDescarteNota = () => {},
  onRegistrarSalvamentoNota = () => {},
  onCarregarIlha = async () => {},
}) {
  const [estado, dispatch] = useReducer(notasReducer, estadoInicialNotas);
  const [termoBusca, setTermoBusca] = useState('');
  const [filtroContexto, setFiltroContexto] = useState(() => {
    if (contexto?.etapaId != null) return `ilha:${contexto.etapaId}`;
    if (contexto?.objetivoId != null) return `mapa:${contexto.objetivoId}`;
    return 'todas';
  });
  const [visaoMobile, setVisaoMobile] = useState(contexto?.notaId || contexto?.etapaId ? 'editor' : 'lista'); // 'lista' | 'editor' | 'guia'
  const [notaParaExcluir, setNotaParaExcluir] = useState(null);
  const [criandoNota, setCriandoNota] = useState(false);
  const [tituloNovaNota, setTituloNovaNota] = useState('');
  const [vinculoNovaNota, setVinculoNovaNota] = useState('independente');
  const botaoNovaRef = useRef(null);
  const salvamentoEmCurso = useRef(false);
  const usuarioRascunho = useMemo(() => {
    try {
      const usuario = JSON.parse(sessionStorage.getItem('usuario'));
      return usuario?.id ?? usuario?.email ?? null;
    } catch { return null; }
  }, []);
  const selecionarNota = useCallback((nota) => {
    dispatch({ tipo: 'selecionar-nota', nota });
    const rascunho = lerRascunho(localStorage, usuarioRascunho, nota.id);
    if (rascunho) dispatch({ tipo: 'restaurar-rascunho', rascunho, conflito: rascunho.revisao !== nota.revisao });
  }, [usuarioRascunho]);
  const notaRotaId = contexto?.notaId ?? null;
  const etapaRotaId = contexto?.etapaId ?? null;
  const objetivoRotaId = contexto?.objetivoId ?? null;
  // Carregar notas da API
  useEffect(() => {
    let cancelado = false;
    dispatch({ tipo: 'carregamento-iniciado' });

    notasAPI
      .listar()
      .then((notas) => {
        if (!cancelado) {
          dispatch({ tipo: 'carregamento-concluido', notas });

          const rascunhoNovo = notaRotaId == null && etapaRotaId == null && objetivoRotaId == null
            ? lerRascunho(localStorage, usuarioRascunho, 'nova') : null;
          const notaInicial = notaRotaId != null ? notas.find((nota) => nota.id === notaRotaId)
            : etapaRotaId != null ? notas.find((nota) => nota.etapaId === etapaRotaId)
            : objetivoRotaId != null ? notas.find((nota) => nota.objetivoId === objetivoRotaId)
            : notas[0];
          if (rascunhoNovo) {
            dispatch({ tipo: 'criar-rascunho', etapaId: rascunhoNovo.etapaId, objetivoId: rascunhoNovo.objetivoId });
            dispatch({ tipo: 'restaurar-rascunho', rascunho: rascunhoNovo });
            setVisaoMobile('editor');
          } else if (notaInicial) {
            selecionarNota(notaInicial);
          } else if (etapaRotaId != null || objetivoRotaId != null) {
            dispatch({ tipo: 'criar-rascunho', etapaId: etapaRotaId, objetivoId: objetivoRotaId });
          }
        }
      })
      .catch((erro) => {
        if (!cancelado) {
          dispatch({
            tipo: 'carregamento-falhou',
            mensagem: erro.message || 'Não foi possível carregar suas anotações.',
          });
        }
      });

    return () => {
      cancelado = true;
    };
  }, [notaRotaId, etapaRotaId, objetivoRotaId, selecionarNota, usuarioRascunho]);

  // Se a nota selecionada tiver uma ilha vinculada, carrega os detalhes atualizados da ilha
  useEffect(() => {
    if (estado.etapaId != null) {
      onCarregarIlha(estado.etapaId).catch(() => {});
    }
  }, [estado.etapaId, onCarregarIlha]);

  const rascunhoSujo = rascunhoNotasSujo(estado);

  useEffect(() => {
    if (!estado.notaNova && estado.idSelecionado == null) return;
    if (!rascunhoSujo) {
      removerRascunho(localStorage, usuarioRascunho, estado.notaNova ? 'nova' : estado.idSelecionado);
      return;
    }
    salvarRascunho(localStorage, usuarioRascunho, estado.notaNova ? 'nova' : estado.idSelecionado, dadosAtualizacaoNota(estado));
  }, [estado, rascunhoSujo, usuarioRascunho]);

  // Sincroniza estado de rascunho sujo com o App pai
  useEffect(() => {
    onNotasRascunhoSujo?.(rascunhoSujo);
  }, [onNotasRascunhoSujo, rascunhoSujo]);

  useEffect(() => {
    onRegistrarDescarteNota?.(() => {
      removerRascunho(localStorage, usuarioRascunho, estado.notaNova ? 'nova' : estado.idSelecionado);
      dispatch({ tipo: 'descartar-rascunho' });
    });
    return () => onRegistrarDescarteNota?.(null);
  }, [onRegistrarDescarteNota, estado.idSelecionado, estado.notaNova, usuarioRascunho]);

  // Alerta antes de fechar a janela com alterações pendentes
  useEffect(() => {
    if (!rascunhoSujo) return undefined;
    const avisarAntesDeSair = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', avisarAntesDeSair);
    return () => window.removeEventListener('beforeunload', avisarAntesDeSair);
  }, [rascunhoSujo]);

  async function handleCriarNota() {
    if (!(await handleSalvarNota())) return;
    setTituloNovaNota('');
    setVinculoNovaNota('independente');
    setCriandoNota(true);
  }

  function confirmarCriacao(evento) {
    evento.preventDefault();
    const titulo = tituloNovaNota.trim();
    if (!titulo) return;
    const etapaId = vinculoNovaNota.startsWith('ilha:') ? Number(vinculoNovaNota.slice(5)) : null;
    const objetivoId = vinculoNovaNota.startsWith('mapa:') ? Number(vinculoNovaNota.slice(5)) : null;
    dispatch({ tipo: 'criar-rascunho', etapaId, objetivoId });
    dispatch({ tipo: 'editar-titulo', titulo });
    setCriandoNota(false);
    setVisaoMobile('editor');
  }

  async function handleSelecionarNota(nota) {
    if (nota.id === estado.idSelecionado && !estado.notaNova) {
      setVisaoMobile('editor');
      return;
    }
    if (!(await handleSalvarNota())) return;
    selecionarNota(nota);
    setVisaoMobile('editor');
  }

  const handleSalvarNota = useCallback(async (opcoes = {}) => {
    if (!rascunhoSujo) return true;
    if (!estado.titulo.trim()) {
      dispatch({ tipo: 'salvamento-falhou', mensagem: 'Informe um título para salvar a anotação.' });
      return false;
    }
    if (estado.conflito || estado.salvando || salvamentoEmCurso.current) return false;

    salvamentoEmCurso.current = true;
    dispatch({ tipo: 'salvamento-iniciado' });
    try {
      const nota = estado.notaNova
        ? await notasAPI.criar({
            titulo: estado.titulo.trim(),
            conteudo: estado.conteudo,
            objetivoId: estado.objetivoId,
            etapaId: estado.etapaId,
          }, opcoes)
        : await notasAPI.atualizar(
            estado.idSelecionado,
            dadosAtualizacaoNota({ ...estado, titulo: estado.titulo.trim() }), opcoes,
          );
      removerRascunho(localStorage, usuarioRascunho, estado.notaNova ? 'nova' : estado.idSelecionado);
      dispatch({ tipo: estado.notaNova ? 'nota-criada' : 'nota-atualizada', nota });
      return true;
    } catch (erro) {
      dispatch({
        tipo: 'salvamento-falhou',
        conflito: erro.status === 409,
        mensagem: erro.message || 'Não foi possível salvar a anotação.',
      });
      return false;
    } finally {
      salvamentoEmCurso.current = false;
    }
  }, [estado, rascunhoSujo, usuarioRascunho]);

  useEffect(() => {
    onRegistrarSalvamentoNota(handleSalvarNota);
    return () => onRegistrarSalvamentoNota(null);
  }, [handleSalvarNota, onRegistrarSalvamentoNota]);

  useEffect(() => {
    if (!rascunhoSujo) return undefined;
    const aoSair = () => { void handleSalvarNota({ keepalive: true }); };
    window.addEventListener('pagehide', aoSair);
    return () => window.removeEventListener('pagehide', aoSair);
  }, [handleSalvarNota, rascunhoSujo]);

  async function handleConfirmarExclusao() {
    if (!notaParaExcluir) return;
    dispatch({ tipo: 'exclusao-iniciada' });
    try {
      await notasAPI.remover(notaParaExcluir.id);
      removerRascunho(localStorage, usuarioRascunho, notaParaExcluir.id);
      dispatch({ tipo: 'nota-excluida', id: notaParaExcluir.id });
      setNotaParaExcluir(null);
      requestAnimationFrame(() => botaoNovaRef.current?.focus());
    } catch (erro) {
      dispatch({
        tipo: 'exclusao-falhou',
        mensagem: erro.message || 'Não foi possível excluir a anotação.',
      });
    }
  }

  // Filtragem e busca de notas
  const notasFiltradas = useMemo(() => {
    let lista = estado.notas;

    // Filtro por contexto
    if (filtroContexto === 'vinculadas') {
      lista = lista.filter((n) => n.etapaId != null || n.objetivoId != null);
    } else if (filtroContexto === 'independentes') {
      lista = lista.filter((n) => n.etapaId == null && n.objetivoId == null);
    } else if (filtroContexto.startsWith('mapa:')) {
      const mapId = Number(filtroContexto.slice(5));
      lista = lista.filter((n) => n.objetivoId === mapId);
    } else if (filtroContexto.startsWith('ilha:')) {
      const ilhaId = Number(filtroContexto.slice(5));
      lista = lista.filter((n) => n.etapaId === ilhaId);
    }

    // Busca por termo
    if (termoBusca.trim()) {
      const termo = termoBusca.toLowerCase().trim();
      lista = lista.filter((n) => {
        const tituloMatch = (n.titulo || '').toLowerCase().includes(termo);
        const textoMatch = extrairTextoDocumento(n.conteudo).toLowerCase().includes(termo);
        return tituloMatch || textoMatch;
      });
    }

    return lista;
  }, [estado.notas, filtroContexto, termoBusca]);

  const notaSelecionada = estado.notas.find((n) => n.id === estado.idSelecionado);
  const temNotaAtiva = estado.notaNova || notaSelecionada != null;
  const chaveEditor = estado.notaNova ? `nova-${estado.chaveEditorNovo}` : `nota-${estado.idSelecionado}`;

  // Seletor de vínculo: valor formatado
  const valorVinculoAtual = estado.etapaId != null
    ? `ilha:${estado.etapaId}`
    : estado.objetivoId != null
      ? `mapa:${estado.objetivoId}`
      : 'independente';

  function handleAlterarVinculo(e) {
    const valor = e.target.value;
    if (valor.startsWith('ilha:')) {
      const id = Number(valor.slice(5));
      dispatch({ tipo: 'alterar-associacao', objetivoId: null, etapaId: id });
    } else if (valor.startsWith('mapa:')) {
      const id = Number(valor.slice(5));
      dispatch({ tipo: 'alterar-associacao', objetivoId: id, etapaId: null });
    } else {
      dispatch({ tipo: 'alterar-associacao', objetivoId: null, etapaId: null });
    }
  }



  return (
    <div className="farol-workspace anotacoes-workspace-root">
      {/* Sidebar Principal do Farol */}
      <Sidebar activeItem="Anotações" onNavegar={onNavegar} onLogout={onLogout} />

      {/* Área de Trabalho Principal */}
      <div className="anotacoes-workspace-main">
        {/* Barra Superior do Workspace */}
        <header className="anotacoes-topbar">
          <div className="flex items-center gap-3 min-w-0">
            <span className="anotacoes-brand-icon">
              <Icon name="notebook" size={20} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-white tracking-tight truncate">
                  Anotações
                </h1>
              </div>
            </div>
          </div>

          {/* Estatísticas e Ações de Topo */}
          <div className="flex items-center gap-2">
{/* Botão de Criação de Nota */}
            <button
              type="button"
              onClick={handleCriarNota}
              ref={botaoNovaRef}
              disabled={estado.salvando || estado.carregando}
              className="mare-botao mare-botao-primario anotacoes-botao-nova"
              title="Criar nova anotação"
              aria-label="Criar nova anotação"
            >
              <Icon name="plus" size={24} />
            </button>
          </div>
        </header>

        {/* Barra de Navegação Mobile (telas pequenas) */}
        <div className="anotacoes-mobile-nav md:hidden">
          <button
            type="button"
            onClick={() => setVisaoMobile('lista')}
            aria-pressed={visaoMobile === 'lista'}
            className={`anotacoes-mobile-nav-btn ${visaoMobile === 'lista' ? 'ativo' : ''}`}
          >
            <Icon name="list" size={14} />
            <span>Lista ({notasFiltradas.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setVisaoMobile('editor')}
            aria-pressed={visaoMobile === 'editor'}
            className={`anotacoes-mobile-nav-btn ${visaoMobile === 'editor' ? 'ativo' : ''}`}
          >
            <Icon name="edit" size={14} />
            <span>Editor</span>
          </button>
</div>

        {/* Corpo do Workspace: Grid de 3 Colunas */}
        <div className="anotacoes-grid-container">
          {/* COLUNA 1: LISTA DE ANOTAÇÕES (SIDEBAR INTERNA)           */}
          <aside className={`anotacoes-coluna-lista ${visaoMobile !== 'lista' ? 'oculto-mobile' : ''}`}>
            {/* Campo de Busca em Tempo Real */}
            <div className="anotacoes-busca-wrapper">
              <span className="anotacoes-busca-icone">
                <Icon name="search" size={16} />
              </span>
              <input
                type="text"
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                placeholder="Buscar por título ou conteúdo..."
                className="mare-campo anotacoes-busca-input"
                aria-label="Buscar anotações"
              />
              {termoBusca && (
                <button
                  type="button"
                  onClick={() => setTermoBusca('')}
                  className="anotacoes-busca-limpar"
                  title="Limpar busca"
                  aria-label="Limpar busca"
                >
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>

            {/* Filtro Contextual */}
            <div className="anotacoes-filtro-wrapper">
              <label htmlFor="anotacoes-filtro" className="text-xs text-farol-muted flex items-center justify-between">
                <span>Filtrar por vínculo</span>
              </label>
              <select
                id="anotacoes-filtro"
                value={filtroContexto}
                onChange={(e) => setFiltroContexto(e.target.value)}
                className="mare-campo anotacoes-filtro-select"
              >
                <option value="todas">Todas as anotações</option>
                <option value="vinculadas">Vinculadas a mapas ou ilhas</option>
                <option value="independentes">Apenas notas independentes</option>
                {objetivos.map((obj) => (
                  <optgroup key={`mapa-${obj.id}`} label={`Mapa · ${obj.nome || obj.titulo}`}>
                    <option value={`mapa:${obj.id}`}>Notas do Mapa {obj.nome || obj.titulo}</option>
                    {(obj.etapas ?? []).map((etp) => (
                      <option key={`ilha-${etp.id}`} value={`ilha:${etp.id}`}>
                        ↳ Ilha: {etp.texto ?? etp.titulo}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {/* Lista de Cards de Anotações */}
            <div className="anotacoes-cards-lista" role="group" aria-label="Anotações encontradas">
              {estado.carregando && (
                <div className="anotacoes-estado-msg">
                  <span className="anotacoes-spinner" />
                  <p>Carregando anotações…</p>
                </div>
              )}

              {!estado.carregando && estado.erro && (
                <div className="mare-aviso-erro anotacoes-card-erro" role="alert">
                  <p><Icon name="alertCircle" size={16} /> {estado.erro}</p>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ tipo: 'carregamento-iniciado' });
                      notasAPI.listar().then(
                        (notas) => dispatch({ tipo: 'carregamento-concluido', notas }),
                        (erro) => dispatch({ tipo: 'carregamento-falhou', mensagem: erro.message })
                      );
                    }}
                    className="mare-botao"
                  >
                    Tentar novamente
                  </button>
                </div>
              )}

              {!estado.carregando && !estado.erro && notasFiltradas.length === 0 && (
                <div className="anotacoes-estado-vazio-lista">
                  <Icon name="notebook" size={24} className="text-slate-600 mb-2" />
                  <p className="font-semibold text-slate-300">Nenhuma anotação encontrada</p>
                  <p className="text-xs text-slate-400 mt-1">
                    {termoBusca
                      ? `Nenhum resultado para "${termoBusca}".`
                      : 'Crie uma anotação para começar seu caderno de estudos.'}
                  </p>
                  {termoBusca && (
                    <button
                      type="button"
                      onClick={() => setTermoBusca('')}
                      className="mt-3 text-xs text-sky-400 hover:underline"
                    >
                      Limpar filtro de busca
                    </button>
                  )}
                </div>
              )}

              {!estado.carregando &&
                notasFiltradas.map((nota) => {
                  const ativa = estado.idSelecionado === nota.id && !estado.notaNova;
                  const { ilha, mapa } = encontrarIlhaEMapa(objetivos, nota.etapaId);
                  const previa = extrairPreviaDocumento(nota.conteudo);

                  return (
                    <button
                      type="button"
                      disabled={estado.salvando}
                      key={nota.id}
                      className={`anotacoes-item-card ${ativa ? 'ativo' : ''}`}
                      onClick={() => handleSelecionarNota(nota)}
                      aria-pressed={ativa}
                    >
                      <strong className="anotacoes-item-titulo truncate">{nota.titulo || 'Sem título'}</strong>
                      <span className="anotacoes-item-previa line-clamp-2">{previa}</span>

                      <span className="anotacoes-item-rodape">
                        {ilha ? (
                          <span
                            className="anotacoes-badge-ilha"
                            title={`Vinculada à Ilha ${ilha.texto ?? ilha.titulo} (${mapa?.nome ?? ''})`}
                          >
                            <Icon name="map" size={11} />
                            <span className="truncate max-w-[130px]">{ilha.texto ?? ilha.titulo}</span>
                          </span>
                        ) : nota.objetivoId ? (
                          <span className="anotacoes-badge-mapa">
                            <Icon name="target" size={11} />
                            <span>{objetivos.find((item) => item.id === nota.objetivoId)?.nome ?? 'Mapa'}</span>
                          </span>
                        ) : (
                          <span className="anotacoes-badge-independente">Independente</span>
                        )}

                        <span className="anotacoes-item-data">
                          {formatarDataAmigavel(nota.atualizadoEm || nota.criadoEm)}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
          </aside>

          {/* COLUNA 2: ÁREA CENTRAL DE EDIÇÃO                         */}
          <main className={`anotacoes-coluna-editor ${visaoMobile !== 'editor' ? 'oculto-mobile' : ''}`}>
            {temNotaAtiva ? (
              <div className="anotacoes-editor-container">
                {/* Cabeçalho do Editor */}
                <div className="anotacoes-editor-cabecalho">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    {/* Campo de Título da Nota */}
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={estado.titulo}
                        onChange={(e) => dispatch({ tipo: 'editar-titulo', titulo: e.target.value })}
                        placeholder="Título da anotação..."
                        className="anotacoes-titulo-input"
                        aria-label="Título da anotação"
                        disabled={estado.salvando}
                        maxLength={200}
                      />
                    </div>

                    {/* Barra de Status e Ações de Salvamento */}
                    <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                      {/* Indicador de Status de Salvamento */}
                      <div className="anotacoes-status-salvamento" role="status">
                        {estado.salvando ? (
                          <span className="anotacoes-status-badge salvando">
                            <span className="anotacoes-mini-spinner" />
                            <span>Salvando...</span>
                          </span>
                        ) : estado.conflito ? (
                          <span className="anotacoes-status-badge conflito" title="Versão alterada em outra sessão">
                            <Icon name="alertCircle" size={14} />
                            <span>Conflito de versão</span>
                          </span>
                        ) : estado.erro ? (
                          <span className="anotacoes-status-badge erro" title={estado.erro}>
                            <Icon name="alertCircle" size={14} />
                            <span>Erro ao salvar</span>
                          </span>
                        ) : !rascunhoSujo ? (
                          <span className="anotacoes-status-badge salvo">
                            <Icon name="check" size={12} />
                            <span>{estado.notaNova ? 'Rascunho' : 'Salvo'}</span>
                          </span>
                        ) : null}
                      </div>

                      {estado.erro && !estado.conflito && <button
                        type="button"
                        onClick={() => handleSalvarNota()}
                        disabled={estado.salvando || !rascunhoSujo || !estado.titulo.trim() || estado.conflito}
                        className="mare-botao"
                        title="Tentar salvar novamente"
                      >
                        Tentar novamente
                      </button>}

                      {/* Botão de Excluir Nota */}
                      {notaSelecionada && (
                        <button
                          type="button"
                          disabled={estado.salvando}
                          onClick={() => setNotaParaExcluir(notaSelecionada)}
                          className="anotacoes-btn-excluir-editor"
                          title="Excluir nota"
                          aria-label="Excluir nota"
                        >
                          <Icon name="trash" size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Seletor de Vínculo com a Ilha */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-[#1E293B]">
                    <label htmlFor="anotacao-vinculo" className="flex items-center gap-1.5 text-xs text-slate-400">
                      <Icon name="map" size={13} className="text-sky-400" />
                      <span>Vínculo da anotação</span>
                    </label>

                    <select id="anotacao-vinculo"
                      disabled={estado.salvando}
                      value={valorVinculoAtual}
                      onChange={handleAlterarVinculo}
                      className="mare-campo anotacoes-vinculo-select"
                      aria-label="Vincular anotação a um mapa ou ilha"
                    >
                      <option value="independente">Independente</option>
                      {objetivos.map((obj) => (
                        <optgroup key={`vinculo-obj-${obj.id}`} label={`Mapa: ${obj.nome || obj.titulo}`}>
                          <option value={`mapa:${obj.id}`}>Mapa completo ({obj.nome || obj.titulo})</option>
                          {(obj.etapas ?? []).map((etp) => (
                            <option key={`vinculo-etp-${etp.id}`} value={`ilha:${etp.id}`}>
                              ↳ Ilha: {etp.texto ?? etp.titulo}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>


                  </div>
                </div>

                {/* Aviso de Conflito Concorrente */}
                {estado.conflito && (
                  <div className="anotacoes-alerta-conflito" role="alert">
                    <Icon name="alertCircle" size={16} className="text-amber-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-amber-200 text-xs">Alteração em outra sessão</p>
                      <p className="text-[11px] text-amber-100/90 mt-0.5">
                        Esta anotação foi modificada em outra sessão. Seu rascunho local está preservado para que você não perca seu texto. Copie suas alterações antes de recarregar.
                      </p>
                    </div>
                  </div>
                )}

                {/* Editor BlockNote */}
                <div className="anotacoes-editor-corpo">
                  <BlockNoteEditor
                    key={chaveEditor}
                    initialContent={estado.conteudo}
                    autoFocus={estado.notaNova}
                    onDocumentChange={(conteudo) => dispatch({ tipo: 'editar-conteudo', conteudo })}
                    readOnly={estado.salvando}
                  />
                </div>
              </div>
            ) : (
              /* Estado Vazio Quando Nenhuma Nota Está Selecionada */
              <div className="anotacoes-editor-vazio-container">
                <div className="anotacoes-editor-vazio-box">
                  <span className="anotacoes-editor-vazio-icone"><Icon name="notebook" size={32} /></span>
                  <h2>{estado.carregando ? 'Carregando anotações…' : estado.erro ? 'Não foi possível abrir o caderno'
                    : estado.notas.length ? 'Selecione uma anotação' : 'Crie sua primeira anotação'}</h2>
                  {!estado.carregando && !estado.erro && (
                    <p>{estado.notas.length
                      ? 'Escolha uma nota na lista para abrir o editor.'
                      : 'Registre ideias e resumos e, se quiser, vincule a nota a um mapa ou ilha.'}</p>
                  )}
                  {!estado.carregando && !estado.erro && !estado.notas.length && (
                    <button type="button" className="mare-botao mare-botao-primario" onClick={handleCriarNota}>
                      Criar anotação <Icon name="arrowRight" size={16} />
                    </button>
                  )}

                </div>
              </div>
            )}
          </main>

</div>
      </div>

      {criandoNota && (
        <DialogoMare className="anotacoes-dialogo" aria-labelledby="titulo-nova-nota" onFechar={() => setCriandoNota(false)}>
          <form onSubmit={confirmarCriacao} className="anotacoes-criar-form">
            <h2 id="titulo-nova-nota">Nova anotação</h2>
            <label htmlFor="nova-nota-titulo">Título</label>
            <input className="mare-campo" id="nova-nota-titulo" value={tituloNovaNota} onChange={(evento) => setTituloNovaNota(evento.target.value)} required maxLength={200} autoFocus />
            <label htmlFor="nova-nota-vinculo">Vínculo</label>
            <select className="mare-campo" id="nova-nota-vinculo" value={vinculoNovaNota} onChange={(evento) => setVinculoNovaNota(evento.target.value)}>
              <option value="independente">Sem vínculo</option>
              {objetivos.map((mapa) => (
                <optgroup key={mapa.id} label={mapa.nome}>
                  <option value={`mapa:${mapa.id}`}>Mapa: {mapa.nome}</option>
                  {(mapa.etapas ?? []).map((ilha) => <option key={ilha.id} value={`ilha:${ilha.id}`}>Ilha: {ilha.texto}</option>)}
                </optgroup>
              ))}
            </select>
            <div className="anotacoes-criar-acoes">
              <button className="mare-botao" type="button" onClick={() => setCriandoNota(false)}>Cancelar</button>
              <button className="mare-botao mare-botao-primario" type="submit" disabled={!tituloNovaNota.trim()}>Criar anotação</button>
            </div>
          </form>
        </DialogoMare>
      )}

      {/* Modal de Confirmação de Exclusão */}
      {notaParaExcluir && (
        <DialogoMare className="anotacoes-dialogo" aria-labelledby="titulo-excluir"
          bloqueado={estado.salvando} onFechar={() => setNotaParaExcluir(null)}>
            <div className="flex items-center gap-3 text-red-400">
              <Icon name="trash" size={20} />
              <h3 id="titulo-excluir" className="text-sm font-bold text-white">
                Excluir anotação?
              </h3>
            </div>
            <p className="mt-2 text-xs text-slate-300 leading-relaxed">
              Tem certeza que deseja excluir <strong>“{notaParaExcluir.titulo || 'Sem título'}”</strong>? Esta ação não pode ser desfeita.
            </p>
            {estado.erro && <p role="alert" className="mare-aviso-erro mt-2">{estado.erro}</p>}
            <div className="anotacoes-criar-acoes mt-5">
              <button
                type="button"
                disabled={estado.salvando}
                onClick={() => setNotaParaExcluir(null)}
                className="mare-botao"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={estado.salvando}
                onClick={handleConfirmarExclusao}
                className="mare-botao mare-botao-perigo"
              >
                Excluir permanentemente
              </button>
            </div>
        </DialogoMare>
      )}
    </div>
  );
}
