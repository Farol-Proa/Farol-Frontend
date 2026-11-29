export function chaveRascunho(usuario, notaId) {
  if (!usuario || notaId == null) return null;
  return `farol:rascunho:${encodeURIComponent(String(usuario))}:${encodeURIComponent(String(notaId))}`;
}

export function salvarRascunho(storage, usuario, notaId, rascunho) {
  const chave = chaveRascunho(usuario, notaId);
  if (!chave) return false;
  try {
    storage.setItem(chave, JSON.stringify(rascunho));
    return true;
  } catch {
    return false;
  }
}

export function lerRascunho(storage, usuario, notaId) {
  const chave = chaveRascunho(usuario, notaId);
  if (!chave) return null;
  try {
    const valor = JSON.parse(storage.getItem(chave));
    return valor && typeof valor.titulo === 'string' && Array.isArray(valor.conteudo) ? valor : null;
  } catch {
    return null;
  }
}

export function removerRascunho(storage, usuario, notaId) {
  const chave = chaveRascunho(usuario, notaId);
  if (!chave) return;
  try { storage.removeItem(chave); } catch { /* O servidor continua sendo a fonte de verdade. */ }
}
