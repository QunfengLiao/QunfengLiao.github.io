'use strict'

const one = (selector, context = document) => context.querySelector(selector)
const all = (selector, context = document) => [...context.querySelectorAll(selector)]
const svg = (name, css = '') => '<svg class="ic ' + css + '" aria-hidden="true"><use href="#ic-' + name + '"></use></svg>'

// 导航独立于客户端路由，页面内跳转也支持浏览器的前进和后退。
const mast = one('#mast')
const menu = one('#menu')
const sections = all('main > section')
const navLinks = all('#navigation a[href^="#"]')
function showMenu(open) {
  mast.classList.toggle('expanded', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.setAttribute('aria-label', open ? '关闭导航' : '打开导航')
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') !== 'true'))
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mast.classList.contains('expanded')) {
    showMenu(false)
    menu.focus()
  }
})
mast.addEventListener('focusout', event => {
  if (event.relatedTarget && !mast.contains(event.relatedTarget)) showMenu(false)
})
function markSection() {
  mast.classList.toggle('solid', window.scrollY > 25)
  const line = mast.offsetHeight + Math.min(180, window.innerHeight * .22)
  const active = sections.filter(section => section.getBoundingClientRect().top <= line).at(-1)
  const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 5
  const id = bottom ? 'faq' : active?.id || 'home'
  for (const link of navLinks) {
    if (link.hash === '#' + id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', markSection, { passive: true })
window.addEventListener('resize', () => {
  if (window.innerWidth > 930) showMenu(false)
  markSection()
})
markSection()

// 各段影片使用各自的时钟。视口和弹窗只会临时暂停，不改变用户的播放选择。
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const movie = one('#movie')
const stamp = n => '00:' + String(Math.floor(n)).padStart(2,'0')
function mediaController(video, button, label) {
  let enabled = !reduced.matches && !navigator.connection?.saveData
  let visible = false
  function state() {
    const running = !video.paused
    button.classList.toggle('active', running)
    button.setAttribute('aria-label', (running ? '暂停' : '播放') + label)
  }
  function sync() {
    if (!enabled || !visible || movie.open || document.hidden || video.closest('[hidden]')) {
      video.pause()
    } else if (video.paused) {
      video.muted = true
      video.play().catch(state)
    }
    state()
  }
  button.addEventListener('click', () => {
    enabled = !button.classList.contains('active')
    sync()
  })
  for (const key of ['play','pause','ended']) video.addEventListener(key,state)
  reduced.addEventListener('change', () => { if (reduced.matches) enabled = false; sync() })
  document.addEventListener('visibilitychange',sync)
  new IntersectionObserver(entries => {
    visible = entries.at(-1).isIntersecting
    sync()
  }).observe(video)
  state()
  return {sync, start: () => { enabled = true; sync() }}
}
const ribbonPlay = one('#ribbon-play')
ribbonPlay.addEventListener('click', () => {
  const playing = ribbonPlay.classList.toggle('active')
  ribbonPlay.setAttribute('aria-label', playing ? '暂停功能列表滚动' : '播放功能列表')
  one('.stripe').style.animationPlayState = playing ? 'running' : 'paused'
})
const ambient = mediaController(one('#consultation'),one('#hero-play'),'会诊背景')

// 只请求公开版本信息。只有正式发布的真实附件才显示下载入口。
const repo = 'https://github.com/QunfengLiao/file-encrypt'
const endpoint = 'https://api.github.com/repos/QunfengLiao/file-encrypt/releases?per_page=30'
const platforms = [
  ['Windows', '.exe', 'Windows 安装程序'],
  ['macOS', '.dmg', 'Mac 磁盘映像'],
  ['Linux', '.AppImage', 'Linux 桌面应用'],
  ['Android', '.apk', 'Android 安装包']
]
const agents = [ /windows|win32/i, /macintosh|macintel|mac os/i, /linux|x11/i, /android/i ]
const device = navigator.userAgentData?.platform || navigator.userAgent
let choice = /android/i.test(device) ? 3 : Math.max(0, agents.findIndex(pattern => pattern.test(device)))
const osButtons = all('[data-platform]')
const release = one('#release')
const checksums = one('#checksums')
let state = 'start'
// 固化核对过的正式版。GitHub 接口限流或离线时，仍保留这四个直接下载地址。
const initialRelease = {
  tag_name: 'v1.1.0',
  assets: [
    ['MediLink-1.1.0-win-x64.exe',115245702],
    ['MediLink-1.1.0-mac-arm64.dmg',135276136],
    ['MediLink-1.1.0-mac-x64.dmg',141864936],
    ['MediLink-1.1.0-linux-x86_64.AppImage',146798409],
    ['SHA256SUMS.txt',384]
  ].map(([name,size])=>({name,size,state:'uploaded',browser_download_url:repo+'/releases/download/v1.1.0/'+name}))
}
let versions = []
function packageTitle(asset) {
  const names = [
    [/win-x64\.exe$/i,'Windows x64'],
    [/mac-arm64\.dmg$/i,'Apple Silicon'],
    [/mac-x64\.dmg$/i,'Intel'],
    [/linux-x86_64\.AppImage$/i,'Linux x64']
  ]
  return names.find(([pattern])=>pattern.test(asset.name))?.[1] || asset.name
}
function binaries(version) {
  return (version.assets || []).filter(asset => {
    if (asset.state !== 'uploaded' || !asset.name.toLowerCase().endsWith(platforms[choice][1].toLowerCase())) return false
    if (!asset.browser_download_url?.startsWith(repo + '/releases/download/')) return false
    const url = new URL(asset.browser_download_url)
    return url.origin === 'https://github.com' && url.pathname.startsWith('/QunfengLiao/file-encrypt/releases/download/')
  })
}
// 安装包和校验文件直接下载，不跳转到版本介绍页。
function downloadAsset(asset) {
  const link = document.createElement('a')
  link.href = asset.browser_download_url
  link.download = asset.name
  link.rel = 'noreferrer'
  link.click()
}
function paintRelease() {
  const [os, ext, description] = platforms[choice]
  const platformBar = one('.platforms')
  platformBar.style.setProperty('--choice', choice)
  platformBar.style.setProperty('--col', choice % 2)
  platformBar.style.setProperty('--row', Math.floor(choice / 2))
  osButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === choice)))
  const title = os + ' 客户端'
  const version = versions.find(item => binaries(item).length) || (binaries(initialRelease).length ? initialRelease : null)
  const status = '暂未发布'
  let info = choice === 3 ? '暂无 Android 安装包。' : description + '（' + ext + '）尚未发布。'
  if (version) info = version.tag_name + ' 正式版 · ' + ext
  const checksum = version?.assets.find(asset=>asset.name === 'SHA256SUMS.txt' &&
    asset.state === 'uploaded' && asset.browser_download_url === repo + '/releases/download/' + version.tag_name + '/SHA256SUMS.txt')
  checksums.hidden = !checksum
  checksums.onclick = checksum ? () => downloadAsset(checksum) : null
  release.innerHTML = '<div class="release-row"><p><strong></strong><small></small></p><div class="binaries"></div></div>'
  one('strong', release).textContent = title
  const detail = one('small', release)
  detail.textContent = info
  if (!version) {
    const demoLink = document.createElement('a')
    demoLink.href = '#demo'
    demoLink.textContent = '体验转诊演示'
    detail.append(' ', demoLink)
  }
  const container = one('.binaries', release)
  if (version) {
    const assets = binaries(version)
    assets.forEach(asset => {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'action'
      button.textContent = '下载 ' + packageTitle(asset) + ' · ' + (asset.size / 1000000).toFixed(1) + ' MB'
      button.title = asset.name
      button.onclick = () => downloadAsset(asset)
      container.append(button)
    })
  } else {
    container.innerHTML = '<span class="chip">' + status + '</span>'
  }
}
async function getReleases() {
  if (state === 'loading') return
  state = 'loading'
  paintRelease()
  const cancel = new AbortController()
  const timeout = setTimeout(() => cancel.abort(), 7500)
  try {
    const response = await fetch(endpoint, { credentials:'omit', referrerPolicy:'no-referrer', signal:cancel.signal })
    if (!response.ok) throw Error(String(response.status))
    const list = await response.json()
    versions = list.filter(item => !item.draft && !item.prerelease && item.tag_name && Array.isArray(item.assets))
    state = 'loaded'
  } catch {
    state = 'error'
  } finally {
    clearTimeout(timeout)
    paintRelease()
  }
}
osButtons.forEach((button, index) => button.addEventListener('click', () => {
  choice = index
  if (state === 'start') getReleases()
  else paintRelease()
}))
paintRelease()
const onDownload = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return
  onDownload.disconnect()
  if (state === 'start') getReleases()
}, { rootMargin: '300px' })
onDownload.observe(one('#download'))

