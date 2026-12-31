import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const bundle = await build({
  stdin: {
    contents: "export * from './src/lib/redacao-correcao'; export * from './src/lib/enem-format';",
    resolveDir: fileURLToPath(new URL('..', import.meta.url)),
  },
  bundle: true,
  target: 'node18',
  format: 'esm',
  write: false,
})
const { corrigirRedacao, ENEM_FORMATS } = await import(
  'data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64')
)

const tema = 'Desafios do saneamento básico no Brasil'
const paragraph = 'O acesso à água tratada e à coleta de esgoto é necessário para a saúde pública. No Brasil, a implantação das redes precisa alcançar bairros afastados e áreas rurais. Além disso, a manutenção periódica evita interrupções no serviço e reduz os riscos para as famílias.'
const coherent = [
  paragraph,
  'Embora a expansão do saneamento básico seja importante, a continuidade dos serviços exige planejamento. Por exemplo, acompanhar a qualidade da água permite identificar falhas antes que o abastecimento seja interrompido.',
  'Portanto, as prefeituras devem ampliar o atendimento por meio de obras planejadas, com prioridade para bairros sem rede, a fim de reduzir desigualdades no acesso ao saneamento.',
].join('\n\n')

assert.equal(corrigirRedacao('', tema).motivoAnulacao, 'branco')
assert.equal(corrigirRedacao('Uma linha.\n'.repeat(7), tema).motivoAnulacao, 'muito_curto')
assert.equal(corrigirRedacao('Uma linha.\n'.repeat(8), tema).anulado, false)
assert.equal(corrigirRedacao(coherent + '\nAssinado por: Pessoa Exemplo', tema).motivoAnulacao, 'identificacao')
assert.equal(corrigirRedacao(coherent.replace('No Brasil', 'Segundo Maria no Brasil'), tema).anulado, false)

const draft = corrigirRedacao(coherent.replaceAll('\n\n', ' '), tema)
assert.equal(draft.anulado, false, 'A quebra visual da linha deve contar no texto digitado')
for (const score of Object.values(draft.competencias)) assert.ok([0, 40, 80, 120, 160, 200].includes(score))
assert.equal(draft.total, Object.values(draft.competencias).reduce((sum, score) => sum + score, 0))
assert.equal(corrigirRedacao(coherent, tema).competencias.c5, 200)
assert.equal(corrigirRedacao([paragraph, 'A prefeitura registra os dados com frequência. As escolas consultam os relatórios.', paragraph].join('\n\n'), tema).competencias.c5, 0)

assert.equal(corrigirRedacao(paragraph.repeat(4), tema, [paragraph]).motivoAnulacao, 'muito_curto')
assert.equal(corrigirRedacao(coherent, 'Efeitos da ampliação das bibliotecas públicas', []).anulado, false)
assert.ok(corrigirRedacao(coherent, 'Efeitos da ampliação das bibliotecas públicas').competencias.c2 < 160)

assert.equal(ENEM_FORMATS.day1.minutes, 330)
assert.equal(ENEM_FORMATS.day2.minutes, 300)
assert.equal(ENEM_FORMATS.full.minutes, ENEM_FORMATS.day1.minutes + ENEM_FORMATS.day2.minutes)
for (const area of ['LC', 'CH', 'CN', 'MT']) assert.equal(ENEM_FORMATS[area].minutes, 150)

console.log('Rubrica de treino, contagem estimada, cópia, intervenção e tempos ENEM verificados.')
