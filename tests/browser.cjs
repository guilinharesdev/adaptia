const assert = require('node:assert/strict')
// Node 22+ fornece WebSocket. O fallback atende instalações com Undici disponível.
const WebSocket = globalThis.WebSocket ?? require('undici').WebSocket
const base = process.argv[2]
const debugging = process.argv[3]
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms))

async function until(check) {
  for (let i = 0; i < 150; i++) {
    const result = await check()
    if (result) return result
    await delay(100)
  }
  throw new Error('Tempo esgotado: ' + check.toString())
}
async function main() {
  const wsUrl = await until(async () => {
    try {
      const targets = await fetch(debugging + '/json/list').then(res => res.json())
      return targets.find(target => target.type === 'page')?.webSocketDebuggerUrl
    } catch { return null }
  })
  const ws = new WebSocket(wsUrl)
  const pending = new Map()
  let id = 0
  ws.addEventListener('message', event => {
    const response = JSON.parse(event.data)
    const callback = pending.get(response.id)
    if (callback) {
      pending.delete(response.id)
      if (response.error) callback.reject(new Error(JSON.stringify(response.error)))
      else callback.resolve(response.result)
    }
  })
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  const call = (method, params) => new Promise((resolve, reject) => {
    const requestId = ++id
    pending.set(requestId, { resolve, reject })
    ws.send(JSON.stringify({ id: requestId, method, params }))
  })
  const run = async expression => {
    const result = await call('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails))
    return result.result.value
  }
  const wait = async expression => {
    try {
      return await until(() => run(expression))
    } catch (error) {
      throw new Error(`Falha ao verificar ${expression}`, { cause: error })
    }
  }
  const go = pathname => call('Page.navigate', { url: base + pathname })
  const onPage = pathname => wait(`location.pathname === ${JSON.stringify(pathname)} && !!document.querySelector('button')`)
  const click = selector => run(`document.querySelector(${JSON.stringify(selector)}).click()`)
  const field = (selector, value) => run(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)})
    const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
    Object.getOwnPropertyDescriptor(prototype, 'value').set.call(input, ${JSON.stringify(value)})
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })()`)
  const alert = text => wait(`document.querySelector('[role=alert]')?.textContent.includes(${JSON.stringify(text)})`)
  const enabled = selector => wait(`document.querySelector(${JSON.stringify(selector)})?.disabled === false`)
  const email = 'etapa2@example.invalid'
  const password = 'SenhaDeTeste123'
  const fillLogin = async (value, remember = false) => {
    await enabled('button[type=submit]')
    await field('#email-login', email)
    await field('#password-login', value)
    if (remember) await click('input[name=remember]')
    await click('button[type=submit]')
  }
  const button = text => `Array.from(document.querySelectorAll('button')).find(button => button.textContent.trim().includes(${JSON.stringify(text)}) && !button.disabled)`
  const clickButton = async text => {
    const match = button(text)
    await wait(`Boolean(${match})`)
    await run(`${match}.click()`)
  }
  const options = "Array.from(document.querySelectorAll('button.w-full.text-left.items-start'))"
  const answerMockBlock = (count, endLabel) => run(`(async () => {
    const paint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    for (let index = 0; index < ${count}; index++) {
      const choice = ${options}[0]
      const numeric = document.querySelector('#sat-numeric-answer')
      if (numeric) {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(numeric, '1')
        numeric.dispatchEvent(new Event('input', { bubbles: true }))
      } else {
        if (!choice) throw new Error('Questão ausente no item ' + (index + 1))
        choice.click()
      }
      await paint()
      const label = index === ${count} - 1 ? ${JSON.stringify(endLabel)} : 'Próxima'
      const next = Array.from(document.querySelectorAll('button'))
        .find(button => button.textContent.trim() === label && !button.disabled)
      if (!next) throw new Error('Navegação ausente no item ' + (index + 1) + ' para ' + label)
      next.click()
      await paint()
    }
  })()`)
  const chooseEdition = edition => run(`(() => {
    const select = Array.from(document.querySelectorAll('select'))
      .find(element => element.getClientRects().length && element.options[0].text === 'Simulado 1')
    select.value = ${JSON.stringify(String(edition))}
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })()`)
  const sessionCookie = async () => {
    const { cookies } = await call('Network.getCookies', { urls: [base + '/api/me'] })
    return cookies.find(cookie => cookie.name === 'adaptia_session')
  }
  const loadState = async (token) => fetch(base + '/api/state', { headers: { Cookie: 'adaptia_session=' + token } }).then(res => res.json())
  const network = (offline, latency = 0) => call('Network.emulateNetworkConditions', {
    offline, latency, downloadThroughput: -1, uploadThroughput: -1,
  })
  try {
    await call('Page.addScriptToEvaluateOnNewDocument', {
      source: 'let seed = 42; Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)',
    })
    await call('Network.enable', {})
    const blockedFonts = ['*fonts.googleapis.com*', '*fonts.gstatic.com*']
    await call('Network.setBlockedURLs', { urls: blockedFonts })
    await go('/estudar')
    await onPage('/login')
    await enabled('#email-login')
    await wait("document.title.startsWith('NEON') && document.querySelector('img[alt=NEON]')?.naturalWidth > 0")
    await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false })
    await wait("innerWidth === 390 && getComputedStyle(document.querySelector('.auth-journey')).display === 'none'")
    assert.equal(await run('document.documentElement.scrollWidth'), 390)
    await clickButton('Cadastrar')
    await onPage('/register')
    await enabled('#email-register')
    await clickButton('Entrar')
    await onPage('/login')
    await enabled('#email-login')
    await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
    await wait("innerWidth === 1440 && getComputedStyle(document.querySelector('.auth-journey')).display === 'flex'")
    assert.equal(await run("document.querySelector('.auth-panel').querySelectorAll('canvas').length"), 0)
    if (process.env.ADAPTIA_AUTH_SCREENSHOT) {
      const screenshot = await call('Page.captureScreenshot', { format: 'png' })
      require('node:fs').writeFileSync(process.env.ADAPTIA_AUTH_SCREENSHOT, Buffer.from(screenshot.data, 'base64'))
    }
    await call('Emulation.clearDeviceMetricsOverride', {})
    const account = await fetch(base + '/api/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'X-AdaptIA-Request': '1' },
      body: JSON.stringify({ name: 'Conta de estudo', email, password }),
    })
    assert.equal(account.status, 200)

    await fillLogin('SenhaErrada')
    await alert('E-mail ou senha incorretos')
    assert.equal(await run("localStorage.getItem('adaptia_token') || sessionStorage.getItem('adaptia_token')"), null)
    await network(true)
    try {
      await fillLogin(password)
      await alert('Não foi possível conectar ao servidor')
      assert.equal(await run("location.pathname"), '/login')
    } finally {
      await network(false)
    }

    await clickButton('Experimentar demonstração')
    await onPage('/estudar')
    await wait("document.body.textContent.includes('Demonstração')")
    await call('Page.reload', {})
    await onPage('/login')
    await fillLogin(password, true)
    await onPage('/estudar')
    const cookie = await sessionCookie()
    assert.ok(cookie?.httpOnly && !cookie.session)
    assert.equal(await run("localStorage.getItem('adaptia_token')"), null)
    const token = cookie.value
    assert.deepEqual((await loadState(token)).studySessions, [])
    await network(false, 1500)
    try {
      await go('/desempenho')
      await wait("document.body?.textContent.includes('Carregando...')")
    } finally {
      await network(false)
    }
    await onPage('/desempenho')
    await clickButton('Histórico')
    await wait("document.body.textContent.includes('Nenhuma sessão registrada neste período.')")
    await go('/estudar')
    await onPage('/estudar')
    await clickButton('Iniciar Sessão de 10 Questões')
    await onPage('/quiz')
    for (let i = 0; i < 10; i++) {
      await wait(`${options}.length > 0`)
      if (i === 0) await new Promise(resolve => setTimeout(resolve, 2100))
      await run(`${options}[${i} % ${options}.length].click()`)
      if (i < 9) await clickButton('Próxima')
    }
    await call('Network.setBlockedURLs', { urls: [...blockedFonts, base + '/api/study-sessions'] })
    let answerKey
    try {
      await clickButton('Concluir sessão')
      await alert('Não foi possível conectar ao servidor')
      answerKey = await run("Array.from(document.querySelectorAll('span')).filter(span => span.textContent.trim() === 'Gabarito:').map(span => span.nextElementSibling.textContent)")
      assert.deepEqual((await loadState(token)).studySessions, [])
      const timeOrigin = await run('performance.timeOrigin')
      await call('Page.reload', {})
      await wait(`performance.timeOrigin !== ${timeOrigin} && Boolean(document.querySelector('main h1'))`)
      assert.deepEqual((await loadState(token)).studySessions, [])
    } finally {
      await call('Network.setBlockedURLs', { urls: blockedFonts })
    }
    const saved = await until(async () => {
      await run("window.dispatchEvent(new Event('online'))")
      return (await loadState(token)).studySessions[0]
    })
    assert.equal(saved.type, 'ESTUDO')
    assert.equal(saved.answers.length, 10)
    assert.equal(new Set(saved.answers.map(answer => answer.questionId)).size, 10)
    assert.ok(saved.answers[0].responseSeconds >= 2)
    const wrongIndex = saved.answers.findIndex(answer => !answer.correct)
    assert.ok(wrongIndex >= 0, 'O teste precisa de ao menos um erro')
    const wrong = saved.answers[wrongIndex]
    const correctText = answerKey[wrongIndex]
    await go('/desempenho')
    await onPage('/desempenho')
    await clickButton('Histórico')
    await wait("document.body.textContent.includes('Histórico de sessões') && document.body.textContent.includes('/10 acertos')")
    await clickButton('Por tópico')
    await wait("Boolean(Array.from(document.querySelectorAll('summary')).find(el => el.textContent === 'Estimativas de aprendizado'))")
    await run("Array.from(document.querySelectorAll('summary')).find(el => el.textContent === 'Estimativas de aprendizado').click()")
    await wait("document.querySelector('details[open]')?.textContent.includes('Faixa de proficiência')")
    await go('/ranking')
    await onPage('/ranking')
    await wait(`Boolean(document.querySelector('select option')) &&
      document.body.textContent.includes('Temporadas NEON')`)
    await wait(`Boolean(document.querySelector('[aria-label="Missão da temporada"]'))`)
    await wait(`document.querySelectorAll('[aria-label="Capítulos da missão"] li').length >= 2`)
    const seasonLayout = `(() => {
      const standings = document.querySelector('[aria-labelledby="season-standing-title"]').getBoundingClientRect()
      const mission = document.querySelector('[aria-label="Missão da temporada"]').getBoundingClientRect()
      return { standingsTop: standings.top, standingsLeft: standings.left,
        missionTop: mission.top, missionLeft: mission.left }
    })()`
    await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false })
    await wait(`${seasonLayout}.standingsTop < ${seasonLayout}.missionTop`)
    await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
    await wait(`Math.abs(${seasonLayout}.standingsTop - ${seasonLayout}.missionTop) < 2 &&
      ${seasonLayout}.standingsLeft < ${seasonLayout}.missionLeft`)
    await call('Emulation.clearDeviceMetricsOverride', {})
    await clickButton('Ranking por XP')
    await wait("document.body.textContent.includes('Classificação por XP')")
    await clickButton('Esta semana')
    await wait(`${button('Esta semana')}?.getAttribute('aria-pressed') === 'true' &&
      document.body.textContent.includes('Seu XP nos últimos 7 dias')`)
    await clickButton('Este mês')
    await wait(`${button('Este mês')}?.getAttribute('aria-pressed') === 'true' &&
      document.body.textContent.includes('Seu XP nos últimos 7 dias')`)
    await go('/dashboard')
    await onPage('/dashboard')
    await wait("document.body.textContent.includes('/10 acertos')")
    await wait("document.body.textContent.includes('10 de 10 questões respondidas')")
    await go('/revisao')
    await onPage('/revisao')
    const reviewText = 'Questão ' + wrong.questionId
    const reviewRow = `Array.from(document.querySelectorAll('span')).find(span => span.textContent === ${JSON.stringify(reviewText)})`
    await wait(`Boolean(${reviewRow})`)
    await run(`(() => {
      const select = document.querySelector('section[aria-label="Filtros da fila de revisão"] select');
      select.value = ${JSON.stringify(wrong.subject)};
      select.dispatchEvent(new Event('change', { bubbles: true }));
    })()`)
    await wait(`Boolean(${reviewRow})`)
    await run(`${reviewRow}.closest('label')?.querySelector('button')?.click()`)
    if (await run("location.pathname === '/revisao'")) {
      await run(`(() => {
        let row = ${reviewRow}
        while (row && !Array.from(row.querySelectorAll('button')).some(button => button.textContent.trim() === 'Revisar')) row = row.parentElement
        Array.from(row.querySelectorAll('button')).find(button => button.textContent.trim() === 'Revisar').click()
      })()`)
    }
    await onPage('/quiz')
    const choice = `${options}.find(button => button.lastElementChild?.textContent === ${JSON.stringify(correctText)})`
    await wait(`Boolean(${choice})`)
    await run(`${choice}.click()`)
    await clickButton('Concluir sessão')
    await clickButton('Ver Desempenho')
    const latest = (await loadState(token)).studySessions
    assert.equal(latest.length, 2)
    assert.equal(latest[0].type, 'REVISÃO')
    assert.equal(latest[0].answers[0].questionId, wrong.questionId)
    assert.equal(latest[0].answers[0].correct, true)
    await go('/revisao')
    await onPage('/revisao')
    await wait("document.body.textContent.includes('Hora de revisar')")
    assert.equal(await run(`Boolean(${reviewRow})`), false)
    await run("localStorage.setItem('theme', 'dark')")
    await call('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
    await call('Page.reload', {})
    await wait("Boolean(document.querySelector('main h1'))")
    for (const [section, heading] of [
      ['/dashboard', 'Olá,'], ['/estudar', 'O que vamos estudar'], ['/revisao', 'Hora de revisar'],
      ['/desempenho', 'Seu desempenho'], ['/simulados', 'Simulados'],
      ['/ranking', 'Ranking'], ['/perfil', 'Seu perfil'],
    ]) {
      await run(`document.querySelector('nav[aria-label="Menu principal"] a[href="${section}"]').click()`)
      await onPage(section)
      await wait(`document.querySelector('main h1')?.textContent.includes(${JSON.stringify(heading)})`)
      assert.equal(await run("document.documentElement.classList.contains('dark')"), false)
      assert.equal(await run("getComputedStyle(document.documentElement).colorScheme"), 'light')
      assert.equal(await run("Boolean(document.querySelector('button[aria-label=\"Modo escuro\"]'))"), false)
      if (section === '/estudar') {
        assert.equal(await run("getComputedStyle(document.querySelector('.mode-card[aria-pressed=false]')).backgroundColor"), 'rgb(255, 255, 255)')
        assert.notEqual(await run("getComputedStyle(document.querySelector('.mode-card[aria-pressed=false] svg').parentElement).backgroundColor"), 'rgba(0, 0, 0, 0)')
      }
    }
    await call('Emulation.setEmulatedMedia', { features: [] })
    await click('button[aria-label="Menu do usuário"]')
    await clickButton('Sair')
    await onPage('/login')
    await until(async () => (await fetch(base + '/api/me', { headers: { Cookie: 'adaptia_session=' + token } })).status === 401)
    assert.equal(await sessionCookie(), undefined)
    await go('/dashboard')
    await onPage('/login')

    await go('/register')
    await enabled('#email-register')
    await field('#email-register', email)
    await field('#password-register', password)
    await field('input[name=confirmPassword]', password)
    await field('input[name=name]', 'Nova conta')
    await click('input[name=terms]')
    await click('button[type=submit]')
    await alert('já está cadastrado')
    await enabled('button[type=submit]')
    await field('#email-register', 'cadastro-novo@example.invalid')
    await click('button[type=submit]')
    await onPage('/dashboard')
    assert.ok((await sessionCookie())?.session)
    await go('/admin')
    await onPage('/admin')
    await wait("document.querySelector('main h1')?.textContent === 'Acesso restrito'")
    console.log('Chrome: autenticação, demonstração, carregamento, histórico vazio, falha da API, estudo, revisão e logout passaram.')

    const chooseEnemFormat = format => run(`(() => {
      const select = document.querySelector('select:has(option[value="day1"])')
      select.value = ${JSON.stringify(format)}
      select.dispatchEvent(new Event('change', { bubbles: true }))
    })()`)
    const examToken = (await sessionCookie()).value
    await go('/simulados')
    await onPage('/simulados')
    await wait(`Boolean(${button('Iniciar Dia 1')})`)
    await clickButton('Iniciar Dia 1')
    await wait("document.body.textContent.includes('0/90 respondidas')")
    assert.ok(await run(`Boolean(${button('Ir para Redação')})`))
    await go('/simulados')
    await wait(`Boolean(${button('Continuar ENEM')})`)
    await chooseEnemFormat('day2')
    await clickButton('Iniciar Dia 2')
    await wait("document.body.textContent.includes('0/90 respondidas')")
    assert.ok(!(await run(`Boolean(${button('Ir para Redação')})`)))
    await go('/simulados')
    await wait(`Boolean(${button('Continuar ENEM')})`)
    await chooseEnemFormat('MT')
    await clickButton('Iniciar Matemática')
    await wait("document.body.textContent.includes('0/45 respondidas')")
    await answerMockBlock(45, 'Concluir sessão')
    await clickButton('Ver Desempenho')
    await onPage('/desempenho')
    const mathMock = (await loadState(examToken)).studySessions.find(session => session.enemFormat === 'MT')
    assert.equal(mathMock.answers.length, 45)
    assert.ok(mathMock.answers.every(answer => answer.questionId.split('-')[1] === 'MT'))
    await go('/simulados')
    await wait(`Boolean(${button('Continuar ENEM')})`)
    await chooseEnemFormat('full')
    await wait(`Boolean(${button('Iniciar ENEM Completo')})`)
    await call('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false })
    await wait(`innerWidth === 390 && ${button('Iniciar ENEM Completo')}.getBoundingClientRect().bottom < innerHeight`)
    assert.equal(await run('document.documentElement.scrollWidth'), await run('document.documentElement.clientWidth'))
    await call('Emulation.clearDeviceMetricsOverride', {})
    await clickButton('Iniciar ENEM Completo')
    await wait(`${options}.length > 0`)
    assert.match(await run("document.querySelector('span.font-mono').textContent"), /^(630:00|629:\d\d)$/)
    const firstEnem = await run("document.querySelector('.quiz-card h2').textContent")
    await run(`${options}[0].click()`)
    await clickButton('Próxima')
    const resumedEnem = await run("document.querySelector('.quiz-card h2').textContent")
    await go('/simulados')
    await onPage('/simulados')
    await wait(`Boolean(${button('Iniciar Dia 1')})`)
    await chooseEnemFormat('full')
    await clickButton('Continuar ENEM')
    await wait(`document.querySelector('.quiz-card h2')?.textContent === ${JSON.stringify(resumedEnem)}`)
    await go('/simulados')
    await onPage('/simulados')
    await wait(`Boolean(${button('Iniciar Dia 1')})`)
    await chooseEnemFormat('full')
    await wait(`Boolean(${button('Iniciar ENEM Completo')})`)
    await chooseEdition(1)
    await run('window.confirm = () => true')
    await clickButton('Iniciar ENEM Completo')
    await wait(`${options}.length > 0`)
    assert.notEqual(await run("document.querySelector('.quiz-card h2').textContent"), firstEnem)
    await answerMockBlock(180, 'Concluir sessão')
    await wait("Boolean(document.querySelector('textarea'))")
    const essay = [
      'O acesso à água tratada é necessário para a saúde pública.',
      'No Brasil, as condições de saneamento variam entre municípios.',
      'A coleta de esgoto ajuda a proteger rios e reservatórios.',
      'Bairros afastados precisam receber investimentos regulares.',
      'As prefeituras podem acompanhar os resultados das obras.',
      'Moradores também devem ter acesso aos dados de atendimento.',
      'Por fim, políticas de saneamento devem priorizar áreas vulneráveis.',
    ].join('\n')
    await field('textarea', essay)
    await clickButton('Entregar prova')
    await until(async () => {
      const response = await fetch(base + '/api/essays', { headers: { Cookie: 'adaptia_session=' + examToken } })
      return response.ok && (await response.json()).essays.some(entry => entry.result.texto === essay)
    })
    await clickButton('Ver Desempenho')
    await onPage('/desempenho')
    const enem = (await loadState(examToken)).studySessions.find(session => session.enemFormat === 'full')
    assert.equal(new Set(enem.answers.map(answer => answer.questionId)).size, 180)
    for (const area of ['LC', 'CH', 'CN', 'MT']) {
      assert.equal(enem.answers.filter(answer => answer.questionId.split('-')[1] === area).length, 45)
      assert.equal(typeof enem.sectionScores[area], 'number')
    }

    await go('/simulados')
    await onPage('/simulados')
    await clickButton('SAT Digital')
    await clickButton('Iniciar SAT Completo')
    await wait(`${options}.length > 0`)
    const satQuestion = `[document.querySelector('.quiz-card h2').textContent, ...${options}.map(option => option.textContent)]`
    const firstSat = await run(satQuestion)
    await go('/simulados')
    await onPage('/simulados')
    await clickButton('SAT Digital')
    await wait(`Boolean(${button('Iniciar SAT Completo')})`)
    await chooseEdition(1)
    await run('window.confirm = () => true')
    await clickButton('Iniciar SAT Completo')
    await wait(`${options}.length > 0`)
    assert.notDeepEqual(await run(satQuestion), firstSat)
    await answerMockBlock(27, 'Concluir módulo')
    assert.match(await run("document.querySelector('span.font-mono').textContent"), /^(32:00|31:\d\d)$/)
    const moduleTwo = await run(satQuestion)
    const timeOrigin = await run('performance.timeOrigin')
    await call('Page.reload', {})
    await wait(`performance.timeOrigin !== ${timeOrigin} && ${options}.length > 0`)
    assert.deepEqual(await run(satQuestion), moduleTwo)
    await run(`(() => {
      const interval = window.setInterval.bind(window)
      window.setInterval = (callback, delay, ...args) => interval(
        callback, document.querySelector('main h1')?.textContent === 'Intervalo do Simulado' ? 4 : delay, ...args,
      )
    })()`)
    await answerMockBlock(27, 'Concluir módulo')
    await wait("document.body.textContent.includes('Intervalo do Simulado')")
    await clickButton('Iniciar Matemática - Módulo 1')
    await answerMockBlock(22, 'Concluir módulo')
    await answerMockBlock(22, 'Concluir sessão')
    await clickButton('Ver Desempenho')
    const sat = (await loadState(examToken)).studySessions.find(session => session.type === 'SAT')
    assert.equal(new Set(sat.answers.map(answer => answer.questionId)).size, 98)
    assert.equal(sat.answers.filter(answer => answer.questionId.split('-')[1] === 'RW').length, 54)
    assert.equal(sat.answers.filter(answer => answer.questionId.split('-')[1] === 'MA').length, 44)
    await go('/simulados')
    await onPage('/simulados')
    await clickButton('Histórico')
    await wait("Array.from(document.querySelectorAll('main summary')).some(row => row.textContent.includes('Simulado SAT'))")
    await run("Array.from(document.querySelectorAll('main summary')).find(row => row.textContent.includes('Simulado SAT')).click()")
    await wait("document.querySelector('main details[open]')?.textContent.includes('/98 acertos')")
    console.log('Chrome: edições, cronômetros, quatro áreas do ENEM, quatro módulos do SAT e resultados persistidos.')
  } finally {
    ws.close()
  }
}

main().catch(error => { console.error(error); process.exitCode = 1 })
