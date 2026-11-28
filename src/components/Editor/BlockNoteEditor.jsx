import '@blocknote/core/fonts/inter.css';
import { pt } from '@blocknote/core/locales';
import { useCreateBlockNote, useEditorState } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import '@blocknote/shadcn/style.css';

function blocosSelecionados(editor) {
  return editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block];
}

export default function BlockNoteEditor({ initialContent, onDocumentChange, readOnly = false }) {
  // O documento inicial só é lido na montagem. O pai usa a identidade da nota como key.
  const editor = useCreateBlockNote({
    dictionary: pt,
    initialContent: initialContent?.length ? initialContent : undefined,
  });
  const formato = useEditorState({
    editor,
    selector: ({ editor: atual }) => {
      const blocos = blocosSelecionados(atual);
      // Converter uma tabela ou mídia em texto descartaria seu conteúdo.
      if (blocos.some((bloco) => atual.schema.blockSchema[bloco.type].content !== 'inline')) return null;
      const tipo = (bloco) => bloco.type === 'heading' ? `h${bloco.props.level}` : bloco.type;
      return blocos.every((bloco) => tipo(bloco) === tipo(blocos[0])) ? tipo(blocos[0]) : 'misto';
    },
  });

  function aplicar(tipo) {
    if (readOnly || formato == null) return;
    const blocos = blocosSelecionados(editor);
    editor.focus();
    const novoBloco = /^h[1-3]$/.test(tipo)
      ? { type: 'heading', props: { level: Number(tipo.slice(1)) } }
      : { type: tipo };
    // Agrupa a formatação da seleção para que um único Desfazer restaure os blocos.
    editor.transact(() => {
      for (const bloco of blocos) editor.updateBlock(bloco, novoBloco);
    });
  }

  const estilo = ['paragraph', 'h1', 'h2', 'h3'].includes(formato) ? formato : '';
  return (
    <div className="farol-blocknote">
      <fieldset className="anotacoes-formatacao" disabled={readOnly || formato == null}>
        <legend className="sr-only">Formatação de blocos</legend>
        <select aria-label="Estilo do texto" value={estilo} onChange={(evento) => aplicar(evento.target.value)}>
          <option value="" disabled>Estilo do texto</option>
          <option value="paragraph">Parágrafo</option>
          <option value="h1">Título 1</option>
          <option value="h2">Título 2</option>
          <option value="h3">Título 3</option>
        </select>
        {[['bulletListItem', 'Lista com marcadores'], ['numberedListItem', 'Lista numerada'], ['checkListItem', 'Lista de verificação']].map(([tipo, nome]) => (
          <button key={tipo} type="button" aria-pressed={formato === tipo}
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => aplicar(formato === tipo ? 'paragraph' : tipo)}>
            {nome}
          </button>
        ))}
      </fieldset>
      <BlockNoteView editor={editor} editable={!readOnly} theme="dark"
        onChange={(atual) => onDocumentChange?.(atual.document)} />
    </div>
  );
}
