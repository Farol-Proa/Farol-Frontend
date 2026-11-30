import { useSyncExternalStore } from 'react';

// Os valores são os primeiros dias de cada nível calculado por IntensivoService.
const DIAS_POR_NIVEL = [0, 1, 3, 7, 14, 30];
const demonstracaoSolicitadaNaUrl = typeof window !== 'undefined'
  && new URLSearchParams(window.location.search).get('demo') === 'ofensiva';
const habilitada = import.meta.env.DEV
  || import.meta.env.PROD
  || import.meta.env.VITE_DEMO_INTENSIVO === 'true'
  || demonstracaoSolicitadaNaUrl;
const inscritos = new Set();
let nivel = null;

function inscrever(notificar) {
  inscritos.add(notificar);
  return () => inscritos.delete(notificar);
}

export function useDemonstracaoIntensivo() {
  return useSyncExternalStore(inscrever, () => nivel, () => null);
}

export function definirNivelDemonstracao(valor) {
  if (!habilitada) return;
  nivel = valor === null ? null : Math.min(DIAS_POR_NIVEL.length - 1, Math.max(0, valor));
  for (const notificar of inscritos) notificar();
}

export function podeDemonstrarIntensivo() {
  return habilitada;
}

export function simularIntensivo(nivelLuz) {
  const diasConsecutivos = DIAS_POR_NIVEL[nivelLuz];
  return { diasConsecutivos, nivelLuz, concluiuHoje: diasConsecutivos > 0 };
}
