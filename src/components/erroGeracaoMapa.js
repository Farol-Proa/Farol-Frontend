const MENSAGEM_IA_INDISPONIVEL =
  'A IA está ocupada ou indisponível agora. Nenhum mapa foi criado. Tente novamente em alguns minutos.';

const MENSAGEM_IA_NAO_CONFIGURADA =
  'A geração por IA não está configurada no momento. Nenhum mapa foi criado. Você pode criar o mapa manualmente.';

const MENSAGEM_ERRO_GENERICO =
  'Não foi possível gerar o mapa com inteligência artificial. Tente novamente.';

export function mensagemErroGeracaoMapa(erro) {
  const codigo = erro?.code ?? erro?.codigo;

  if (codigo === 'AI_TEMPORARILY_UNAVAILABLE') return MENSAGEM_IA_INDISPONIVEL;
  if (codigo === 'AI_NOT_CONFIGURED') return MENSAGEM_IA_NAO_CONFIGURADA;

  // A resposta padrão do Spring pode chegar sem mensagem nem código específico.
  if (!codigo && [502, 503].includes(Number(erro?.status))) {
    return MENSAGEM_IA_INDISPONIVEL;
  }

  return erro?.message || MENSAGEM_ERRO_GENERICO;
}
