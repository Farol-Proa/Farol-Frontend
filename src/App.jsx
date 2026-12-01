import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useBlocker,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useDadosDashboard } from './dashboard/useDadosDashboard';
import Ilhas from './pages/Ilhas';
import CalendarioWorkspace from './pages/CalendarioWorkspace';
import MentoriaWorkspace from './pages/MentoriaWorkspace';
import AnotacoesWorkspace from './pages/AnotacoesWorkspace';
import ConfiguracoesWorkspace from './pages/ConfiguracoesWorkspace';
import EvolucaoWorkspace from './pages/EvolucaoWorkspace';
import LandingPage from './pages/LandingPage';
import Painel from './pages/Painel';
import Autenticacao from './pages/Autenticacao';
import ConfirmarMentor from './pages/ConfirmarMentor';
import { PerfilMentorContext, useConsultarPerfilMentor } from './pages/Mentoria/perfilMentor.js';
import { criarUrlDaPagina, lerContextoDaRota, resolverPagina } from './routes';

function tokenEstaValido(token) {
  if (!token) return false;

  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

function RotaAutenticada() {
  const location = useLocation();
  return tokenEstaValido(sessionStorage.getItem('token'))
    ? <Outlet />
    : <Navigate to="/login" replace state={{ from: location }} />;
}

function PaginaNaoEncontrada() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#080E1A] px-6 text-center text-slate-100">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">Erro 404</p>
      <h1 className="text-3xl font-bold">Não encontramos essa página</h1>
      <p className="max-w-md text-slate-300">Confira o endereço ou volte para o início do Farol.</p>
      <Link className="rounded-full bg-sky-300 px-5 py-3 font-semibold text-slate-950" to="/">
        Voltar ao início
      </Link>
    </main>
  );
}

function RedirecionarIlhasLegadas() {
  const location = useLocation();
  const sufixo = location.pathname.slice('/ilhas'.length);
  return <Navigate to={`/mapas${sufixo}${location.search}`} replace />;
}

function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const caminhoAtual = location.pathname;
  const paginaAtiva = resolverPagina(caminhoAtual) ?? 'Início';
  const contextoRota = lerContextoDaRota(paginaAtiva, location.search, location.pathname);
  const objetivoSelecionado = paginaAtiva === 'Ilhas' ? contextoRota.objetivoId : null;
  const etapaSelecionadaInicial = paginaAtiva === 'Ilhas' ? contextoRota.etapaId : null;
  const tarefaFocoId = paginaAtiva === 'Ilhas' ? contextoRota.tarefaId : null;
  const abrirModalObjetivo = paginaAtiva === 'Ilhas' && contextoRota.abrirModal;
  const abrirModalIa = paginaAtiva === 'Ilhas' && contextoRota.abrirModalIa;
  const contextoNotas = paginaAtiva === 'Anotações' ? contextoRota : null;
  const [mostrarPainel, setMostrarPainel] = useState(() =>
    tokenEstaValido(sessionStorage.getItem('token')),
  );
  const [mostrarAutenticacao, setMostrarAutenticacao] = useState(() =>
    new URLSearchParams(window.location.search).get('entrar') === 'true',
  );
  const [notasSujo, setNotasSujo] = useState(false);
  const descarteNotaRef = useRef(() => {});
  const salvarNotaRef = useRef(async () => false);
  const navegacaoSalvandoRef = useRef(false);
  const [authLink, setAuthLink] = useState(() => {
    const parametros = new URLSearchParams(window.location.search);
    const verificationToken = parametros.get('verify');
    const resetToken = parametros.get('reset');
    return verificationToken || resetToken ? { verificationToken, resetToken } : null;
  });
  const dadosDashboard = useDadosDashboard();
  const acessoMentoria = useConsultarPerfilMentor(mostrarPainel);
  const { limparObjetivos, recarregarObjetivos } = dadosDashboard;

  const finalizarLinkAutenticacao = useCallback(() => {
    setAuthLink(null);
    setMostrarAutenticacao(true);
    navigate({ pathname: location.pathname, search: '', hash: '' }, { replace: true });
  }, [location.pathname, navigate]);

  const atualizarEstadoRascunhoNota = useCallback((sujo) => {
    setNotasSujo(sujo);
  }, []);

  const registrarDescarteNota = useCallback((descarte) => {
    descarteNotaRef.current = descarte ?? (() => {});
  }, []);

  const registrarSalvamentoNota = useCallback((salvar) => {
    salvarNotaRef.current = salvar ?? (async () => false);
  }, []);

  const fazerLogout = useCallback(() => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('usuario');
    setNotasSujo(false);
    limparObjetivos();
    setMostrarPainel(false);
    setMostrarAutenticacao(false);
    navigate('/', { replace: true });
  }, [limparObjetivos, navigate]);

  const concluirLogin = useCallback(() => {
    setMostrarAutenticacao(false);
    setAuthLink(null);
    setMostrarPainel(true);
    recarregarObjetivos();

    const origem = location.state?.from;
    const destino = origem ? `${origem.pathname}${origem.search ?? ''}${origem.hash ?? ''}` : '/';
    navigate(destino, { replace: true });
  }, [location.state, navigate, recarregarObjetivos]);

  useEffect(() => {
    const verificarSessaoNavegador = () => {
      if (!tokenEstaValido(sessionStorage.getItem('token'))) {
        setMostrarPainel(false);
        setMostrarAutenticacao(new URLSearchParams(window.location.search).get('entrar') === 'true');
      }
    };

    window.addEventListener('pageshow', verificarSessaoNavegador);
    return () => window.removeEventListener('pageshow', verificarSessaoNavegador);
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token || !mostrarPainel) return undefined;

    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      const tempoRestante = payload.exp * 1000 - Date.now();
      if (tempoRestante <= 0) {
        const temporizador = setTimeout(fazerLogout, 0);
        return () => clearTimeout(temporizador);
      }

      const temporizador = setTimeout(fazerLogout, tempoRestante);
      return () => clearTimeout(temporizador);
    } catch {
      const temporizador = setTimeout(fazerLogout, 0);
      return () => clearTimeout(temporizador);
    }
  }, [mostrarPainel, fazerLogout]);

  useEffect(() => {
    const tratarSessaoExpirada = () => {
      fazerLogout();
      setMostrarAutenticacao(true);
    };
    window.addEventListener('farol:auth-expired', tratarSessaoExpirada);
    return () => window.removeEventListener('farol:auth-expired', tratarSessaoExpirada);
  }, [fazerLogout]);

  const podeBloquearNavegacao = useCallback(({ currentLocation, nextLocation }) => (
    notasSujo
    && currentLocation.pathname.startsWith('/anotacoes')
    && (currentLocation.pathname !== nextLocation.pathname
      || currentLocation.search !== nextLocation.search
      || currentLocation.hash !== nextLocation.hash)
  ), [notasSujo]);
  const bloqueador = useBlocker(podeBloquearNavegacao);

  useEffect(() => {
    if (bloqueador.state !== 'blocked' || navegacaoSalvandoRef.current) return;
    navegacaoSalvandoRef.current = true;
    salvarNotaRef.current().then((salvo) => {
      if (salvo) bloqueador.proceed();
      else bloqueador.reset();
    }).catch(() => bloqueador.reset()).finally(() => { navegacaoSalvandoRef.current = false; });
  }, [bloqueador]);

  useEffect(() => {
    if (!notasSujo) return undefined;
    const avisarAntesDeFechar = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', avisarAntesDeFechar);
    return () => window.removeEventListener('beforeunload', avisarAntesDeFechar);
  }, [notasSujo]);

  const navegar = useCallback((destino, opcoes = {}) => {
    const url = criarUrlDaPagina(destino, opcoes);
    navigate(url);

    if (destino === 'Início' || destino === 'Planos') {
      const rolagem = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
      window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: rolagem }));
    }
  }, [navigate]);

  const propriedadesIlhas = {
    onNavegar: navegar,
    onLogout: sairPainel,
    objetivoSelecionado,
    etapaSelecionadaInicial,
    tarefaFocoId,
    abaSelecionadaInicial: contextoRota?.aba,
    onLimparFocoTarefa: () => {
      navigate(criarUrlDaPagina('Ilhas', { objetivoId: objetivoSelecionado }), { replace: true });
    },
    abrirModalObjetivo,
    abrirModalIa,
    objetivos: dadosDashboard.objetivos,
    onAdicionarObjetivo: dadosDashboard.adicionarObjetivo,
    onGerarObjetivoIa: dadosDashboard.gerarObjetivoIa,
    onRemoverObjetivo: dadosDashboard.removerObjetivo,
    onAdicionarEtapa: dadosDashboard.adicionarEtapa,
    onAdicionarTarefa: dadosDashboard.adicionarTarefa,
    onAtualizarPrazoTarefa: dadosDashboard.atualizarPrazoTarefa,
    onAlternarTarefa: dadosDashboard.alternarTarefa,
    onRemoverTarefa: dadosDashboard.removerTarefa,
    onAtualizarTarefa: dadosDashboard.atualizarTarefa,
    onAtualizarIlha: dadosDashboard.atualizarIlha,
    onRemoverIlha: dadosDashboard.removerIlha,
    onAtualizarPosicaoIlha: dadosDashboard.atualizarPosicaoIlha,
    onAtualizarPosicaoDestinoFinal: dadosDashboard.atualizarPosicaoDestinoFinal,
    onConectarDestinoFinal: dadosDashboard.conectarDestinoFinal,
    onCriarConexao: dadosDashboard.criarConexao,
    onRemoverConexao: dadosDashboard.removerConexao,
    onConcluirTopico: dadosDashboard.concluirTopico,
    onCriarTopico: dadosDashboard.criarTopico,
    onAtualizarTopico: dadosDashboard.atualizarTopico,
    onRemoverTopico: dadosDashboard.removerTopico,
    onSalvarConteudo: dadosDashboard.salvarConteudo,
    onCarregarMapa: dadosDashboard.carregarMapa,
    onCarregarIlha: dadosDashboard.carregarIlha,
    carregando: dadosDashboard.carregando,
    erro: dadosDashboard.erro,
  };

  async function sairPainel() {
    if (notasSujo && !(await salvarNotaRef.current())) return;
    fazerLogout();
  }

  const parametrosUrl = new URLSearchParams(location.search);
  const estaNaPaginaInicial = caminhoAtual === '/' || caminhoAtual === '/planos';
  const telaInicial = authLink || mostrarAutenticacao
    ? (
      <Autenticacao
        initialVerificationToken={authLink?.verificationToken}
        initialResetToken={authLink?.resetToken}
        onAuthLinkHandled={finalizarLinkAutenticacao}
        onLoginSuccess={concluirLogin}
      />
    )
    : !mostrarPainel
      ? <LandingPage
          onEntrar={() => navigate('/login')}
          onComecar={() => navigate('/cadastro')}
        />
      : null;

  return (
    <PerfilMentorContext.Provider value={acessoMentoria}>
      {/* O painel fica montado ao trocar de rota para preservar filtros e estado local. */}
      <div hidden={!mostrarPainel || !estaNaPaginaInicial || mostrarAutenticacao || Boolean(authLink)}>
        <Painel
          objetivos={dadosDashboard.objetivos}
          tarefas={dadosDashboard.tarefas}
          activeItem={paginaAtiva}
          onNavegar={navegar}
          onAlternarTarefa={dadosDashboard.alternarTarefa}
          onRemoverTarefa={dadosDashboard.removerTarefa}
          carregando={dadosDashboard.carregando}
          erro={dadosDashboard.erro}
          onLogout={sairPainel}
        />
      </div>

      <Routes>
        <Route path="/" element={telaInicial} />
        <Route path="/inicio" element={<Navigate to="/" replace />} />
        <Route
          path="/login"
          element={<Autenticacao key="login" telaInicial="login" onLoginSuccess={concluirLogin} />}
        />
        <Route
          path="/cadastro"
          element={<Autenticacao key="cadastro" telaInicial="register" onLoginSuccess={concluirLogin} />}
        />
        <Route
          path="/confirmar-email"
          element={(
            <Autenticacao
              initialVerificationToken={parametrosUrl.get('verify') ?? parametrosUrl.get('token')}
              onAuthLinkHandled={finalizarLinkAutenticacao}
              onLoginSuccess={concluirLogin}
            />
          )}
        />
        <Route
          path="/redefinir-senha"
          element={(
            <Autenticacao
              initialResetToken={parametrosUrl.get('reset') ?? parametrosUrl.get('token')}
              onAuthLinkHandled={finalizarLinkAutenticacao}
              onLoginSuccess={concluirLogin}
            />
          )}
        />
        <Route path="/cadastro-mentor" element={<Navigate to="/mentoria/inscricao" replace />} />
        <Route path="/login-mentor" element={<Navigate to="/mentoria" replace />} />
        <Route path="/confirmar-mentor" element={<ConfirmarMentor />} />
        <Route path="/painelMentoria" element={<Navigate to="/mentoria/mentor" replace />} />
        <Route path="/painel-mentor" element={<Navigate to="/mentoria/mentor" replace />} />
        <Route path="/ilhas/*" element={<RedirecionarIlhasLegadas />} />
        <Route path="/objetivos" element={<Navigate to="/evolucao" replace />} />
        <Route
          path="/planos"
          element={tokenEstaValido(sessionStorage.getItem('token')) ? null : <Navigate to="/#planos" replace />}
        />

        <Route element={<RotaAutenticada />}>
          <Route path="/mapas/*" element={<Ilhas {...propriedadesIlhas} />} />
          <Route path="/calendario" element={(
            <CalendarioWorkspace
              tarefas={dadosDashboard.tarefas}
              onNavegar={navegar}
              onLogout={sairPainel}
              onAlternarTarefa={dadosDashboard.alternarTarefa}
            />
          )} />
          <Route path="/mentoria" element={(
            <MentoriaWorkspace
              key="mentorado"
              onNavegar={navegar}
              onLogout={sairPainel}
              objetivos={dadosDashboard.objetivos}
              tarefas={dadosDashboard.tarefas}
            />
          )} />
          <Route path="/mentoria/inscricao" element={(
            <MentoriaWorkspace key="candidatura-mentor" inscricao onNavegar={navegar} onLogout={sairPainel} />
          )} />
          <Route path="/mentoria/mentor" element={(
            <MentoriaWorkspace key="area-mentor" comoMentor onNavegar={navegar} onLogout={sairPainel} />
          )} />
          <Route path="/anotacoes/*" element={(
            <AnotacoesWorkspace
              key={JSON.stringify(contextoNotas)}
              objetivos={dadosDashboard.objetivos}
              contexto={contextoNotas}
              onNavegar={navegar}
              onLogout={sairPainel}
              onNotasRascunhoSujo={atualizarEstadoRascunhoNota}
              onRegistrarDescarteNota={registrarDescarteNota}
              onRegistrarSalvamentoNota={registrarSalvamentoNota}
              onCarregarIlha={dadosDashboard.carregarIlha}
              onSalvarConteudo={dadosDashboard.salvarConteudo}
            />
          )} />
          <Route path="/configuracoes" element={(
            <ConfiguracoesWorkspace
              onNavegar={navegar}
              onLogout={sairPainel}
              objetivos={dadosDashboard.objetivos}
            />
          )} />
          <Route path="/evolucao" element={(
            <EvolucaoWorkspace
              onNavegar={navegar}
              onLogout={sairPainel}
              objetivos={dadosDashboard.objetivos}
              tarefas={dadosDashboard.tarefas}
            />
          )} />
        </Route>
        <Route path="*" element={<PaginaNaoEncontrada />} />
      </Routes>
    </PerfilMentorContext.Provider>
  );
}

export default App;
