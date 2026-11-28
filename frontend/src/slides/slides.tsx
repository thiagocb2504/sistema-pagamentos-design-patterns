import { motion } from 'motion/react'
import { ArrowRight, Check, ChevronRight, CircleX, Code, Play, Plug, ShieldCheck } from 'lucide-react'
import { useState, type ComponentProps, type ComponentType, type ReactNode } from 'react'
import { CodeBlock, limparJava } from '../components/CodeBlock'
import GlitchText from '../components/GlitchText'
import { METODOS, PADROES, PatternTag } from '../components/padroes'

// Código-fonte real do projeto Java — os slides ficam sempre em sincronia com ele.
import fonteProcessador from '../../../src/main/java/com/thiago/pagamentos/ProcessadorPagamento.java?raw'
import fonteValidador from '../../../src/main/java/com/thiago/pagamentos/chain/ValidadorPagamento.java?raw'
import fonteSaldo from '../../../src/main/java/com/thiago/pagamentos/chain/SaldoValidator.java?raw'
import fonteFactory from '../../../src/main/java/com/thiago/pagamentos/factory/PagamentoFactory.java?raw'
import fonteMetodo from '../../../src/main/java/com/thiago/pagamentos/strategy/MetodoPagamento.java?raw'
import fontePix from '../../../src/main/java/com/thiago/pagamentos/strategy/PagamentoPix.java?raw'
import fonteAdapter from '../../../src/main/java/com/thiago/pagamentos/adapter/PayPalAdapter.java?raw'
import fonteGateway from '../../../src/main/java/com/thiago/pagamentos/adapter/GatewayPayPal.java?raw'

interface SlideProps {
  abrirSimulador: () => void
  avancar: () => void
  /** Se o painel de código deste slide está aberto (botão "Ver código" ou tecla C). */
  codigo: boolean
  alternarCodigo: () => void
}

const entrada = (i: number) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: 0.08 + i * 0.07, ease: [0.22, 1, 0.36, 1] as const },
})

function Titulo({ titulo, children }: { titulo: ReactNode; children?: ReactNode }) {
  return (
    <header className="mb-8">
      <motion.h2 {...entrada(0)} className="text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
        {titulo}
      </motion.h2>
      {children && (
        <motion.p {...entrada(1)} className="mt-4 max-w-2xl text-lg leading-relaxed text-fg-muted">
          {children}
        </motion.p>
      )}
    </header>
  )
}

function Pontos({ itens, inicio = 3, erro = false }: { itens: ReactNode[]; inicio?: number; erro?: boolean }) {
  return (
    <ul className="space-y-3">
      {itens.map((item, i) => (
        <motion.li key={i} {...entrada(inicio + i)} className="flex gap-3 text-base leading-relaxed text-fg-muted">
          {erro ? (
            <CircleX className="mt-0.5 size-5 shrink-0 text-err" aria-hidden="true" />
          ) : (
            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] border-fg bg-accent">
              <Check className="size-3 text-fg" strokeWidth={3} aria-hidden="true" />
            </span>
          )}
          <span>{item}</span>
        </motion.li>
      ))}
    </ul>
  )
}

const C = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-fg">{children}</code>
)

/**
 * Conteúdo do slide à esquerda e, quando o usuário pede, o código à direita.
 * Fechado, o slide fica numa coluna só, mais limpo.
 */
function ComCodigo({
  codigo,
  alternarCodigo,
  painel,
  children,
}: Pick<SlideProps, 'codigo' | 'alternarCodigo'> & { painel: ReactNode; children: ReactNode }) {
  return (
    <div className={`grid grid-cols-1 items-start gap-10 [&>*]:min-w-0 ${codigo ? 'lg:grid-cols-[1fr_1.15fr]' : ''}`}>
      <div className={codigo ? '' : 'max-w-3xl'}>
        {children}
        <motion.button
          {...entrada(7)}
          type="button"
          onClick={alternarCodigo}
          aria-expanded={codigo}
          className="mt-8 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-fg bg-surface px-4 text-sm font-semibold transition-colors hover:bg-surface-2"
        >
          <Code className="size-4" aria-hidden="true" />
          {codigo ? 'Esconder código' : 'Ver código'}
          <kbd className="ml-1 hidden rounded border border-fg/40 px-1.5 font-mono text-xs text-fg-subtle sm:inline">C</kbd>
        </motion.button>
      </div>
      {codigo && (
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4"
        >
          {painel}
        </motion.div>
      )}
    </div>
  )
}

function Seta({ i, vertical = false }: { i: number; vertical?: boolean }) {
  return (
    <motion.div {...entrada(i)} className="flex items-center justify-center text-fg" aria-hidden="true">
      <ArrowRight className={`size-5 rotate-90 ${vertical ? '' : 'md:rotate-0'}`} />
    </motion.div>
  )
}

// ── 1. Capa ──────────────────────────────────────────────────────────────

const GLITCH_CAPA = {
  mode: 'slices',
  trigger: 'always',
  speed: 1,
  intensity: 0.5,
  burstDuration: 0.6,
  offset: 10,
  skew: 0,
  flicker: false,
  enableShadows: true,
  shadowColors: ['#f91390', '#f91390'],
  // Herdam o tamanho e o peso do título em vez dos padrões do componente
  fontSize: 'inherit',
  fontWeight: 'inherit',
} as const satisfies Omit<ComponentProps<typeof GlitchText>, 'children'>

function Capa({ abrirSimulador, avancar }: SlideProps) {
  return (
    <div className="flex flex-col items-center text-center">
      {/* Duas partes separadas: o glitch não quebra linha, então no celular cada uma fica numa linha */}
      <motion.h1
        {...entrada(0)}
        className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl"
      >
        <GlitchText {...GLITCH_CAPA}>Sistema de</GlitchText>
        <GlitchText {...GLITCH_CAPA}>
          <span className="bg-accent px-2">Pagamentos</span>
        </GlitchText>
      </motion.h1>
      <motion.p {...entrada(1)} className="mt-6 max-w-xl text-lg leading-relaxed text-fg-muted sm:text-xl">
        Como quatro design patterns organizam um sistema de pagamentos em Java.
      </motion.p>
      <motion.div {...entrada(2)} className="mt-10 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={avancar}
          className="btn-solido inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-6 text-base font-bold"
        >
          Começar
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={abrirSimulador}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border-2 border-fg bg-surface px-6 text-base font-semibold transition-colors hover:bg-surface-2"
        >
          <Play className="size-4" aria-hidden="true" />
          Ir para o simulador
        </button>
      </motion.div>
    </div>
  )
}

// ── 2. O problema ────────────────────────────────────────────────────────

const ANTES = `public void pagar(String metodo, double valor, String cliente) {
    if (valor <= 0) throw new IllegalArgumentException("...");
    if (cliente == null) throw new IllegalArgumentException("...");
    if (valor > saldo) throw new IllegalArgumentException("...");

    if (metodo.equals("PIX")) {
        // 30 linhas de PIX...
    } else if (metodo.equals("CARTAO")) {
        // 40 linhas de cartão...
    } else if (metodo.equals("BOLETO")) {
        // 25 linhas de boleto...
    } else if (metodo.equals("PAYPAL")) {
        GatewayPayPal g = new GatewayPayPal();
        g.sendPayment(valor, cliente); // API em outro formato
    }
    // e amanhã chega "CRIPTO"...
}`

function Problema(props: SlideProps) {
  return (
    <ComCodigo
      {...props}
      painel={<CodeBlock codigo={ANTES} arquivo="Versão sem padrões" cor="var(--color-err)" destaque={[6, 8, 10, 12, 16]} />}
    >
      <Titulo titulo="O problema: um método que faz tudo">
        Sem padrões, validar e cobrar vira um único bloco de <C>if/else</C> que cresce a cada novo meio de pagamento.
      </Titulo>
      <Pontos
        erro
        itens={['Cada forma nova de pagar obriga a mexer em código que já funciona.', 'Validação, cobrança e API externa ficam misturadas.']}
      />
    </ComCodigo>
  )
}

// ── 3. Visão geral ───────────────────────────────────────────────────────

function Etapa({ n, padrao, titulo, i }: { n: number; padrao: keyof typeof PADROES; titulo: string; i: number }) {
  const p = PADROES[padrao]
  const Icone = p.icone
  return (
    <motion.div {...entrada(i)} className="flex flex-col gap-3 rounded-xl border-2 border-fg bg-surface p-4">
      <span className="flex items-center justify-between">
        <span className="flex size-10 items-center justify-center rounded-lg border-2 border-fg bg-accent" aria-hidden="true">
          <Icone className="size-5" />
        </span>
        <span className="font-mono text-sm font-semibold text-fg-subtle">{n}</span>
      </span>
      <span className="text-lg font-semibold leading-snug">{titulo}</span>
      <span className="text-sm text-fg-muted">{p.nome}</span>
    </motion.div>
  )
}

function VisaoGeral() {
  return (
    <div>
      <Titulo titulo="O caminho de um pagamento">Cada etapa tem um responsável — e cada responsável é um padrão.</Titulo>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] [&>*]:min-w-0">
        <Etapa i={2} n={1} padrao="chain" titulo="Validar" />
        <Seta i={3} />
        <Etapa i={4} n={2} padrao="factory" titulo="Escolher o método" />
        <Seta i={5} />
        <Etapa i={6} n={3} padrao="strategy" titulo="Pagar" />
        <Seta i={7} />
        <Etapa i={8} n={4} padrao="adapter" titulo="Falar com o PayPal" />
      </div>
      <motion.p {...entrada(9)} className="mt-6 text-sm text-fg-subtle">
        O passo 4 só acontece quando o pagamento é pelo PayPal.
      </motion.p>
    </div>
  )
}

// ── 4. Strategy ──────────────────────────────────────────────────────────

function Strategy(props: SlideProps) {
  return (
    <ComCodigo
      {...props}
      painel={
        <>
          <CodeBlock codigo={limparJava(fonteMetodo)} arquivo="strategy/MetodoPagamento.java" destaque={[3]} />
          <CodeBlock codigo={limparJava(fontePix)} arquivo="strategy/PagamentoPix.java" destaque={[1, 4]} />
        </>
      }
    >
      <Titulo titulo="Strategy: várias formas de pagar, um só contrato">
        Toda forma de pagamento implementa <C>MetodoPagamento</C> e tem o seu próprio <C>pagar()</C>.
      </Titulo>
      <motion.div {...entrada(2)} className="mb-8 flex flex-wrap gap-2">
        {METODOS.map((m) => {
          const Icone = m.icone
          return (
            <span key={m.codigo} className="inline-flex items-center gap-2 rounded-lg border-2 border-fg bg-surface px-3 py-2 text-sm font-semibold">
              <Icone className="size-4" aria-hidden="true" />
              {m.nome}
            </span>
          )
        })}
      </motion.div>
      <Pontos
        itens={['Quem chama pagar() não precisa saber qual é a forma de pagamento.', 'Forma nova é uma classe nova, sem mexer no que já existe.']}
      />
    </ComCodigo>
  )
}

// ── 5. Factory ───────────────────────────────────────────────────────────

function FactorySlide(props: SlideProps) {
  const [entradaFab, setEntradaFab] = useState<string>('PIX')
  const opcoes = [...METODOS.map((m) => m.codigo), 'CRIPTO']
  const metodo = METODOS.find((m) => m.codigo === entradaFab)
  const codigoFactory = limparJava(fonteFactory)
  const linhasFactory = codigoFactory.split('\n')
  const achar = (trecho: string) => linhasFactory.findIndex((l) => l.includes(trecho)) + 1
  // Destaca no código o `case` que a entrada escolhida aciona.
  const linhaCase = achar(metodo ? `"${entradaFab}"` : 'default ->')
  return (
    <ComCodigo
      {...props}
      painel={
        <CodeBlock
          codigo={codigoFactory}
          arquivo="factory/PagamentoFactory.java"
          destaque={[achar('criar(String'), linhaCase]}
          foco={linhaCase}
        />
      }
    >
      <Titulo titulo="Factory: quem cria a estratégia certa">
        Recebe o nome do método e devolve o objeto que sabe pagar daquele jeito.
      </Titulo>
      <motion.div {...entrada(2)} className="rounded-xl border-2 border-fg bg-surface p-5">
        <p className="mb-3 font-semibold">Experimente: escolha um método</p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Método passado para a Factory">
          {opcoes.map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setEntradaFab(o)}
              aria-pressed={o === entradaFab}
              className={`min-h-11 cursor-pointer rounded-lg border-2 px-3 font-mono text-sm transition-colors ${
                o === entradaFab ? 'border-fg bg-accent text-fg' : 'border-fg/25 text-fg-muted hover:border-fg'
              }`}
            >
              {o}
            </button>
          ))}
        </div>
        <p className="mt-4 text-base" aria-live="polite">
          {metodo ? (
            <>
              A Factory devolve um <span className="rounded bg-accent px-1.5 font-mono text-sm">{metodo.classe}</span>.
            </>
          ) : (
            <span className="text-err">A Factory recusa: não existe estratégia para “{entradaFab}”.</span>
          )}
        </p>
      </motion.div>
    </ComCodigo>
  )
}

// ── 6. Chain of Responsibility ───────────────────────────────────────────

function Chain(props: SlideProps) {
  const elos = [
    { nome: 'Valor', regra: 'maior que zero' },
    { nome: 'Cliente', regra: 'foi informado' },
    { nome: 'Saldo', regra: 'é suficiente' },
  ]
  return (
    <ComCodigo
      {...props}
      painel={
        <>
          <CodeBlock codigo={limparJava(fonteValidador)} arquivo="chain/ValidadorPagamento.java" destaque={[5, 13, 15, 17, 18]} />
          <CodeBlock codigo={limparJava(fonteSaldo)} arquivo="chain/SaldoValidator.java" destaque={[12, 14]} />
        </>
      }
    >
      <Titulo titulo="Chain of Responsibility: validações em fila">
        Cada validador confere uma regra e passa para o próximo. Se algo falha, a fila para ali.
      </Titulo>
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-stretch">
        {elos.map((e, i) => (
          <div key={e.nome} className="flex flex-col items-stretch gap-2 sm:flex-1 sm:flex-row sm:items-center">
            <motion.div {...entrada(2 + i)} className="flex-1 rounded-xl border-2 border-fg bg-surface p-4">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="size-4" aria-hidden="true" />
                {e.nome}
              </div>
              <div className="mt-1 text-sm text-fg-muted">{e.regra}</div>
            </motion.div>
            {i < elos.length - 1 && (
              <motion.span {...entrada(2 + i)} className="self-center" aria-hidden="true">
                <ArrowRight className="size-4 rotate-90 sm:rotate-0" />
              </motion.span>
            )}
          </div>
        ))}
      </div>
      <Pontos inicio={5} itens={['Regra nova, como antifraude, é só mais um elo na fila.']} />
    </ComCodigo>
  )
}

// ── 7. Adapter ───────────────────────────────────────────────────────────

function Adapter(props: SlideProps) {
  return (
    <ComCodigo
      {...props}
      painel={
        <>
          <CodeBlock codigo={limparJava(fonteAdapter)} arquivo="adapter/PayPalAdapter.java" destaque={[3, 9, 14]} />
          <CodeBlock codigo={limparJava(fonteGateway)} arquivo="adapter/GatewayPayPal.java (externa)" destaque={[3]} />
        </>
      }
    >
      <Titulo titulo="Adapter: falando a língua do PayPal">
        A API do PayPal usa outros nomes e outra ordem de parâmetros. O adaptador traduz de um lado para o outro.
      </Titulo>
      {/* Com o código aberto a coluna fica estreita: os quadros passam a ficar um embaixo do outro */}
      <div className={`grid grid-cols-1 items-center gap-3 [&>*]:min-w-0 ${props.codigo ? '' : 'md:grid-cols-[1fr_auto_1fr_auto_1fr]'}`}>
        <motion.div {...entrada(2)} className="rounded-xl border-2 border-fg bg-surface p-4">
          <div className="font-semibold">Nosso sistema</div>
          <div className="mt-1 font-mono text-xs break-words text-fg-muted">processarPagamento(valor, cliente)</div>
        </motion.div>
        <Seta i={3} vertical={props.codigo} />
        <motion.div {...entrada(4)} className="rounded-xl border-2 border-fg bg-accent p-4 text-center shadow-[4px_4px_0_0_var(--color-sombra)]">
          <Plug className="mx-auto mb-1 size-6" aria-hidden="true" />
          <div className="font-semibold">PayPalAdapter</div>
          <div className="mt-1 text-xs text-fg-muted">tradutor</div>
        </motion.div>
        <Seta i={5} vertical={props.codigo} />
        <motion.div {...entrada(6)} className="rounded-xl border-2 border-dashed border-fg/50 bg-surface p-4">
          <div className="font-semibold">API do PayPal</div>
          <div className="mt-1 font-mono text-xs break-words text-fg-muted">sendPayment(amount, customerName)</div>
        </motion.div>
      </div>
    </ComCodigo>
  )
}

// ── 8. Tudo junto ────────────────────────────────────────────────────────

function TudoJunto(props: SlideProps) {
  const codigo = limparJava(fonteProcessador)
    // O Javadoc da classe ocupa espaço sem ajudar no slide.
    .replace(/\/\*\*[\s\S]*?\*\/\n/, '')
  const linhas = codigo.split('\n')
  const achar = (trecho: string) => linhas.findIndex((l) => l.includes(trecho)) + 1
  const destaque = [achar('.definirProximo(clienteValidator)'), achar('PagamentoFactory.criar('), achar('metodoPagamento.pagar(')]
  const [passo, setPasso] = useState(0)
  const passos = ['Valida o pagamento na fila de validadores', 'Pede à Factory a estratégia do método', 'Chama pagar() na estratégia escolhida']

  return (
    <ComCodigo
      {...props}
      painel={<CodeBlock codigo={codigo} arquivo="ProcessadorPagamento.java" destaque={destaque} foco={destaque[passo]} />}
    >
      <Titulo titulo="Tudo junto">
        O <C>ProcessadorPagamento</C> chama cada padrão, nessa ordem:
      </Titulo>
      <ol className="-mx-2 space-y-1">
        {passos.map((t, i) => (
          <motion.li key={t} {...entrada(2 + i)}>
            <button
              type="button"
              onClick={() => setPasso(i)}
              aria-pressed={props.codigo ? passo === i : undefined}
              className={`flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-surface-2 ${
                props.codigo && passo === i ? 'bg-accent-2' : ''
              }`}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-fg bg-accent font-mono text-sm font-bold">
                {i + 1}
              </span>
              <span className="text-lg">{t}</span>
            </button>
          </motion.li>
        ))}
      </ol>
      <motion.button
        {...entrada(6)}
        type="button"
        onClick={props.abrirSimulador}
        className="btn-solido mt-8 mr-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-5 text-sm font-bold"
      >
        <Play className="size-4" aria-hidden="true" />
        Ver no simulador
      </motion.button>
    </ComCodigo>
  )
}

// ── 9. Conclusão ─────────────────────────────────────────────────────────

function Conclusao({ abrirSimulador }: SlideProps) {
  const linhas: [keyof typeof PADROES, string][] = [
    ['chain', 'Validações independentes, que dá para reordenar'],
    ['factory', 'Um lugar só para criar os objetos'],
    ['strategy', 'Trocar a forma de pagar sem mexer no resto'],
    ['adapter', 'Usar uma API externa que fala outra língua'],
  ]
  return (
    <div className="max-w-3xl">
      <Titulo titulo="Cada padrão resolve um problema">
        Juntos, deixam o sistema pronto para crescer: algo novo vira uma classe nova, não uma edição arriscada.
      </Titulo>
      <ul className="divide-y-2 divide-fg/10 overflow-hidden rounded-xl border-2 border-fg bg-surface">
        {linhas.map(([p, problema], i) => (
          <motion.li key={p} {...entrada(2 + i)} className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:gap-4">
            <span className="sm:w-56">
              <PatternTag padrao={p} />
            </span>
            <span className="text-fg">{problema}</span>
          </motion.li>
        ))}
      </ul>
      <motion.button
        {...entrada(7)}
        type="button"
        onClick={abrirSimulador}
        className="btn-solido mt-10 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-lg px-6 text-base font-bold"
      >
        <Play className="size-4" aria-hidden="true" />
        Testar no simulador
      </motion.button>
    </div>
  )
}

export const SLIDES: { titulo: string; componente: ComponentType<SlideProps> }[] = [
  { titulo: 'Capa', componente: Capa },
  { titulo: 'O problema', componente: Problema },
  // Na mesma ordem em que o pagamento passa pelos padrões.
  { titulo: 'Visão geral', componente: VisaoGeral },
  { titulo: 'Chain of Responsibility', componente: Chain },
  { titulo: 'Factory', componente: FactorySlide },
  { titulo: 'Strategy', componente: Strategy },
  { titulo: 'Adapter', componente: Adapter },
  { titulo: 'Tudo junto', componente: TudoJunto },
  { titulo: 'Conclusão', componente: Conclusao },
]
