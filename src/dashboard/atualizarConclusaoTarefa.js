export function atualizarConclusaoTarefa(objetivos, tarefaId, concluida) {
  let algumObjetivoMudou = false;
  const atualizados = objetivos.map((objetivo) => {
    let objetivoMudou = false;
    const etapas = objetivo.etapas.map((etapa) => {
      let etapaMudou = false;
      const tarefas = etapa.tarefas.map((tarefa) => {
        if (String(tarefa.id) !== String(tarefaId) || tarefa.concluida === concluida) return tarefa;
        etapaMudou = true;
        return { ...tarefa, concluida };
      });

      if (!etapaMudou) return etapa;
      objetivoMudou = true;
      return { ...etapa, tarefas };
    });

    if (!objetivoMudou) return objetivo;
    algumObjetivoMudou = true;
    return { ...objetivo, etapas };
  });

  return algumObjetivoMudou ? atualizados : objetivos;
}
