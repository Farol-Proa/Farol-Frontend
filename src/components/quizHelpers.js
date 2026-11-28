export function quizRespondido(perguntas, respostas) {
  return perguntas.length > 0 && perguntas.every((pergunta) => {
    const resposta = respostas[String(pergunta.id)];
    return resposta !== undefined && resposta !== null && resposta !== '';
  });
}

export function construirRespostasQuiz(perguntas, respostas) {
  if (!quizRespondido(perguntas, respostas)) {
    throw new Error('Selecione uma alternativa para cada pergunta antes de enviar.');
  }

  return perguntas.map((pergunta) => ({
    perguntaId: pergunta.id,
    alternativaId: respostas[String(pergunta.id)],
  }));
}

export function mapearCorrecoesQuiz(perguntas, correcoes = []) {
  const porPergunta = new Map(correcoes.map((correcao) => [String(correcao.perguntaId), correcao]));

  return perguntas.map((pergunta) => {
    const correcao = porPergunta.get(String(pergunta.id));
    if (!correcao) return { pergunta, correcao: null, alternativaCorreta: null };

    const alternativaCorreta = pergunta.alternativas?.find(
      (alternativa) => String(alternativa.id) === String(correcao.alternativaCorretaId),
    ) ?? null;

    return { pergunta, correcao, alternativaCorreta };
  });
}
