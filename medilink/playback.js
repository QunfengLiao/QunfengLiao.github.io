'use strict'

// 各工作台共用播放器与章节。每台只读写自己的视频时钟，手动练习不参与计时。
const tracks = {
  referral: {
    src:'walkthrough', destination:'#demo', name:'转诊操作演示', heading:'转诊流程',
    caption:'输入同一个病历编号，为什么只有一位医生能打开？',
    steps:['选择病历资料','设置调阅条件','生成病历编号','接诊医生调阅','切换身份验证']
  },
  fame: {
    src:'fame', destination:'#fame', name:'FAME 文件共享演示', heading:'文件共享',
    caption:'同一份会诊安排，换个接收条件，谁能收到？',
    steps:['选择普通文件','设置接收范围','加密并共享','接收的共享','本机解密下载']
  },
  kpabe: {
    src:'kpabe', destination:'#kpabe', name:'KP-ABE 患者授权演示', heading:'患者授权',
    caption:'林女士授权后，赵医生能看到哪两家医院的报告？',
    steps:['加密归档病历','医生申请调阅','患者签署授权','跨院筛选报告','撤销后再调阅']
  }
}
const film = one('#film')
const timeline = one('#film-timeline')
const shortChapters = timeline.innerHTML
const captions = [
  '一场会诊，从一张影像开始。把影像与病历整理在同一个病例资料库。',
  '给这份资料，设定访问条件。按医院、科室或职称组合条件，加密共享。',
  '身在两家医院，共读一份报告。符合条件的医生，用自己的属性密钥解密查看。'
]
// 三个角色的预览各自指向短片中可接手的场景。
const archiveViews = [
  {label:'归档病历',scene:'archive',icon:'FileHeart',title:'心脏超声 · 第 1 版',info:'市中心医院',status:'待归档'},
  {label:'授权调阅',scene:'filter',icon:'FileCheck2',title:'林女士',info:'范围授权',status:'已签署'},
  {label:'患者授权',scene:'approve',icon:'Fingerprint',title:'赵医生申请调阅',info:'心血管内科',status:'待确认'}
]
function current(el,active) {
  if (active) el.setAttribute('aria-current','true')
  else el.removeAttribute('aria-current')
}
function createPlayer(space) {
  const section = space.closest('section')
  const intro = section.id === 'tour'
  const template = one('#player-template').content.cloneNode(true)
  if (!intro) {
    for (const control of all('[id]',template)) control.id = section.id+'-'+control.id
    one('video',template).preload = 'none'
  }
  space.append(template)
  const find = key=>one(key,space)
  const video = find('video')
  const seek = find('.seek')
  const launch = find('.screen-media')
  const tabs = all('[data-view]',space)
  const panes = all('[data-pane]',space)
  const cuts = all('.cut',space)
  const handoff = find('.chapters a')
  const control = mediaController(video,find('.playback'),'操作演示')
  const walk = one('.walk',section)
  const cinema = one('.demo-cinema',section)
  const mode = one('.demo-heading button',section)
  const originals = panes.slice(1).map((view,i)=>({tab:tabs[i+1].innerHTML,content:view.innerHTML}))
  const identity = find('.demo-identity')
  let activePane = 0
  let track
  function archiveScene() {
    if (!activePane) return kpabeSceneAt(video.currentTime)
    return kpabeScenes.find(([id])=>id===archiveViews[activePane-1].scene)
  }
  function syncIdentity() {
    const name = track===tracks.kpabe ? archiveScene()[2] : '赵医生'
    if (identity.lastChild.nodeValue===name) return
    identity.lastChild.nodeValue = name
    find('.demo-identity i').textContent = name[0]
    const patient = name==='林女士'
    find('.desk-hospital b').textContent = patient?'个人空间':name==='吴医生'?'市中心医院':'市第一人民医院'
    find('.desk-hospital small').textContent = patient?'患者账号':'心血管内科'
    find('.desk-hospital use').setAttribute('href',patient?'#ic-UserRound':'#ic-Hospital')
  }
  function position() {
    const time = video.currentTime
    syncIdentity()
    const idx = Math.min(track.steps.length-1,Math.floor(time/5))
    cuts.forEach((item,i)=>{
      current(item,i===idx)
      item.parentNode.style.setProperty('--progress',Math.max(0,Math.min(1,time/5-i)))
    })
    seek.value = time
    seek.style.setProperty('--pct',time*4+'%')
    seek.setAttribute('aria-valuetext',stamp(time)+' '+track.steps[idx])
    find('.elapsed').textContent = stamp(time)
  }
  function pane(n) {
    activePane = n
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===n)))
    panes.forEach((view,i)=>view.hidden = i!==n)
    find('.desk-title').textContent = tabs[n].textContent.trim()
    syncIdentity()
    control.sync()
    space.dispatchEvent(new Event('stagechange'))
  }
  function select(kind,start=false) {
    track = tracks[kind]
    space.dataset.track = kind
    const archive = kind==='kpabe'
    find('.showcase').setAttribute('aria-label',track.name+'，使用虚构资料')
    find('.chapters h3').textContent = track.heading
    handoff.firstChild.nodeValue = intro ? '体验'+(kind==='referral'?'转诊演示':track.heading)+' ' : '接手这一步 '
    handoff.setAttribute('href',track.destination)
    launch.setAttribute('aria-label','放大观看'+track.name)
    cuts.forEach((cut,i)=>cut.lastChild.nodeValue=track.steps[i])
    find('.desk-label').textContent = archive?'角色预览':'工作空间'
    archiveViews.forEach(({label,scene,icon,title,info,status},i)=>{
      const tab = tabs[i+1]
      tab.innerHTML = archive ? svg(icon)+'<span data-short="'+label+'">'+label+'</span>' : originals[i].tab
      tab.setAttribute('aria-label',tab.textContent.trim())
      panes[i+1].innerHTML = archive
        ? '<div class="sample-title"><b>'+label+'</b><a href="#kpabe" data-scene="'+scene+'">亲自操作</a></div>'+
          '<div class="sample-row">'+svg(icon)+'<strong>'+title+'</strong><span>'+info+'</span><small>'+status+'</small></div>'
        : originals[i].content
    })
    if (kind==='fame') {
      panes[1].innerHTML = '<div class="sample-title"><b>普通文件</b><a href="#fame">选择文件演示</a></div>'+
        ['会诊安排.txt','排班说明.txt','培训通知.txt'].map(name=>
          '<div class="sample-row">'+svg('FileText')+'<strong>'+name+'</strong><span>文本文件</span><small>1 KB</small></div>').join('')
    }
    if (intro) {
      one('#tour-caption').textContent = track.caption
      one('#try-tour').setAttribute('href',track.destination)
      all('[data-film]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.film===kind)))
    }
    video.poster = 'assets/'+track.src+'.jpg'
    const src = 'assets/'+track.src+'.mp4'
    if (video.getAttribute('src')!==src) video.src = src
    if (start) {
      pane(0)
      video.currentTime=0
      control.start()
    }
    position()
  }
  function practice(active,resume=false,scene='') {
    if (intro) return
    cinema.hidden = active
    walk.hidden = !active
    mode.setAttribute('aria-expanded',String(active))
    mode.innerHTML = active ? svg('Play','filled')+'返回演示' : svg('MousePointer2')+'亲自操作'
    section.classList.toggle('is-practice',active)
    if (active) {
      control.sync()
      let detail = resume ? Math.min(4,Math.floor(video.currentTime/5)) : 0
      if (track===tracks.kpabe) {
        detail = scene || 'archive'
        if (resume) detail = activePane ? archiveScene()[0] : kpabeHandoffAt(video.currentTime)
      }
      section.dispatchEvent(new CustomEvent('practice',{detail}))
    } else {
      pane(0)
      control.start()
    }
    // 模式切换改变了滚动区域高度，重新定位到当前标题并保留键盘入口。
    mode.focus({preventScroll:true})
    section.scrollIntoView({block:'start',behavior:'instant'})
  }
  const player = {space,section,video,control,position,select,practice,get track(){return track}}
  mode?.addEventListener('click',()=>practice(walk.hidden))
  tabs.forEach((button,i)=>button.addEventListener('click',()=>pane(i)))
  cuts.forEach((button,i)=>button.addEventListener('click',()=>{
    pane(0)
    video.currentTime = i*5
    position()
    control.start()
  }))
  video.addEventListener('timeupdate',position)
  seek.addEventListener('input',()=>{
    video.currentTime = Math.min(24.96,Number(seek.value))
    position()
  })
  launch.addEventListener('click',()=>showFilm(player))
  select(space.dataset.track)
  return player
}
const players = all('.scroll-space').map(createPlayer)
const overview = players.find(p=>p.section.id==='tour')
all('[data-film]').forEach(button=>button.addEventListener('click',()=>overview.select(button.dataset.film,true)))
// 章节和角色预览进入对应的可操作状态。普通体验入口从头开始。
document.addEventListener('click',event=>{
  const link = event.target.closest('.chapters a,.sample-title a,#try-tour')
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const dest = players.find(p=>'#'+p.section.id===link.hash)
  if (!dest || dest===overview) return
  event.preventDefault()
  if (location.hash!==link.hash) history.pushState(null,'',link.hash)
  const resume = link.closest('.chapters') && dest.section.contains(link)
  dest.practice(true,resume,link.dataset.scene)
})

// 弹窗沿用发起它的那台工作台的片源、进度和章节，关闭时只回写到该工作台。
let enlarged = null
function modalProgress() {
  const labels = enlarged ? enlarged.track.steps : captions
  const n = Math.min(labels.length-1,Math.floor(film.currentTime/(enlarged ? 5 : 6)))
  all('[data-jump]',timeline).forEach((el,i)=>current(el,i===n))
  one('#film-caption').textContent = labels[n]
}
function syncPlayers() {
  ambient.sync()
  players.forEach(player=>player.control.sync())
}
function showFilm(player=null) {
  enlarged = player
  movie.showModal()
  syncPlayers()
  one('#film-title').textContent = (player?.track.name || '跨院会诊')+' · 医联 MediLink'
  timeline.classList.toggle('is-tour',Boolean(player))
  timeline.innerHTML = player ? player.track.steps.map((name,n)=>
    '<button data-jump="'+n*5+'"><span>'+stamp(n*5)+'</span>'+name+'</button>').join('') : shortChapters
  const src = player ? player.video.getAttribute('src') : 'assets/between-hospitals.mp4'
  film.poster = player ? player.video.poster : 'assets/between-hospitals.webp'
  film.style.aspectRatio = player ? '16/9' : '3'
  film.setAttribute('aria-label',player ? player.track.name+'，25 秒，无声' : '医联会诊短片，18 秒，无声，画面含中文字幕')
  if (film.getAttribute('src')!==src) film.src = src
  film.currentTime = player?.video.currentTime || 0
  modalProgress()
  film.play().catch(()=>{})
}
one('#open-film').addEventListener('click',()=>showFilm())
film.addEventListener('timeupdate',modalProgress)
timeline.addEventListener('click',event=>{
  const button = event.target.closest('[data-jump]')
  if (!button) return
  film.currentTime = Number(button.dataset.jump)
  film.play().catch(()=>{})
  modalProgress()
})
one('#close-film').addEventListener('click',()=>movie.close())
movie.addEventListener('click',event=>{
  if (event.target!==movie) return
  const rect = movie.getBoundingClientRect()
  if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) movie.close()
})
movie.addEventListener('close',()=>{
  film.pause()
  if (enlarged) {
    enlarged.video.currentTime = film.ended ? 0 : film.currentTime
    enlarged.position()
    enlarged = null
  }
  syncPlayers()
})
document.addEventListener('visibilitychange',()=>{ if (document.hidden) film.pause() })
