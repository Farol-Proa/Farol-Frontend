import { useEffect } from 'react';
import '@blocknote/core/fonts/inter.css';
import { pt } from '@blocknote/core/locales';
import {
  BasicTextStyleButton,
  ColorStyleButton,
  CreateLinkButton,
  FormattingToolbar,
  useCreateBlockNote,
  useEditorState,
} from '@blocknote/react';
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
      <BlockNoteView editor={editor} editable={!readOnly} theme="dark" sideMenu={false}
        className="farol-blocknote-view" formattingToolbar={false}
        onChange={(atual) => onDocumentChange?.(atual.document)}>
        {!readOnly && formato != null && <div className="anotacoes-formatacao-shell">
          <FormattingToolbar>
            <label className="anotacoes-estilo">
              <span className="sr-only">Estilo do texto</span>
              <select aria-label="Estilo do texto" value={estilo} disabled={readOnly || formato == null} onChange={(evento) => aplicar(evento.target.value)}>
                <option value="" disabled>Estilo</option>
                <option value="paragraph">Texto normal</option>
                <option value="h1">Título grande</option>
                <option value="h2">Título médio</option>
                <option value="h3">Título pequeno</option>
              </select>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6" /></svg>
            </label>
            <span className="anotacoes-separador" aria-hidden="true" />
            <BasicTextStyleButton basicTextStyle="bold" />
            <BasicTextStyleButton basicTextStyle="italic" />
            <BasicTextStyleButton basicTextStyle="underline" />
            <BasicTextStyleButton basicTextStyle="strike" />
            <span className="anotacoes-separador" aria-hidden="true" />
            <CreateLinkButton />
            <ColorStyleButton />
            <span className="anotacoes-separador" aria-hidden="true" />
            {[
              ['bulletListItem', 'Lista com marcadores'],
              ['numberedListItem', 'Lista numerada'],
              ['checkListItem', 'Lista de verificação'],
            ].map(([tipo, nome]) => (
              <button key={tipo} className="anotacoes-lista-botao" type="button" aria-label={nome} title={nome}
                aria-pressed={formato === tipo} disabled={readOnly || formato == null}
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => aplicar(formato === tipo ? 'paragraph' : tipo)}>
                <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {tipo === 'bulletListItem' ? <><circle cx="4" cy="6" r="1.4" fill="currentColor" /><circle cx="4" cy="12" r="1.4" fill="currentColor" /><circle cx="4" cy="18" r="1.4" fill="currentColor" /><path d="M9 6h12M9 12h12M9 18h12" /></> : tipo === 'checkListItem' ? <><rect x="2" y="3.5" width="5" height="5" rx="1" /><path d="m3.2 6 1.1 1.1 2-2.2M10 6h11" /><rect x="2" y="9.5" width="5" height="5" rx="1" /><path d="m3.2 12 1.1 1.1 2-2.2M10 12h11" /><rect x="2" y="15.5" width="5" height="5" rx="1" /><path d="m3.2 18 1.1 1.1 2-2.2M10 18h11" /></> : <><path d="M2.5 4.5h3v4M2.5 8.5h3M2.5 11.5c0-1.5 3-1.5 3 0s-3 2.5-3 4h3M2.5 18h3l-2 1.5 2 1.5h-3" /><path d="M9 6h12M9 12h12M9 18h12" /></>}
                </svg>
              </button>
            ))}
          </FormattingToolbar>
        </div>}
      </BlockNoteView>
    </div>
  );
}
