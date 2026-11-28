import { AnimatePresence, motion } from 'motion/react'
import {
  ChevronDown,
  CircleCheck,
  CircleHelp,
  CircleX,
  CreditCard,
  Globe,
  LoaderCircle,
  Play,
  SlidersHorizontal,
  Terminal,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { METODOS, PADROES } from './components/padroes'
import { processarNoJava, statusApi } from './domain/api'
import { Pagamento, processarPagamento, type LinhaLog, type ResultadoExecucao } from './domain/pagamentos'

const INTERVALO_MS = 170

interface Dados {
  cliente: string
  valor: string
  saldo: string
  metodo: string
}

interface Cenario {
  id: string
  titulo: string
  descricao: string
  icone: LucideIcon
  dados: Dados
}

const CENARIOS: Cenario[] = [
  {
    id: 'aprovado',
    titulo: 'Pagamento aprovado',
    descricao: 'R$ 400 no cartão, com R$ 500 de saldo',
    icone: CreditCard,
    dados: { cliente: 'Thiago Brito', valor: '400', saldo: '500', metodo: 'CARTAO' },
  },
  {
    id: 'paypal',
    titulo: 'Pagar com PayPal',
    descricao: 'Passa pelo Adapter até a API externa',
    icone: Globe,
    dados: { cliente: 'Ana Souza', valor: '120.50', saldo: '500', metodo: 'PAYPAL' },
  },
  {
    id: 'saldo',
    titulo: 'Saldo insuficiente',
    descricao: 'PIX de R$ 750 com só R$ 500 de saldo',
    icone: Wallet,
    dados: { cliente: 'Thiago Brito', valor: '750', saldo: '500', metodo: 'PIX' },
  },
  {
    id: 'invalido',
    titulo: 'Método inválido',
    descricao: '“CRIPTO”, que a Factory não conhece',
    icone: CircleHelp,
    dados: { cliente: 'Thiago Brito', valor: '50', saldo: '500', metodo: 'CRIPTO' },
  },
]

interface Etapa {
  id: string
  nome: string
  padrao: keyof typeof PADROES
  /** Linha de log que indica que a etapa concluiu. */
  concluida: (l: LinhaLog) => boolean
  /** Valor de `falhouEm` que corresponde a esta etapa. */
  falha?: string
}

const ETAPAS_BASE: Etapa[] = [
  { id: 'valor', nome: 'Valor', padrao: 'chain', concluida: (l) => l.origem === 'ValorValidator', falha: 'ValorValidator' },
  { id: 'cliente', nome: 'Cliente', padrao: 'chain', concluida: (l) => l.origem === 'ClienteValidator', falha: 'ClienteValidator' },
  { id: 'saldo', nome: 'Saldo', padrao: 'chain', concluida: (l) => l.origem === 'SaldoValidator', falha: 'SaldoValidator' },
  { id: 'factory', nome: 'Escolher método', padrao: 'factory', concluida: (l) => l.origem === 'PagamentoFactory', falha: 'PagamentoFactory' },
  { id: 'strategy', nome: 'Pagar', padrao: 'strategy', concluida: (l) => l.padrao === 'strategy' },
]

const ETAPA_ADAPTER: Etapa = { id: 'adapter', nome: 'Falar com PayPal', padrao: 'adapter', concluida: (l) => l.padrao === 'adapter' }

type Status = 'ocioso' | 'rodando' | 'ok' | 'falha' | 'pulado'

const corPadrao = (p: LinhaLog['padrao']) => (p === 'sistema' ? 'rgb(255 255 255 / 0.45)' : PADROES[p].cor)

const VALIDADORES = ['ValorValidator', 'ClienteValidator', 'SaldoValidator']

/** Resultado em linguagem simples, apontando qual padrão fez cada parte. */
function explicar(r: ResultadoExecucao, metodo: string): string {
  if (r.aprovado) {
    const classe = METODOS.find((m) => m.codigo === metodo)?.classe ?? 'MetodoPagamento'
    const adapter = metodo === 'PAYPAL' ? ', usando o PayPalAdapter para conversar com a API do PayPal (Adapter)' : ''
    return `Passou pelas 3 validações em sequência (Chain of Responsibility). A Factory criou o ${classe}, que fez o pagamento (Strategy)${adapter}.`
  }
  // As mensagens do Java nem sempre terminam em ponto.
  const motivo = (r.motivo ?? '').replace(/\.?$/, '.')
  if (r.falhouEm && VALIDADORES.includes(r.falhouEm)) {
    return `${motivo} O ${r.falhouEm} interrompeu a corrente de validação (Chain of Responsibility), então o pagamento nem chegou à Factory.`
  }
  if (r.falhouEm === 'PagamentoFactory') {
    return `${motivo} A Factory não tem uma estratégia para esse método, então nada foi cobrado.`
  }
  return r.motivo ?? 'O pagamento foi recusado.'
}

export function Simulador() {
  const [dados, setDados] = useState<Dados>(CENARIOS[0].dados)
  const [cenarioAtivo, setCenarioAtivo] = useState<string | null>(null)
  const [personalizar, setPersonalizar] = useState(false)
  const [logAberto, setLogAberto] = useState(false)

  const [resultado, setResultado] = useState<ResultadoExecucao | null>(null)
  // Fotografia da última execução, para a tela não mudar se o formulário for editado depois.
  const [execucao, setExecucao] = useState({ n: 0, metodo: '', noJava: false })
  const [visiveis, setVisiveis] = useState(0)
  /** Versão do Java da API; null = fora do ar, undefined = verificando. */
  const [javaVersao, setJavaVersao] = useState<string | null | undefined>(undefined)
  const [aguardandoApi, setAguardandoApi] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const terminal = useRef<HTMLDivElement>(null)
  const painelResultado = useRef<HTMLElement>(null)
  const ids = { cliente: useId(), valor: useId(), saldo: useId() }

  const rodando = aguardandoApi || (resultado !== null && visiveis < resultado.linhas.length)
  const terminou = resultado !== null && !rodando

  useEffect(() => () => window.clearInterval(timer.current), [])

  useEffect(() => {
    void statusApi().then(setJavaVersao)
  }, [])

  useEffect(() => {
    terminal.current?.scrollTo({ top: terminal.current.scrollHeight, behavior: 'smooth' })
  }, [visiveis])

  // Leva o resultado para a tela a cada execução, mesmo em telas baixas.
  useEffect(() => {
    if (execucao.n > 0) painelResultado.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [execucao.n])

  // Usa o Java quando a API está no ar; senão, o porte em TypeScript. Sem escolha manual.
  async function executar(d: Dados) {
    window.clearInterval(timer.current)
    setAviso(null)
    setDados(d)

    const pedido = {
      cliente: d.cliente,
      valor: Number(d.valor.replace(',', '.')) || 0,
      metodo: d.metodo,
      saldoDisponivel: Number(d.saldo.replace(',', '.')) || 0,
    }
    const local = () => processarPagamento(new Pagamento(pedido.cliente, pedido.valor, pedido.metodo), pedido.saldoDisponivel)

    let r: ResultadoExecucao
    let noJava = false
    setAguardandoApi(true)
    try {
      const versao = javaVersao === undefined ? await statusApi() : javaVersao
      if (versao) {
        try {
          r = await processarNoJava(pedido)
          noJava = true
        } catch {
          // API caiu no meio do caminho: segue com o porte em TypeScript.
          r = local()
          setJavaVersao(null)
          setAviso('A API Java parou de responder, então esta execução rodou no navegador.')
        }
      } else {
        r = local()
      }
    } finally {
      setAguardandoApi(false)
    }

    setResultado(r)
    setExecucao((e) => ({ n: e.n + 1, metodo: d.metodo, noJava }))
    setVisiveis(0)
    timer.current = window.setInterval(() => {
      setVisiveis((v) => {
        if (v + 1 >= r.linhas.length) window.clearInterval(timer.current)
        return v + 1
      })
    }, INTERVALO_MS)
  }

  function escolherCenario(c: Cenario) {
    setCenarioAtivo(c.id)
    void executar(c.dados)
  }

  function enviarPersonalizado(e: FormEvent) {
    e.preventDefault()
    setCenarioAtivo(null)
    void executar(dados)
  }

  const etapas = (resultado ? execucao.metodo : dados.metodo) === 'PAYPAL' ? [...ETAPAS_BASE, ETAPA_ADAPTER] : ETAPAS_BASE
  const linhasVisiveis = resultado?.linhas.slice(0, visiveis) ?? []

  const statusDe = (etapa: Etapa, i: number): Status => {
    if (!resultado || aguardandoApi) return 'ocioso'
    if (linhasVisiveis.some(etapa.concluida)) return 'ok'
    if (terminou && !resultado.aprovado) {
      const idxFalha = etapas.findIndex((et) => et.falha === resultado.falhouEm)
      if (i === idxFalha) return 'falha'
      if (i > idxFalha) return 'pulado'
    }
    const primeiraPendente = etapas.findIndex((et) => !linhasVisiveis.some(et.concluida))
    return i === primeiraPendente && rodando ? 'rodando' : 'ocioso'
  }

  const campo =
    'min-h-11 w-full rounded-lg border-2 border-fg/30 bg-surface px-3 text-[15px] text-fg placeholder:text-fg-subtle transition-colors hover:border-fg focus:border-fg focus:ring-2 focus:ring-accent focus:outline-none'

  return (
    <div className="h-full overflow-y-auto bg-bg">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Simulador</h1>
          <p className="mt-2 text-lg text-fg-muted">Escolha uma situação e veja os padrões agindo, passo a passo.</p>
        </header>

        {/* ── 1. Escolha ── */}
        <section aria-labelledby="titulo-cenarios">
          <h2 id="titulo-cenarios" className="mb-3 text-sm font-semibold text-fg-muted">
            O que você quer testar?
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {CENARIOS.map((c) => {
              const Icone = c.icone
              const ativo = cenarioAtivo === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => escolherCenario(c)}
                  disabled={rodando}
                  aria-pressed={ativo}
                  className={`flex min-h-20 cursor-pointer items-center gap-4 rounded-xl border-2 border-fg p-4 text-left transition-[transform,box-shadow,background-color] duration-150 disabled:cursor-wait ${
                    ativo
                      ? 'bg-accent shadow-[4px_4px_0_0_var(--color-sombra)]'
                      : 'bg-surface hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--color-sombra)]'
                  }`}
                >
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-lg border-2 border-fg ${ativo ? 'bg-[#111] text-accent' : 'bg-accent'}`}
                    aria-hidden="true"
                  >
                    <Icone className="size-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{c.titulo}</span>
                    <span className="block text-sm text-fg-muted">{c.descricao}</span>
                  </span>
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => setPersonalizar((v) => !v)}
            aria-expanded={personalizar}
            aria-controls="form-personalizar"
            className={`mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border-2 border-fg px-4 text-sm font-semibold text-fg transition-[background-color,box-shadow] duration-150 ${
              personalizar ? 'bg-accent shadow-[3px_3px_0_0_var(--color-sombra)]' : 'bg-surface hover:bg-surface-2'
            }`}
          >
            <SlidersHorizontal className="size-4" aria-hidden="true" />
            Personalizar valores
            <ChevronDown className={`size-4 transition-transform duration-200 ${personalizar ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>

          {personalizar && (
            <form
              id="form-personalizar"
              onSubmit={enviarPersonalizado}
              className="mt-3 grid grid-cols-1 gap-4 rounded-xl border-2 border-fg bg-surface p-5 sm:grid-cols-3"
              noValidate
            >
              <div>
                <label htmlFor={ids.cliente} className="mb-1.5 block text-sm font-medium">
                  Cliente
                </label>
                <input
                  id={ids.cliente}
                  className={campo}
                  value={dados.cliente}
                  onChange={(e) => setDados({ ...dados, cliente: e.target.value })}
                  placeholder="Nome do cliente"
                  autoComplete="off"
                />
              </div>
              <div>
                <label htmlFor={ids.valor} className="mb-1.5 block text-sm font-medium">
                  Valor (R$)
                </label>
                <input
                  id={ids.valor}
                  className={`${campo} font-mono tabular-nums`}
                  value={dados.valor}
                  onChange={(e) => setDados({ ...dados, valor: e.target.value })}
                  inputMode="decimal"
                />
              </div>
              <div>
                <label htmlFor={ids.saldo} className="mb-1.5 block text-sm font-medium">
                  Saldo disponível (R$)
                </label>
                <input
                  id={ids.saldo}
                  className={`${campo} font-mono tabular-nums`}
                  value={dados.saldo}
                  onChange={(e) => setDados({ ...dados, saldo: e.target.value })}
                  inputMode="decimal"
                />
              </div>
              <fieldset className="sm:col-span-3">
                <legend className="mb-1.5 text-sm font-medium">Método de pagamento</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {METODOS.map((m) => {
                    const Icone = m.icone
                    const sel = dados.metodo === m.codigo
                    return (
                      <label
                        key={m.codigo}
                        className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 px-3 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-fg ${
                          sel ? 'border-fg bg-accent text-fg' : 'border-fg/30 text-fg-muted hover:border-fg'
                        }`}
                      >
                        <input
                          type="radio"
                          name="metodo"
                          value={m.codigo}
                          checked={sel}
                          onChange={() => setDados({ ...dados, metodo: m.codigo })}
                          className="sr-only"
                        />
                        <Icone className="size-4" aria-hidden="true" />
                        {m.nome}
                      </label>
                    )
                  })}
                </div>
              </fieldset>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={rodando}
                  className="btn-solido inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-5 text-sm font-bold disabled:cursor-wait disabled:opacity-60"
                >
                  <Play className="size-4" aria-hidden="true" />
                  Processar pagamento
                </button>
              </div>
            </form>
          )}
        </section>

        {/* ── 2. Resultado ── */}
        {resultado || aguardandoApi ? (
          <section
            ref={painelResultado}
            aria-label="Resultado"
            className="mt-8 rounded-2xl border-2 border-fg bg-surface p-5 shadow-[6px_6px_0_0_var(--color-accent)] sm:p-6"
          >
            <ol className="flex flex-wrap items-center gap-x-1 gap-y-2" aria-label="Etapas">
              {etapas.map((et, i) => {
                const st = statusDe(et, i)
                return (
                  <li key={et.id} className="flex items-center gap-1">
                    {i > 0 && <span className="h-0.5 w-3 bg-fg/30 sm:w-5" aria-hidden="true" />}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-xs font-semibold transition-colors duration-300 ${
                        {
                          ocioso: 'border-fg/20 text-fg-subtle',
                          rodando: 'border-fg bg-accent-2 text-fg',
                          ok: 'border-fg bg-accent text-fg',
                          falha: 'border-err bg-err/15 text-err',
                          pulado: 'border-fg/15 text-fg-subtle line-through opacity-60',
                        }[st]
                      }`}
                      title={PADROES[et.padrao].nome}
                    >
                      <StatusIcone status={st} />
                      {et.nome}
                      <span className="sr-only">
                        {' '}
                        ({PADROES[et.padrao].nome}:{' '}
                        {{ ocioso: 'aguardando', rodando: 'em execução', ok: 'concluída', falha: 'falhou', pulado: 'não executada' }[st]})
                      </span>
                    </span>
                  </li>
                )
              })}
            </ol>

            <div className="mt-6 min-h-24" role="status" aria-live="polite">
              <AnimatePresence mode="wait">
                {terminou && resultado ? (
                  <motion.div
                    key={`fim-${execucao.n}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                    className="flex items-start gap-4"
                  >
                    <span
                      className={`flex size-12 shrink-0 items-center justify-center rounded-full border-2 ${
                        resultado.aprovado ? 'border-fg bg-accent' : 'border-err bg-err/15'
                      }`}
                      aria-hidden="true"
                    >
                      {resultado.aprovado ? <CircleCheck className="size-6" /> : <CircleX className="size-6 text-err" />}
                    </span>
                    <div>
                      <p className="text-2xl font-bold tracking-tight">
                        {resultado.aprovado ? 'Pagamento aprovado' : 'Pagamento recusado'}
                      </p>
                      <p className="mt-1 max-w-2xl leading-relaxed text-fg-muted">{explicar(resultado, execucao.metodo)}</p>
                    </div>
                  </motion.div>
                ) : (
                  <motion.p
                    key="rodando"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex items-center gap-2 text-lg font-semibold text-fg-muted"
                  >
                    <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                    Processando…
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-fg/10 pt-4">
              <p className="text-sm text-fg-subtle">
                {aviso ??
                  (execucao.noJava
                    ? `Executado no Java pela API local${javaVersao ? ` (Java ${javaVersao.split('+')[0]})` : ''}.`
                    : 'Executado no navegador, com a versão em TypeScript do código.')}
              </p>
              <button
                type="button"
                onClick={() => setLogAberto((v) => !v)}
                aria-expanded={logAberto}
                aria-controls="log-tecnico"
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border-2 border-fg/30 px-3 text-sm font-medium transition-colors hover:border-fg"
              >
                <Terminal className="size-4" aria-hidden="true" />
                {logAberto ? 'Esconder log técnico' : 'Ver log técnico'}
              </button>
            </div>

            {logAberto && (
              <div
                id="log-tecnico"
                ref={terminal}
                className="mt-4 max-h-80 overflow-y-auto rounded-xl border-2 border-fg bg-code p-4 font-mono text-[12.5px] leading-6"
              >
                {linhasVisiveis.map((l, i) => (
                  <div key={`${execucao.n}-${i}`} className="flex flex-col pb-1 sm:flex-row sm:gap-3 sm:pb-0">
                    <span
                      className="shrink-0 truncate text-[11px] leading-5 sm:w-40 sm:text-right sm:leading-6"
                      style={{ color: corPadrao(l.padrao) }}
                    >
                      {l.origem}
                    </span>
                    <span
                      className={`min-w-0 break-words ${
                        l.nivel === 'sucesso' ? 'text-[#86efac]' : l.nivel === 'erro' ? 'text-[#ff8a6e]' : 'text-[#e5e5e5]'
                      }`}
                    >
                      {l.mensagem}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
          <p className="mt-8 rounded-2xl border-2 border-dashed border-fg/30 p-6 text-center text-fg-subtle">
            O resultado aparece aqui assim que você escolher uma situação.
          </p>
        )}
      </div>
    </div>
  )
}

function StatusIcone({ status }: { status: Status }) {
  if (status === 'ok') return <CircleCheck className="size-3.5" aria-hidden="true" />
  if (status === 'falha') return <CircleX className="size-3.5" aria-hidden="true" />
  if (status === 'rodando') return <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
  return <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
}
