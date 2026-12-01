import { Children, useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import Icon from './Icon';
import './CarrosselMapas.css';

export default function CarrosselMapas({ children, label, cartoesInteiros = false }) {
  const items = Children.toArray(children);
  const root = useRef(null);
  const viewport = useRef(null);
  const measure = useRef(null);
  const id = useId();
  const [overflow, setOverflow] = useState(false);
  const [limits, setLimits] = useState({ start: true, end: true });

  const updateLimits = useCallback(() => {
    const el = viewport.current;
    const start = el.scrollLeft <= 1;
    const end = el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
    setLimits(prev => prev.start === start && prev.end === end ? prev : { start, end });
  }, []);

  useLayoutEffect(() => {
    function layout() {
      const el = root.current;
      const width = el.clientWidth;
      if (!width) return;
      const gap = parseFloat(getComputedStyle(viewport.current).columnGap);
      const ideal = measure.current.offsetWidth;
      // No painel, usa a faixa toda para até dois cartões. A largura mínima acompanha a fonte.
      const minCartao = parseFloat(getComputedStyle(document.documentElement).fontSize) * 9;
      const cabem = (space) => space >= minCartao * 2 + gap ? 2 : 1;
      const exceeds = cartoesInteiros ? items.length > cabem(width) : items.length * (ideal + gap) - gap > width;
      setOverflow(exceeds);
      const railWidth = exceeds ? width - 2 * measure.current.offsetHeight : width;
      const full = Math.max(1, Math.floor((railWidth + gap) / (ideal + gap)));
      const qtdInteiros = Math.max(1, Math.min(items.length, cabem(railWidth)));
      const itemWidth = cartoesInteiros
        ? (railWidth - (qtdInteiros - 1) * gap) / qtdInteiros
        : exceeds ? (railWidth - full * gap) / (full + 0.28) : ideal;
      el.style.setProperty('--largura-item', Math.min(width, Math.max(1, itemWidth)) + 'px');
      updateLimits();
    }
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(root.current);
    observer.observe(measure.current);
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [cartoesInteiros, items.length, updateLimits]);

  useLayoutEffect(() => {
    // Quando os mapas carregam antes dos cartões de criação, deixa o primeiro mapa à vista.
    if (cartoesInteiros) viewport.current.scrollTo({ left: 0, behavior: 'instant' });
  }, [cartoesInteiros, items.length]);

  function move(direction) {
    const el = viewport.current;
    const first = el.firstElementChild;
    if (!first || !first.nextElementSibling) return;
    const step = first.nextElementSibling.offsetLeft - first.offsetLeft;
    const perPage = Math.max(1, Math.floor((el.clientWidth - first.offsetWidth + 1) / step) + 1);
    const target = direction > 0 ? Math.floor(el.scrollLeft / step + 0.01) + perPage
      : Math.ceil(el.scrollLeft / step - 0.01) - perPage;
    el.scrollTo({ left: Math.max(0, target) * step, behavior: 'auto' });
  }

  function reveal(event) {
    const el = viewport.current;
    const item = event.target.closest('.carrossel-mapas-item');
    if (!item) return;
    const left = item.offsetLeft;
    if (left < el.scrollLeft || left + item.offsetWidth > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left, behavior: 'instant' });
    }
  }

  return (
    <section ref={root} className="carrossel-mapas" aria-label={label}
      data-overflow={overflow} data-cartoes-inteiros={cartoesInteiros}>
      <span className="carrossel-mapas-medida" ref={measure} aria-hidden="true" />
      {overflow && (
        <button type="button" aria-label="Ver mapas anteriores" aria-controls={id}
          aria-disabled={limits.start} className="carrossel-mapas-seta"
          onClick={() => !limits.start && move(-1)}>
          <Icon name="arrowLeft" size={17} />
        </button>
      )}
      <div ref={viewport} id={id} className="carrossel-mapas-janela"
        onFocusCapture={reveal} onScroll={updateLimits}>
        {items.map((child, index) => (
          <div className="carrossel-mapas-item" key={child.key ?? index}>{child}</div>
        ))}
      </div>
      {overflow && (
        <button type="button" aria-label="Ver próximos mapas" aria-controls={id}
          aria-disabled={limits.end} className="carrossel-mapas-seta"
          onClick={() => !limits.end && move(1)}>
          <Icon name="arrowRight" size={17} />
        </button>
      )}
    </section>
  );
}
