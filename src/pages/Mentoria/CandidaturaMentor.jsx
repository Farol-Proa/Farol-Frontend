import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon.jsx';
import { candidatarMentor, solicitarAnaliseMentor } from '../../services/mentoriaApi.js';

const turnos = ['Manhã', 'Tarde', 'Noite'];

export function EstadoCandidaturaMentor({ perfilMentor, atualizarPerfil }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState('');
  const pendente = perfilMentor?.status === 'PENDENTE';
  const precisaEnviar = pendente && perfilMentor.analiseEnviada === false;

  useEffect(() => {
    if (!pendente || precisaEnviar) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') atualizarPerfil();
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [atualizarPerfil, pendente, precisaEnviar]);

  async function atualizar() {
    if (ocupado) return;
    setOcupado(true);
    setErro('');
    try {
      if (precisaEnviar) await solicitarAnaliseMentor();
      await atualizarPerfil();
    } catch (error) {
      if (error.status === 409) await atualizarPerfil();
      else setErro(error.status === 403
        ? 'Confirme o e-mail da sua conta antes de enviar para análise.'
        : 'Não foi possível enviar para análise. Tente novamente.');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section className="mentoria-aviso" aria-labelledby="status-candidatura-mentor">
      <div className="mentoria-aviso-texto" aria-live="polite">
        <h2 id="status-candidatura-mentor">
          {pendente
            ? precisaEnviar ? 'Candidatura pronta para análise' : 'Candidatura em análise'
            : perfilMentor ? 'Candidatura não aprovada' : 'Seja mentor voluntário'}
        </h2>
        <p>
          {pendente
            ? precisaEnviar ? 'Envie seu perfil já cadastrado para a equipe avaliar.'
              : 'Sua candidatura já foi enviada. Quando houver uma decisão, o status aparecerá aqui.'
            : perfilMentor
              ? perfilMentor.motivoRejeicao || 'A equipe avaliou sua candidatura e ela não foi aprovada.'
              : 'Compartilhe sua experiência com quem está aprendendo no Farol.'}
        </p>
        {erro && <p role="alert" className="mare-aviso-erro mentoria-erro-candidatura"><Icon name="alertCircle" size={18} />{erro}</p>}
      </div>
      {pendente ? (
        <button type="button" className={precisaEnviar ? 'mare-botao mare-botao-primario' : 'mare-botao'} onClick={atualizar} disabled={ocupado}>
          {ocupado ? 'Aguarde…' : precisaEnviar ? 'Enviar para análise' : 'Atualizar status'}
        </button>
      ) : !perfilMentor && (
        <Link to="/mentoria/inscricao" className="mare-botao">
          Quero ser mentor <Icon name="arrowRight" size={16} />
        </Link>
      )}
    </section>
  );
}

export default function CandidaturaMentor({ registrarPerfil, atualizarPerfil }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const envioEmCurso = useRef(false);

  async function enviar(event) {
    event.preventDefault();
    if (envioEmCurso.current) return;
    const campos = new FormData(event.currentTarget);
    const texto = (campo) => campos.get(campo).trim();
    const habilidades = texto('habilidades').split(',').map((valor) => valor.trim()).filter(Boolean);
    const disponibilidade = campos.getAll('disponibilidade');
    const dados = {
      linkedin: texto('linkedin'),
      cargo: texto('cargo'),
      area: texto('area'),
      habilidades,
      bio: texto('bio'),
      disponibilidade,
      linkReuniaoPadrao: texto('linkReuniaoPadrao'),
    };

    let linkedin;
    let sala;
    try {
      linkedin = new URL(dados.linkedin);
      sala = new URL(dados.linkReuniaoPadrao);
    } catch {
      return setErro('Preencha os links do LinkedIn e da reunião com endereços completos.');
    }
    if (!['http:', 'https:'].includes(linkedin.protocol) || !/(^|\.)linkedin\.com$/i.test(linkedin.hostname)) {
      return setErro('Informe um link de perfil do LinkedIn.');
    }
    if (!['http:', 'https:'].includes(sala.protocol)) return setErro('Informe um link de reunião válido.');
    if (!dados.cargo || !dados.area || !dados.bio) return setErro('Preencha cargo, área de experiência e apresentação.');
    if (!disponibilidade.length) return setErro('Selecione pelo menos um turno de disponibilidade.');
    if (habilidades.length > 20 || habilidades.some((item) => item.length > 60)) {
      return setErro('Informe até 20 habilidades, com no máximo 60 caracteres em cada uma.');
    }

    envioEmCurso.current = true;
    setEnviando(true);
    setErro('');
    try {
      registrarPerfil(await candidatarMentor(dados));
    } catch (error) {
      if (error.status === 409) {
        await atualizarPerfil();
        setErro('Já existe uma candidatura para esta conta.');
      } else {
        setErro(error.status === 403 ? 'Confirme o e-mail da sua conta antes de se candidatar.'
          : error.status === 400 ? 'Confira os dados preenchidos, incluindo os links.'
            : 'Não foi possível enviar sua candidatura. Tente novamente em instantes.');
      }
    } finally {
      envioEmCurso.current = false;
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mentoria-candidatura">
      <p>Conte à equipe do Farol o que você pode ensinar e quando pode orientar.</p>
      <fieldset disabled={enviando}>
        <legend>Perfil profissional</legend>
        <div className="mentoria-form-grid">
          <label>Área de experiência<input className="mare-campo" name="area" required maxLength={100} placeholder="Ex.: Desenvolvimento web" /></label>
          <label>Cargo ou atuação<input className="mare-campo" name="cargo" required maxLength={150} placeholder="Ex.: Desenvolvedor frontend" /></label>
          <label className="mentoria-form-largo">Perfil no LinkedIn
            <input className="mare-campo" name="linkedin" type="url" required maxLength={255} placeholder="https://www.linkedin.com/in/seu-perfil" />
          </label>
          <label className="mentoria-form-largo">Habilidades (opcional)
            <input className="mare-campo" name="habilidades" maxLength={300} placeholder="Ex.: React, acessibilidade, testes" />
          </label>
          <label className="mentoria-form-largo">Apresentação
            <textarea className="mare-campo" name="bio" required maxLength={250} rows={3} placeholder="Descreva sua experiência e como você pode ajudar." />
          </label>
        </div>
      </fieldset>
      <fieldset disabled={enviando}>
        <legend>Disponibilidade e reuniões</legend>
        <div className="mentoria-form-turnos" role="group" aria-label="Turnos disponíveis">
          {turnos.map((turno) => (
            <label key={turno}><input name="disponibilidade" type="checkbox" value={turno} />{turno}</label>
          ))}
        </div>
        <label>Link da sala padrão de reunião
          <input className="mare-campo" name="linkReuniaoPadrao" type="url" required maxLength={500} placeholder="https://meet.google.com/…" />
        </label>
      </fieldset>

      {erro && <p role="alert" className="mare-aviso-erro mentoria-erro-candidatura"><Icon name="alertCircle" size={18} />{erro}</p>}
      <button type="submit" className="mare-botao mare-botao-primario" disabled={enviando}>
        {enviando ? 'Enviando…' : 'Enviar candidatura'}
      </button>
    </form>
  );
}
