const CAMINHOS_PAGINA = {
  'Início': '/',
  Planos: '/planos',
  Ilhas: '/mapas',
  'Anotações': '/anotacoes',
  'Calendário': '/calendario',
  Mentoria: '/mentoria',
  'Configurações': '/configuracoes',
  Objetivos: '/evolucao',
};

function lerId(valor) {
  if (!valor) return null;
  const numero = Number(valor);
  return Number.isSafeInteger(numero) ? numero : valor;
}

export function resolverPagina(pathname) {
  if (pathname === '/' || pathname === '/inicio') return 'Início';
  if (pathname === '/planos') return 'Planos';
  if (pathname === '/mapas' || pathname.startsWith('/mapas/')) return 'Ilhas';
  if (pathname === '/ilhas' || pathname.startsWith('/ilhas/')) return 'Ilhas';
  if (pathname === '/anotacoes' || pathname.startsWith('/anotacoes/')) return 'Anotações';
  if (pathname === '/calendario' || pathname.startsWith('/calendario/')) return 'Calendário';
  if (pathname === '/mentoria' || pathname.startsWith('/mentoria/')) return 'Mentoria';
  if (pathname === '/configuracoes' || pathname.startsWith('/configuracoes/')) return 'Configurações';
  if (['/evolucao', '/objetivos'].includes(pathname)) return 'Objetivos';
  return null;
}

export function criarUrlDaPagina(pagina, opcoes = {}) {
  let caminho = CAMINHOS_PAGINA[pagina];
  if (!caminho) return '/';

  const parametros = new URLSearchParams();
  let campos = {};
  if (pagina === 'Ilhas') {
    if (opcoes.objetivoId != null && opcoes.objetivoId !== '') {
      caminho += `/${encodeURIComponent(opcoes.objetivoId)}`;
      if (opcoes.etapaId != null && opcoes.etapaId !== '') {
        caminho += `/ilhas/${encodeURIComponent(opcoes.etapaId)}`;
      }
    }
    campos = {
      tarefaId: opcoes.tarefaId,
      modal: opcoes.abrirModal ? 'criar' : opcoes.abrirModalIa ? 'ia' : null,
      aba: opcoes.aba,
    };
  } else if (pagina === 'Anotações') {
    campos = {
      mapaId: opcoes.objetivoId,
      ilhaId: opcoes.etapaId,
      notaId: opcoes.notaId,
    };
  }

  for (const [chave, valor] of Object.entries(campos)) {
    if (valor !== null && valor !== undefined && valor !== false && valor !== '') {
      parametros.set(chave, String(valor));
    }
  }

  const consulta = parametros.toString();
  return consulta ? `${caminho}?${consulta}` : caminho;
}

export function lerContextoDaRota(pagina, search, pathname = '') {
  const parametros = new URLSearchParams(search);
  if (pagina === 'Ilhas') {
    const caminho = pathname.match(/^\/(?:mapas|ilhas)\/([^/]+)(?:\/ilhas\/([^/]+))?/);
    return {
      objetivoId: lerId(parametros.get('mapaId') ?? caminho?.[1]),
      etapaId: lerId(parametros.get('ilhaId') ?? caminho?.[2]),
      tarefaId: lerId(parametros.get('tarefaId')),
      abrirModal: parametros.get('modal') === 'criar',
      abrirModalIa: parametros.get('modal') === 'ia',
      aba: parametros.get('aba'),
    };
  }

  if (pagina === 'Anotações') {
    const caminho = pathname.match(/^\/anotacoes\/([^/]+)/);
    return {
      objetivoId: lerId(parametros.get('mapaId')),
      etapaId: lerId(parametros.get('ilhaId')),
      notaId: lerId(parametros.get('notaId') ?? caminho?.[1]),
    };
  }

  return null;
}
