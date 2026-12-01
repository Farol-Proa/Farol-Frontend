import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { listarMensagensMentoria, enviarMensagemMentoria } from '../../services/mentoriaApi.js';
import Icon from '../../components/Icon.jsx';

export default function ChatMentoria({
  vinculoId,
  nomeContato = 'Mentor',
  cargoContato = '',
}) {
  const [mensagens, setMensagens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [novoTexto, setNovoTexto] = useState('');
  const [erro, setErro] = useState('');

  const listaMensagensRef = useRef(null);
  const acompanharMensagensRef = useRef(true);
  const usuarioLogado = JSON.parse(sessionStorage.getItem('usuario') || '{}');
  const meuEmail = (usuarioLogado.email || '').toLowerCase();

  const carregarMensagens = useCallback(async (silencioso = false) => {
    if (!vinculoId) return;
    if (!silencioso) setCarregando(true);
    setErro('');

    try {
      const lista = await listarMensagensMentoria(vinculoId);
      setMensagens(lista || []);
    } catch (err) {
      if (!silencioso) {
        setErro(err.message || 'Não foi possível carregar as mensagens.');
      }
    } finally {
      if (!silencioso) setCarregando(false);
    }
  }, [vinculoId]);

  useEffect(() => {
    carregarMensagens();
    const timer = setInterval(() => {
      carregarMensagens(true);
    }, 6000); // Polling suave para sincronização em tempo real
    return () => clearInterval(timer);
  }, [carregarMensagens]);

  useLayoutEffect(() => {
    const lista = listaMensagensRef.current;
    // Role apenas a conversa e preserve a posição de quem está lendo o histórico.
    if (acompanharMensagensRef.current) lista.scrollTop = lista.scrollHeight;
  }, [mensagens]);

  async function handleEnviar(event) {
    event?.preventDefault();
    const textoLimpo = novoTexto.trim();
    if (!textoLimpo || enviando || !vinculoId) return;

    setEnviando(true);
    setErro('');

    try {
      const enviada = await enviarMensagemMentoria(vinculoId, textoLimpo);
      acompanharMensagensRef.current = true;
      setMensagens((anteriores) => [...anteriores, enviada]);
      setNovoTexto('');
    } catch (err) {
      setErro(err.message || 'Erro ao enviar mensagem.');
    } finally {
      setEnviando(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      handleEnviar();
    }
  }

  function formatarHora(dataHoraString) {
    if (!dataHoraString) return '';
    try {
      const d = new Date(dataHoraString);
      return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  }

  return (
    <section className="mentoria-chat" aria-label={`Conversa com ${nomeContato}`}>
      {/* Cabeçalho do Chat */}
      <div className="mentoria-chat-cabecalho flex items-center justify-between gap-2 bg-(--mare-painel) border-b border-(--mare-contorno)">
        <div className="flex min-w-0 items-center gap-3">
          <div className="w-10 h-10 rounded-full mentoria-avatar flex items-center justify-center font-bold text-white">
            {nomeContato.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-100">{nomeContato}</h3>
            {cargoContato && <p className="truncate text-xs text-slate-400">{cargoContato}</p>}
          </div>
        </div>

        <button
          type="button"
          onClick={() => carregarMensagens(false)}
          className="p-2 text-slate-400 hover:text-slate-200 hover:bg-[#1A2C50] rounded-lg transition-colors"
          title="Atualizar mensagens"
          aria-label="Atualizar mensagens"
        >
          <Icon name="refresh" size={16} />
        </button>
      </div>

      {/* Área de Mensagens */}
      <div
        className="mentoria-chat-mensagens space-y-4"
        ref={listaMensagensRef}
        role="region"
        aria-label="Mensagens"
        tabIndex={0}
        onScroll={(event) => {
          const { scrollHeight, clientHeight, scrollTop } = event.currentTarget;
          acompanharMensagensRef.current = scrollHeight - clientHeight - scrollTop <= 48;
        }}
      >
        {carregando && mensagens.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">
            <span className="animate-spin inline-block mr-2">◌</span> Carregando conversa...
          </div>
        ) : erro && mensagens.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-rose-400 text-sm gap-2">
            <p>{erro}</p>
            <button
              onClick={() => carregarMensagens()}
              className="text-xs px-3 py-1 bg-rose-950/50 border border-rose-800 rounded-lg text-rose-200 hover:bg-rose-900/50"
            >
              Tentar novamente
            </button>
          </div>
        ) : mensagens.length === 0 ? (
          <div className="flex min-h-full flex-col items-center justify-center py-3 text-center text-slate-400">
            <div className="w-14 h-14 rounded-full bg-[#12203E] border border-(--mare-contorno) flex items-center justify-center text-sky-400 mb-3 shadow-inner">
              <Icon name="message-square" size={26} />
            </div>
            <h4 className="text-base font-semibold text-slate-200">Nenhuma mensagem ainda</h4>
            <p className="text-sm text-slate-400 max-w-sm mt-1">
              Envie a primeira mensagem para iniciar o alinhamento com {nomeContato}.
            </p>
          </div>
        ) : (
          mensagens.map((msg, index) => {
            const enviadaPorMim = (msg.remetenteEmail || '').toLowerCase() === meuEmail;
            return (
              <div
                key={msg.id || index}
                className={`flex flex-col ${enviadaPorMim ? 'items-end' : 'items-start'}`}
              >
                <div className="text-[11px] text-slate-400 mb-1 px-1">
                  {enviadaPorMim ? 'Você' : msg.remetenteNome || nomeContato} • {formatarHora(msg.criadoEm)}
                </div>
                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm break-words whitespace-pre-wrap ${
                    enviadaPorMim
                      ? 'bg-(--mare-acao) text-white rounded-tr-none'
                      : 'bg-[#15233E] border border-[#26395C] text-slate-100 rounded-tl-none'
                  }`}
                >
                  {msg.conteudo}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Caixa de Digitação */}
      <form onSubmit={handleEnviar} className="mentoria-chat-envio bg-(--mare-painel) border-t border-(--mare-contorno)">
        {erro && <div className="text-xs text-rose-400 mb-2 px-1">{erro}</div>}
        <div className="flex items-end gap-2">
          <textarea
            value={novoTexto}
            onChange={(e) => setNovoTexto(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Mensagem"
            placeholder="Escreva uma mensagem…"
            rows={2}
            className="mare-campo flex-1 resize-none"
          />
          <button
            type="submit"
            disabled={enviando || !novoTexto.trim()}
            className="mare-botao mare-botao-primario"
            aria-label="Enviar mensagem"
          >
            <span>{enviando ? 'Enviando...' : 'Enviar'}</span>
            <Icon name="send" size={15} />
          </button>
        </div>
      </form>
    </section>
  );
}
