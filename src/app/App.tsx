import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FATOR_VOLUME } from '../core/ajustes';
import { jogaveis } from '../core/banco';
import { avisoSemNoticias, contarConteudo } from '../core/contagem';
import { alternarDiagnostico, criarRegistro } from '../core/diagnostico';
import { enderecoFontes, linhasDoResumo } from '../core/fontesRodada';
import { URL_PUBLICA } from './enderecoPublico';
import {
  TEMPOS, carimbando, cardSaindo, cartasNoFan, distribuindo, interfaceDoEstado, pontos, tempoDoResultado, type Estado,
} from '../core/partida';
import { filtrarConteudo } from '../core/sorteio';
import { baixarJson } from './baixar';
import { CameraPreview } from './CameraPreview';
import { capturarFoto, type FotoPartida } from './foto';
import { MenuOperador, type ItemMenu } from './MenuOperador';
import { PainelAjustes } from './PainelAjustes';
import { PainelNoticias } from './PainelNoticias';
import { PainelQuestoes } from './PainelQuestoes';
import type { FiltrosQuestoes } from '../core/questoes';
import { PainelDiagnostico } from './PainelDiagnostico';
import { criarRepositorio, repositorioWeb, type EstadoBanco, type RepositorioNoticias } from './repositorio';
import { TelaCardClassico } from './CardClassico';
import { BarraFeedback, BotaoSair, TelaAbertura, TelaCalibracao, TelaCard, TelaEspera, TelaFeedback, TelaFeedbackTutorial, TelaResumo } from './Telas';
import { perfilComoNoticia } from '../core/tutorial';
import { PERFIS_TUTORIAL } from './perfisTutorial';
import { useAjustes } from './useAjustes';
import { useFotoPartida } from './useFotoPartida';
import { useInclinacaoCard } from './useInclinacaoCard';
import { ProvedorJuice, useIntensidadeEfetiva } from './juice';
import { useJogo } from './useJogo';
import { useSons } from './useSons';
import s from './App.module.css';

function alternarTelaCheia() {
  const pedido = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  pedido?.catch(() => {});
}

/** App de desktop: o preload abre links no navegador do sistema (AC-16.2); no navegador, não existe. */
function abrirLinkDesktop(): ((url: string) => void) | undefined {
  const abrir = (window as { matchDoSaber?: { abrirLink?: (url: string) => Promise<unknown> } }).matchDoSaber?.abrirLink;
  return abrir ? (url) => { void abrir(url); } : undefined;
}

export function App() {
  const [repo, setRepo] = useState<RepositorioNoticias>(() => criarRepositorio());
  const [estadoBanco, setEstadoBanco] = useState<EstadoBanco | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    repo.carregar()
      .catch((e) => {
        if (repo.tipo === 'web') throw e;
        // App de desktop sem o banco local: joga com o embutido, sem gerenciador.
        console.error(e);
        const web = repositorioWeb();
        setRepo(web);
        return web.carregar();
      })
      .then(setEstadoBanco)
      .catch((e) => {
        console.error(e);
        setErro(true);
      });
  }, []);

  if (erro) return <main className={s.centro}><p className={s.aviso}>Conecte à internet uma vez para baixar o jogo</p></main>;
  if (!estadoBanco) return <main className={s.centro}><p>Carregando…</p></main>;
  return <Jogo repo={repo} estadoBanco={estadoBanco} onBancoAlterado={setEstadoBanco} />;
}

function Jogo({ repo, estadoBanco, onBancoAlterado }: {
  repo: RepositorioNoticias;
  estadoBanco: EstadoBanco;
  onBancoAlterado: (e: EstadoBanco) => void;
}) {
  // Só notícias válidas, aprovadas e visíveis entram nas partidas (AC-7.7, AC-7.12). Ao gravar, a próxima partida já usa o banco novo (AC-7.6).
  const todas = useMemo(() => jogaveis(estadoBanco.banco), [estadoBanco.banco]);
  const telaRef = useRef<Estado['tela']>('espera');
  // Menu ☰ do operador (FR-14) e o painel que ele abriu.
  const [operador, setOperador] = useState<'fechado' | 'menu' | 'noticias' | 'questoes'>('fechado');
  // Painel Questões (FR-17): filtro com que abre (AC-9.31) e o nome de quem revisa, só na memória da sessão (AC-16.5).
  const [filtroQuestoes, setFiltroQuestoes] = useState<Partial<FiltrosQuestoes>>({});
  const [revisor, setRevisor] = useState('');
  const operadorRef = useRef(operador);
  operadorRef.current = operador;
  const podeAbrirMenu = useCallback(() => telaRef.current === 'espera' && operadorRef.current === 'fechado', []);
  // AC-9.31: Ajustes › Revisar questões fecha os Ajustes e abre Questões já filtrado por Rascunho.
  const revisarQuestoes = useCallback(() => {
    setFiltroQuestoes({ status: 'rascunho' });
    setOperador('questoes');
  }, []);
  const cfg = useAjustes(podeAbrirMenu, { revisarQuestoes: true, onRevisar: revisarQuestoes });
  const { temas, dificuldade } = cfg.ajustes;
  // Filtros de conteúdo dos Ajustes (AC-9.27): o sorteio, a contagem do painel e o aviso da espera (AC-6.4).
  const noticias = useMemo(() => filtrarConteudo(todas, { temas, dificuldade }), [todas, temas, dificuldade]);
  const contagem = useMemo(() => contarConteudo(estadoBanco.banco, { temas, dificuldade }), [estadoBanco.banco, temas, dificuldade]);
  // Modo de diagnóstico (FR-12): começa ligado com ?diagnostico; o menu ☰ liga e desliga (AC-12.7).
  const [diagnostico, setDiagnostico] = useState(() =>
    (new URLSearchParams(window.location.search).has('diagnostico') ? criarRegistro() : undefined));
  // Com o menu ☰, um painel dele ou os Ajustes abertos, câmera e teclas não chegam ao jogo (FR-14).
  const pausado = cfg.aberto || operador !== 'fechado';
  const { estado, despachar, camera, videoRef, poseRef, inclinacaoRef, aceleracao } = useJogo(noticias, cfg.ajustes, pausado, diagnostico);
  const fecharOperador = useCallback(() => setOperador('fechado'), []);
  const escolherNoMenu = useCallback((item: ItemMenu) => {
    if (item === 'ajustes') {
      operadorRef.current = 'fechado'; // o menu ☰ acabou de fechar; o setState ainda não chegou ao ref
      cfg.abrir();
    }
    else if (item === 'diagnostico') setDiagnostico(alternarDiagnostico);
    else if (item === 'telaCheia') alternarTelaCheia();
    else if (item === 'noticias') setOperador('noticias');
    else if (item === 'questoes') {
      setFiltroQuestoes({});
      setOperador('questoes');
    }
  }, [cfg.abrir]);
  telaRef.current = estado.tela;
  // FR-20 (v13.3.0): callbacks e listas estáveis, para os componentes memorizados não re-renderizarem a cada tick.
  const sair = useCallback(() => despachar({ tipo: 'sair' }), [despachar]);
  const baixarDiagnostico = useCallback(() => { if (diagnostico) baixarJson(diagnostico.exportar()); }, [diagnostico]);
  const partidaResumo = estado.tela === 'resumo' ? estado.partida : null;
  const linhasResumo = useMemo(() => (partidaResumo ? linhasDoResumo(partidaResumo.cards, partidaResumo.resultados) : []), [partidaResumo]);
  // v13.4.0 (AC-19.1, FR-21): intensidade efetiva dos efeitos (teto de prefers-reduced-motion), para a tela inteira.
  const juice = useIntensidadeEfetiva(cfg.ajustes.efeitos);
  useSons(estado, cfg.ajustes.som, FATOR_VOLUME[cfg.ajustes.volume], juice); // AC-9.29; AC-19.2/AC-19.5
  // Foto do resumo (FR-13): só com a câmera ativa; fica só neste estado React, com as âncoras do rosto
  // calculadas pela pose do mesmo quadro (AC-13.6), que posicionam o filtro da faixa no resumo (AC-13.8, v11.0.0).
  const foto = useFotoPartida<FotoPartida>(estado, cfg.ajustes.foto, () =>
    camera === 'ativa' && videoRef.current ? capturarFoto(videoRef.current, poseRef.current) : null);
  const cardRef = useRef<HTMLElement>(null);
  const cardSaindoRef = useRef<HTMLElement>(null); // card que está saindo (AC-2.1/AC-2.2)
  // AC-2.10: o card acompanha levemente a inclinação, direto no DOM (sem re-renderizar a cada leitura).
  useInclinacaoCard({ inclinacaoRef, estado, pausado, cardRef, cardSaindoRef });

  // v13.2.0 (FR-19, AC-18.4, AC-18.5): Clássica (card da v12.1.0) ou Cartas (carta e fan); dentro da partida, a
  // interface com que ela começou (AC-18.7). Feedback, resumo e painéis são os mesmos nas duas.
  const interfaceAtiva = interfaceDoEstado(estado, cfg.ajustes.interface);
  const Card: typeof TelaCard = interfaceAtiva === 'cartas' ? TelaCard : TelaCardClassico;

  let tela;
  switch (estado.tela) {
    case 'espera':
      tela = (
        <TelaEspera
          semNoticias={noticias.length === 0}
          avisoSemNoticias={avisoSemNoticias(contagem) ?? undefined}
          camera={camera}
          config={cfg.ajustes}
          cartas={cfg.ajustes.interface === 'cartas'} // AC-18.3: fan respirando só nas Cartas
          menu={(
            <MenuOperador
              aberto={operador === 'menu'}
              onAbrir={() => setOperador('menu')}
              onFechar={fecharOperador}
              diagnosticoLigado={!!diagnostico}
              onEscolher={escolherNoMenu}
            />
          )}
          onIniciar={() => despachar({ tipo: 'enter' })}
        />
      );
      break;
    case 'calibracao':
      tela = <TelaCalibracao progresso={estado.centradoMs / TEMPOS.calibracaoMs} modo={cfg.ajustes.modo} />;
      break;
    case 'abertura':
      // v13.0.0 (AC-17.5): o fan com todas as cartas abre e fecha; a tela só desenha o que o estado diz.
      tela = <TelaAbertura cartas={cartasNoFan(estado)} restanteMs={estado.restanteMs} />;
      break;
    case 'card':
      tela = (
        <Card
          key={estado.indice}
          noticia={estado.partida.cards[estado.indice]!}
          cartasNoFan={cartasNoFan(estado)}
          distribuindoMs={estado.distribuindoMs}
          restanteMs={estado.restanteMs}
          saibaMais={estado.saibaMais}
          ausente={estado.ausenteMs !== null}
          pontos={pontos(estado.partida)}
          modo={cfg.ajustes.modo}
          totalMs={cfg.ajustes.tempoCardS * 1000}
          cardRef={cardRef}
          onArrastar={(lado) => despachar({ tipo: 'escolha', resposta: lado === 'direita' ? 'verdadeira' : 'falsa' })}
        />
      );
      break;
    case 'feedback': {
      const noticia = estado.partida.cards[estado.indice]!;
      // Após uma escolha, os primeiros TEMPOS.saidaMs do feedback são a saída do card; depois, o resultado (carimbada + tempo
      // configurado), com a duração gravada no estado (AC-4.9, AC-9.25).
      const saindo = cardSaindo(estado);
      tela = saindo ? (
        <Card
          key={estado.indice}
          noticia={noticia}
          cartasNoFan={cartasNoFan(estado)}
          restanteMs={0}
          saibaMais={false}
          ausente={false}
          pontos={pontos(estado.partida)}
          modo={cfg.ajustes.modo}
          totalMs={cfg.ajustes.tempoCardS * 1000}
          saida={estado.resposta === 'verdadeira' ? 'direita' : 'esquerda'}
          resultado={estado.partida.resultados[estado.indice]} // AC-19.2/AC-19.4: hit-stop e amassada na saída
          cardRef={cardSaindoRef}
          onArrastar={() => {}}
        />
      ) : (
        <TelaFeedback
          noticia={noticia}
          resultado={estado.partida.resultados[estado.indice]!}
          pontos={pontos(estado.partida)}
          sequencia={estado.sequencia} // AC-19.5
        />
      );
      break;
    }
    case 'tutorial':
    case 'tutorialFeedback': {
      // Treino (FR-16): mesmas telas do card e do feedback, sem tempo nem placar; depois da escolha, o card sai.
      const perfil = PERFIS_TUTORIAL[estado.passo]!;
      const noticia = perfilComoNoticia(perfil);
      const treino = { passo: estado.passo, total: PERFIS_TUTORIAL.length, ilustracao: perfil.ilustracao };
      const saindo = cardSaindo(estado);
      tela = estado.tela === 'tutorialFeedback' && !saindo ? (
        <TelaFeedbackTutorial noticia={noticia} resposta={estado.resposta} modo={cfg.ajustes.modo} treino={treino} />
      ) : (
        <Card
          key={`treino-${estado.passo}`}
          noticia={noticia}
          cartasNoFan={cartasNoFan(estado)}
          distribuindoMs={estado.tela === 'tutorial' ? estado.distribuindoMs : 0}
          restanteMs={0}
          saibaMais={false}
          ausente={false}
          pontos={0}
          modo={cfg.ajustes.modo}
          treino={treino}
          saida={estado.tela === 'tutorialFeedback' ? (estado.resposta === 'verdadeira' ? 'direita' : 'esquerda') : undefined}
          resultado={estado.tela === 'tutorialFeedback' ? (estado.resposta === noticia.veredito ? 'acerto' : 'erro') : undefined}
          cardRef={saindo ? cardSaindoRef : cardRef}
          onArrastar={saindo ? () => {} : (lado) => despachar({ tipo: 'escolha', resposta: lado === 'direita' ? 'verdadeira' : 'falsa' })}
        />
      );
      break;
    }
    case 'resumo': {
      // v11.0.0: filtro da faixa sobre a foto (AC-13.8), lista da rodada (AC-5.8) e QR só com os ids (AC-5.9).
      const { cards } = estado.partida;
      tela = (
        <TelaResumo
          pontos={pontos(estado.partida)}
          total={cards.length}
          maiorSequencia={estado.maiorSequencia} // AC-19.6
          foto={foto?.imagem}
          ancoras={foto?.ancoras}
          linhas={linhasResumo}
          enderecoQr={cfg.ajustes.qrFontes ? enderecoFontes(URL_PUBLICA, cards.map((c) => c.id)) : undefined} // AC-9.29
        />
      );
      break;
    }
  }

  const barraResultado = tempoDoResultado(estado);

  return (
    // `data-*`: o que o reducer diz da partida (AC-17.3, AC-17.6), para os E2E e para o fan (Fase 48). `data-juice`: a
    // intensidade efetiva dos efeitos (AC-19.1), para o CSS; os componentes leem a mesma por `useJuice` (./juice).
    <ProvedorJuice intensidade={juice}>
    <div
      className={s.app}
      data-tela={estado.tela}
      data-juice={juice}
      // v13.4.0 (Story 19): ganchos do feedback para os efeitos: a sequência (AC-19.5) e o carimbo batendo (AC-19.2,
      // `carimbando`); o resultado já está em `main[data-resultado]`. Só no feedback da partida (o treino não conta).
      data-sequencia={estado.tela === 'feedback' ? estado.sequencia : undefined}
      data-carimbando={carimbando(estado) || undefined}
      data-interface-jogo={interfaceAtiva}
      data-distribuindo={distribuindo(estado) || undefined}
      data-cartas-no-fan={cartasNoFan(estado)}
    >
      {tela}
      {/* AC-4.11 (v13.5.0): fora do `TelaFeedback` memorizado, para só a barra mudar a cada tick (FR-20). */}
      {barraResultado && <BarraFeedback {...barraResultado} />}
      {camera === 'indisponivel' && estado.tela !== 'espera' && (
        <p className={s.faixa}>Câmera indisponível — use as setas</p>
      )}
      {estado.tela !== 'espera' && <BotaoSair onSair={sair} />}
      {operador === 'noticias' && (
        <PainelNoticias repo={repo} estado={estadoBanco} onBancoAlterado={onBancoAlterado} onFechar={fecharOperador} />
      )}
      {operador === 'questoes' && (
        <PainelQuestoes
          repo={repo}
          estado={estadoBanco}
          onBancoAlterado={onBancoAlterado}
          onFechar={fecharOperador}
          filtroInicial={filtroQuestoes}
          revisor={revisor}
          onRevisor={setRevisor}
          abrirLink={abrirLinkDesktop()}
        />
      )}
      {cfg.aberto && (
        <PainelAjustes
          ajustes={cfg.ajustes}
          itens={cfg.itens}
          painel={cfg.painel}
          contagem={contagem}
          onDefinir={cfg.definir}
          onFechar={cfg.fechar}
          onConfirmarRestauro={cfg.confirmarRestauro}
          onRevisar={cfg.revisar}
        />
      )}
      {diagnostico && <PainelDiagnostico registro={diagnostico} aceleracao={aceleracao} onBaixar={baixarDiagnostico} />}
      {/* A prévia da câmera não aparece no resumo (AC-2.6, v10.0.0); o vídeo continua ligado para a foto. */}
      <CameraPreview videoRef={videoRef} poseRef={poseRef} visivel={camera === 'ativa' && estado.tela !== 'resumo'} />
    </div>
    </ProvedorJuice>
  );
}
