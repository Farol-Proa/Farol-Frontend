const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8080/api';
const ROTAS_PUBLICAS_CONTA = [
  '/usuarios/login',
  '/usuarios/cadastro',
  '/usuarios/verificar-codigo',
  '/usuarios/reenviar-codigo',
  '/usuarios/verificar-email',
  '/usuarios/reenviar-verificacao',
  '/usuarios/solicitar-recuperacao',
  '/usuarios/redefinir-senha',
  '/mentoria/decisao-admin/detalhes',
  '/mentoria/decisao-admin/executar',
];

export async function requisicaoAPI(endpoint, opcoes = {}) {
  const token = sessionStorage.getItem('token');
  const rota = endpoint.split('?')[0];
  const rotaPublica = ROTAS_PUBLICAS_CONTA.includes(rota);

  const resposta = await fetch(`${API_URL}${endpoint}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(token && !rotaPublica && { Authorization: `Bearer ${token}` }),
      ...opcoes.headers,
    },
  });

  if (!resposta.ok) {
    const textoErro = await resposta.text();
    let mensagem = textoErro;
    let codigo;

    try {
      const dadosErro = JSON.parse(textoErro);
      if (dadosErro && typeof dadosErro === 'object' && !Array.isArray(dadosErro)) {
        codigo = dadosErro.codigo ?? dadosErro.code;
        const mensagemEstruturada = dadosErro.erro || dadosErro.detail || dadosErro.message || dadosErro.mensagem;
        const campos = Object.keys(dadosErro);
        const corpoSpringGenerico = campos.length > 0 && campos.every((campo) =>
          ['timestamp', 'status', 'error', 'path'].includes(campo),
        );

        // O corpo padrão do Spring não traz orientação útil para a pessoa usuária.
        mensagem = mensagemEstruturada || (corpoSpringGenerico ? '' : textoErro);
      }
    } catch {
      // Algumas respostas de erro não usam JSON.
    }

    const erroDeAutenticacao = resposta.status === 401 && token && !rotaPublica;
    if (erroDeAutenticacao) {
      window.dispatchEvent(new CustomEvent('farol:auth-expired'));
    }

    const erro = new Error(
      erroDeAutenticacao
        ? 'Sua sessão expirou. Entre novamente para continuar.'
        : mensagem || 'Erro ao comunicar com o servidor.',
    );
    erro.status = resposta.status;
    if (codigo !== undefined && codigo !== null) erro.code = codigo;
    throw erro;
  }

  if (resposta.status === 204) {
    return null;
  }

  const texto = await resposta.text();

  try {
    return JSON.parse(texto);
  } catch {
    return texto;
  }
}
