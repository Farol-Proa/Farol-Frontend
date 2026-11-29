import { useEffect } from 'react';
import '@blocknote/core/fonts/inter.css';
import { pt } from '@blocknote/core/locales';
import { useCreateBlockNote, useEditorState } from '@blocknote/react';
import { BlockNoteView } from '@blocknote/shadcn';
import '@blocknote/shadcn/style.css';

function blocosSelecionados(editor) {
  return editor.getSelection()?.blocks ?? [editor.getTextCursorPosition().block];
}

export default function BlockNoteEditor({ initialContent, onDocumentChange, readOnly = false, autoFocus = false }) {
  // O documento inicial só é lido na montagem. O pai usa a identidade da nota como key.
  const editor = useCreateBlockNote({
    dictionary: { ...pt, placeholders: { ...pt.placeholders, default: '' } },
    initialContent: initialContent?.length ? initialContent : undefined,
  });
  useEffect(() => {
    if (autoFocus) editor.focus();
  }, [autoFocus, editor]);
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
          <button key={tipo} type="button" aria-label={nome} title={nome} aria-pressed={formato === tipo}
            onMouseDown={(evento) => evento.preventDefault()}
            onClick={() => aplicar(formato === tipo ? 'paragraph' : tipo)}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 6h11M10 12h11M10 18h11" />
              {tipo === 'bulletListItem' ? <><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></> : tipo === 'checkListItem' ? <><path d="m2 6 1 1 3-3M2 12l1 1 3-3M2 18l1 1 3-3" /></> : <><path d="M3 4h1v4M2.5 8h3M2.5 11c0-1 3-1 3 0s-3 2-3 3h3M2.5 17h3l-2 1 2 1h-3" /></>}
            </svg>
          </button>
        ))}
      </fieldset>
      <BlockNoteView editor={editor} editable={!readOnly} theme="dark" sideMenu={false}
        onChange={(atual) => onDocumentChange?.(atual.document)} />
    </div>
  );
}
