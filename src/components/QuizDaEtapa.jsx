import { useEffect, useState } from 'react';
import { mapasAPI } from '../services/mapasApi.js';
import { construirRespostasQuiz, mapearCorrecoesQuiz, quizRespondido } from './quizHelpers.js';

function listaDe(resposta) {
  return Array.isArray(resposta) ? resposta : [];
}

function mensagemDoErro(erro, padrao) {
  return erro?.message || padrao;
}

function dataDaTentativa(data) {
  if (!data) return 'Data não informada';
  const instante = new Date(data);
  return Number.isNaN(instante.getTime()) ? data : instante.toLocaleString('pt-BR');
}

export default function QuizDaEtapa({ etapaId, ativo }) {
  const [quizzes, setQuizzes] = useState([]);
  const [quizId, setQuizId] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [tentativas, setTentativas] = useState([]);
  const [respostas, setRespostas] = useState({});
  const [resultado, setResultado] = useState(null);
  const [carregandoLista, setCarregandoLista] = useState(true);
  const [carregandoQuiz, setCarregandoQuiz] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [erroLista, setErroLista] = useState('');
  const [erroQuiz, setErroQuiz] = useState('');
  const [erroTentativa, setErroTentativa] = useState('');
  const [erroHistorico, setErroHistorico] = useState('');
  const [versaoLista, setVersaoLista] = useState(0);

  useEffect(() => {
    let cancelado = false;
    setQuizzes([]);
    setQuizId(null);
    setQuiz(null);
    setTentativas([]);
    setRespostas({});
    setResultado(null);
    setErroLista('');
    setCarregandoLista(true);

    mapasAPI.listarQuizzes(etapaId)
      .then((resposta) => {
        if (cancelado) return;
        const lista = listaDe(resposta);
        setQuizzes(lista);
        setQuizId(lista[0]?.id ?? null);
      })
      .catch((erro) => {
        if (!cancelado) setErroLista(mensagemDoErro(erro, 'Não foi possível carregar os quizzes desta ilha.'));
      })
      .finally(() => {
        if (!cancelado) setCarregandoLista(false);
      });

    return () => { cancelado = true; };
  }, [etapaId, versaoLista]);

  useEffect(() => {
    if (quizId == null) return undefined;
    let cancelado = false;
    setQuiz(null);
    setTentativas([]);
    setRespostas({});
    setResultado(null);
    setErroQuiz('');
    setErroTentativa('');
    setErroHistorico('');
    setCarregandoQuiz(true);
    setCarregandoHistorico(true);

    mapasAPI.quiz(quizId)
      .then((dadosPublicos) => {
        if (!cancelado) setQuiz(dadosPublicos);
      })
      .catch((erro) => {
        if (!cancelado) setErroQuiz(mensagemDoErro(erro, 'Não foi possível carregar este quiz.'));
      })
      .finally(() => {
        if (!cancelado) setCarregandoQuiz(false);
      });

    mapasAPI.listarTentativasQuiz(quizId)
      .then((historico) => {
        if (!cancelado) setTentativas(listaDe(historico));
      })
      .catch((erro) => {
        if (!cancelado) setErroHistorico(mensagemDoErro(erro, 'Não foi possível carregar seu histórico de tentativas.'));
      })
      .finally(() => {
        if (!cancelado) setCarregandoHistorico(false);
      });

    return () => { cancelado = true; };
  }, [quizId]);

  async function enviarRespostas(event) {
    event.preventDefault();
    if (!quiz || !quizRespondido(quiz.perguntas ?? [], respostas) || enviando) return;
    setEnviando(true);
    setErroTentativa('');
    try {
      const tentativa = await mapasAPI.enviarTentativaQuiz(
        quiz.id,
        construirRespostasQuiz(quiz.perguntas ?? [], respostas),
      );
      setResultado(tentativa);
      try {
        const historico = await mapasAPI.listarTentativasQuiz(quiz.id);
        setTentativas(listaDe(historico));
        setErroHistorico('');
      } catch (erro) {
        setErroHistorico(mensagemDoErro(erro, 'Sua resposta foi registrada, mas não foi possível atualizar o histórico.'));
      }
    } catch (erro) {
      setErroTentativa(mensagemDoErro(erro, 'Não foi possível enviar suas respostas. Tente novamente.'));
    } finally {
      setEnviando(false);
    }
  }

  const perguntas = quiz?.perguntas ?? [];
  const correcoes = resultado ? mapearCorrecoesQuiz(perguntas, resultado.correcoes) : [];

  return (
    <section hidden={!ativo} aria-labelledby="quiz-ilha-titulo" className="space-y-5">
      <div>
        <h3 id="quiz-ilha-titulo" className="text-sm font-semibold text-white">Quiz de aprendizagem</h3>
        <p className="text-xs text-slate-400">
          Os quizzes são opcionais e não alteram a conclusão dos tópicos ou da ilha.
        </p>
      </div>

      {carregandoLista && <p role="status" className="text-sm text-slate-300">Carregando quizzes…</p>}
      {erroLista && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {erroLista}
          <button type="button" className="ml-3 underline" onClick={() => setVersaoLista((versao) => versao + 1)}>
            Tentar novamente
          </button>
        </div>
      )}

      {!carregandoLista && !erroLista && quizzes.length === 0 && (
        <div className="rounded-xl border border-dashed border-[#26395C] p-6 text-center text-slate-300">
          <p className="text-sm font-medium">Esta ilha não tem quiz.</p>
          <p className="mt-1 text-xs text-slate-400">
            A IA só adiciona quizzes às ilhas em que eles são pedagogicamente úteis.
          </p>
        </div>
      )}

      {quizzes.length > 1 && (
        <label className="block space-y-1 text-xs text-slate-300">
          <span>Escolha um quiz</span>
          <select
            className="w-full rounded-lg border border-[#26395C] bg-[#070D1E] px-3 py-2 text-sm text-white"
            value={quizId ?? ''}
            onChange={(event) => setQuizId(event.target.value)}
          >
            {quizzes.map((item, index) => (
              <option key={item.id} value={item.id}>{item.titulo || `Quiz ${index + 1}`}</option>
            ))}
          </select>
        </label>
      )}

      {quizId != null && (
        <>
          {carregandoQuiz && <p role="status" className="text-sm text-slate-300">Carregando quiz…</p>}
          {erroQuiz && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-200">{erroQuiz}</p>}
          {quiz && (
            <form onSubmit={enviarRespostas} className="space-y-4">
              <header>
                <h4 className="font-semibold text-white">{quiz.titulo}</h4>
                {quiz.descricao && <p className="mt-1 text-sm text-slate-300">{quiz.descricao}</p>}
              </header>

              {perguntas.map((pergunta, indice) => {
                const correcao = correcoes.find(({ pergunta: item }) => String(item.id) === String(pergunta.id))?.correcao;
                const alternativaCorreta = correcoes.find(({ pergunta: item }) => String(item.id) === String(pergunta.id))?.alternativaCorreta;
                return (
                  <fieldset key={pergunta.id} disabled={enviando || Boolean(resultado)} className="space-y-2 rounded-xl border border-[#26395C] bg-[#0B142F] p-4 disabled:opacity-90">
                    <legend className="px-1 text-sm font-medium text-white">{indice + 1}. {pergunta.enunciado}</legend>
                    <div className="space-y-2">
                      {(pergunta.alternativas ?? []).map((alternativa) => {
                        const id = `quiz-${quiz.id}-pergunta-${pergunta.id}-alternativa-${alternativa.id}`;
                        const correta = resultado && String(alternativa.id) === String(correcao?.alternativaCorretaId);
                        return (
                          <label key={alternativa.id} htmlFor={id} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-sm ${correta ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-100' : 'border-transparent text-slate-200 hover:bg-[#101D3D]'}`}>
                            <input
                              id={id}
                              type="radio"
                              name={`quiz-${quiz.id}-pergunta-${pergunta.id}`}
                              value={alternativa.id}
                              checked={String(respostas[String(pergunta.id)] ?? '') === String(alternativa.id)}
                              onChange={() => setRespostas((atuais) => ({ ...atuais, [String(pergunta.id)]: alternativa.id }))}
                              className="mt-0.5 accent-amber-300"
                            />
                            <span>{alternativa.texto}</span>
                            {correta && <strong className="ml-auto text-xs">Correta</strong>}
                          </label>
                        );
                      })}
                    </div>
                    {resultado && correcao && (
                      <div className="space-y-1 border-t border-[#26395C] pt-3 text-xs text-slate-300" aria-live="polite">
                        <p className={correcao.correta ? 'text-emerald-300' : 'text-rose-300'}>
                          {correcao.correta ? 'Resposta correta.' : 'Resposta incorreta.'}
                        </p>
                        <p>Alternativa correta: {alternativaCorreta?.texto || 'indisponível'}.</p>
                        {correcao.explicacao && <p>{correcao.explicacao}</p>}
                      </div>
                    )}
                  </fieldset>
                );
              })}

              {erroTentativa && <p role="alert" className="text-sm text-red-300">{erroTentativa}</p>}
              {resultado && (
                <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
                  Resultado: {resultado.acertos} de {resultado.totalPerguntas} acertos · Pontuação {resultado.pontuacao}.
                </p>
              )}
              <button
                type="submit"
                disabled={enviando || Boolean(resultado) || carregandoQuiz || !quizRespondido(perguntas, respostas)}
                className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {enviando ? 'Enviando respostas…' : resultado ? 'Tentativa enviada' : 'Enviar respostas'}
              </button>
            </form>
          )}

          <section aria-labelledby="quiz-historico-titulo" className="space-y-2 border-t border-[#1E293B] pt-4">
            <h4 id="quiz-historico-titulo" className="text-sm font-semibold text-white">Tentativas anteriores</h4>
            {carregandoHistorico && <p role="status" className="text-xs text-slate-400">Carregando histórico…</p>}
            {erroHistorico && <p role="alert" className="text-xs text-amber-200">{erroHistorico}</p>}
            {!carregandoHistorico && !erroHistorico && tentativas.length === 0 && (
              <p className="text-xs text-slate-400">Ainda não há tentativas registradas.</p>
            )}
            {tentativas.length > 0 && (
              <ol className="space-y-2">
                {tentativas.map((tentativa, indice) => (
                  <li key={tentativa.id ?? `${tentativa.enviadoEm}-${indice}`} className="flex flex-wrap justify-between gap-2 rounded-lg bg-[#0B142F] px-3 py-2 text-xs text-slate-300">
                    <span>{dataDaTentativa(tentativa.enviadoEm)}</span>
                    <span>{tentativa.acertos}/{tentativa.totalPerguntas} acertos · Pontuação {tentativa.pontuacao}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </section>
  );
}
