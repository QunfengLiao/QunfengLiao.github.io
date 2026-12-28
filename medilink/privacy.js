'use strict';

// 对照院端和医疗云的实际请求路径。图中只展示本步传递的资料。
(() => {
  const root = one('#privacy')
  const figure = one('.flow-figure',root)
  const play = one('#flow-play',root)
  const choices = all('[data-flow]',root)
  const panels = all('.flow-copy',root)
  const routes = {
    publish:['转诊医生的电脑','加密病历','转诊医生将密文上传到医疗云','M377 315Q478 286 478 202'],
    role:['接诊医生的电脑','任职凭据','院端向接诊医生签发任职凭据','M122 202Q122 286 210 315'],
    open:['接诊医生的电脑','辅助计算结果','接诊医生在本机完成核验和解密','M478 202Q478 286 384 315'],
    store:['归档医生的电脑','加密报告','密文经院端送到医疗云保存','M210 315Q122 286 122 202V101H396'],
    sign:['患者的电脑','授权签名','院端核验患者签署的授权','M210 315Q122 286 122 202'],
    read:['接诊医生的电脑','匹配结果','医疗云通过院端返回匹配结果','M396 101H122V202Q122 286 210 315']
  }
  let selected = 0
  let step = 0
  let playing = !reduced.matches
  let visible = false
  let timer
  function schedule() {
    clearTimeout(timer)
    const running = playing && visible && !document.hidden && !movie.open
    figure.classList.toggle('running',running)
    play.setAttribute('aria-label',playing ? '暂停数据流' : '播放数据流')
    play.title = play.getAttribute('aria-label')
    play.classList.toggle('playing',playing)
    if (!running) return
    timer = setTimeout(()=>{
      if (step===2) {
        playing=false
        schedule()
      } else {
        show(step+1)
      }
    },5200)
  }
  function show(index) {
    step = index
    const steps = all('[data-route]',panels[selected])
    steps.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)))
    const [actor,packet,desc,track] = routes[steps[index].dataset.route]
    one('#flow-actor').textContent = actor
    one('#flow-packet').textContent = packet
    one('#flow-route').textContent = desc
    one('#flow-track').setAttribute('d',track)
    schedule()
  }
  choices.forEach((button,i)=>button.addEventListener('click',()=>{
    selected = i
    choices.forEach((choice,n)=>choice.setAttribute('aria-pressed',String(i===n)))
    panels.forEach((panel,n)=>panel.hidden = n!==i)
    show(0)
  }))
  panels.forEach(panel=>all('[data-route]',panel).forEach((button,i)=>{
    button.addEventListener('click',()=>{
      playing=false
      show(i)
    })
  }))
  play.addEventListener('click',()=>{
    playing=!playing
    if (playing && step===2) show(0)
    else schedule()
  })
  new IntersectionObserver(entries=>{
    visible=entries.at(-1).intersectionRatio>=.32
    schedule()
  },{threshold:[0,.32]}).observe(figure)
  reduced.addEventListener('change',()=>{
    if (reduced.matches) { playing=false; schedule() }
  })
  document.addEventListener('visibilitychange',schedule)
  movie.addEventListener('toggle',schedule)
  show(0)
})()
