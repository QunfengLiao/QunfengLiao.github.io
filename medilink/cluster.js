'use strict';

// 浏览器内的单机故障模拟。节点位置是部署方案中的一种示例，不读取集群或病历接口。
(() => {
  const lab = one('#lab')
  const nodes = all('.machine',lab)
  const apps = nodes.map(node=>one('.machine-app',node).textContent)
  const names = ['A','B','C']
  const gates = all('.gate',lab)
  const readers = all('[data-reader-id]',lab)
  const action = one('#lab-action')
  const result = one('#lab-result')
  const read = one('#lab-read')
  const volume = one('#volume-count')
  const transitions = {isolate:'mount',mount:'start',start:'resumed',rebuild:'restored'}
  let phase = 'ready'
  let offline = -1
  let doctor = 'zhao'
  let clock
  let inView = false

  // 网关分机部署。示例中网关 1、2 初始在 A、C，丢失的网关在 B 补建。
  function gatewayPath(i,host) {
    const x = i ? 442 : 158
    const target = 100 + 200*host
    const dir = Math.sign(x-300)
    const bend = Math.sign(target-x)
    return 'M300 29V36q0 9 '+11*dir+' 9H'+(x-dir*11)+'q'+11*dir+' 0 '+11*dir+' 11V88q0 17 '+14*bend+' 17H'+(target-bend*14)+'q'+14*bend+' 0 '+14*bend+' 14V136'
  }
  function updateMap() {
    const returning = phase==='rebuild' || phase==='restored'
    const relocated = phase==='resumed' || returning
    const started = phase==='start' || relocated
    const normal = phase==='ready' || phase==='restored'
    const target = (offline+1)%3
    nodes.forEach((node,i)=>{
      const lost = i===offline
      const taking = i===target && started
      const down = lost && !returning
      const waiting = lost && phase==='rebuild'
      let status = '模拟离线'
      let services = apps[i]
      if (lost) {
        if (down) status = phase==='resumed' ? '恢复节点' : '已离线'
        else status = waiting ? '重建中' : '已回归'
        if (relocated) services = down ? '已迁至 '+names[target] : waiting ? '同步副本' : '可调度'
      } else if (taking) {
        services += '、'+apps[offline]
        status = phase==='start' ? '启动中' : '已接管'
      } else if (phase!=='ready') status='在线'
      const clickable = phase==='ready' || (lost && phase==='resumed')
      node.setAttribute('aria-disabled',String(!clickable))
      node.setAttribute('aria-label',clickable
        ? (lost ? '恢复节点 '+names[i] : '模拟节点 '+names[i]+' 离线')+'，'+services
        : '节点 '+names[i]+'，'+status+'，'+services)
      node.classList.toggle('down',down)
      node.classList.toggle('returning',waiting)
      node.classList.toggle('taking',taking)
      one('.machine-action span',node).textContent=status
      const caption = one('.machine-app',node)
      caption.replaceChildren(...services.split('、').map(name=>{
        const part = document.createElement('span')
        part.textContent=name
        return part
      }))
      one('.machine-action use',node).setAttribute('href','#ic-'+(clickable?'Power':down?'CircleAlert':waiting?'RefreshCw':'Check'))
    })
    one('#peers',lab).setAttribute('d',normal || returning ? 'M101 64H499' :
      ['M300 64H499','M101 64Q300 -86 499 64','M101 64H300'][offline])
    gates.forEach((gate,i)=>{
      const original = i*2
      const unavailable = original===offline && !relocated
      const host = original===offline && relocated ? 1 : original
      gate.classList.toggle('unavailable',unavailable)
      gate.textContent='网关 '+(i+1)+' · '+(unavailable?'离线':names[host])
      one('[data-channel="'+i+'"]',lab).classList.toggle('unavailable',unavailable)
      one('#link-'+i,lab).setAttribute('d',gatewayPath(i,host))
    })
    all('.volumes i',lab).forEach((bar,i)=>{
      bar.classList.toggle('missing',i===offline && !normal)
    })
    volume.textContent=normal?'3 / 3':phase==='rebuild'?'2 / 3 · 重建中':'2 / 3'
  }
  function clearResult() {
    result.replaceChildren()
    delete result.dataset.outcome
    one('span',read).textContent = '调阅报告'
  }
  function schedule() {
    clearTimeout(clock)
    const active = inView && !document.hidden && !movie.open
    lab.classList.toggle('in-view',active)
    if (!active || reduced.matches || !transitions[phase]) return
    clock = setTimeout(()=>enter(transitions[phase]),phase==='rebuild'?3800:2600)
  }
  function enter(next) {
    phase=next
    const from = names[offline]
    const to = names[(offline+1)%3]
    const service = apps[offline]?.replace('、','和 ')
    const messages = {
      ready:['三个节点均在线','两个网关分布在不同节点上。每个数据卷在三台服务器上各有一份副本。','模拟节点 B 离线'],
      isolate:['节点 '+from+' 离线，调阅中断','剩余两个 etcd 成员仍能互通。先隔离故障机，确认原服务已停止写入。','重新挂载存储卷'],
      mount:['在节点 '+to+' 挂载原卷','从可用副本恢复访问，确保同一时刻只有一个实例写入原卷。','启动受影响的服务'],
      start:['节点 '+to+' 接手服务','正在启动 '+service+'。服务通过健康检查后，网关才会转发新的调阅请求。','查看接管结果'],
      resumed:['节点 '+from+' 仍离线，调阅已恢复','节点 '+to+' 已接手 '+service+'。换两位医生试读原报告，核对原有授权。','恢复节点 '+from],
      rebuild:['节点 '+from+' 回归，重建副本','Longhorn 在回归节点上补齐缺失的数据。已接管的服务仍在节点 '+to+' 运行。','完成副本重建'],
      restored:['三个副本均已就绪','节点 '+from+' 已恢复，原服务继续在节点 '+to+' 运行。重置后可换一台服务器再试。','重新演示']
    }
    const [title,copy,label]=messages[phase]
    lab.dataset.phase=phase
    one('#lab-title').textContent=title
    one('#lab-copy').textContent=copy
    action.textContent=transitions[phase] && !reduced.matches
      ? (phase==='rebuild'?'跳至重建完成':'跳至接管完成') : label
    if (phase==='ready' || phase==='isolate' || phase==='resumed') clearResult()
    updateMap()
    schedule()
  }
  function reveal(element) {
    const rect = element.getBoundingClientRect()
    if (rect.bottom>innerHeight-20 || rect.top<mast.offsetHeight+8) {
      element.scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'})
    }
  }
  function power(i) {
    if (phase==='ready') {
      offline=i
      enter('isolate')
      reveal(action)
    } else if (phase==='resumed' && i===offline) {
      enter('rebuild')
      reveal(action)
    }
  }
  function selectDoctor(id) {
    doctor=id
    readers.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.readerId===id)))
    clearResult()
  }
  function reset() {
    offline=-1
    selectDoctor('zhao')
    enter('ready')
  }
  function openRecord() {
    // 先检查服务能否响应，再模拟按原授权状态重新核验。每次都清掉上一次的预览。
    clearResult()
    const interrupted = ['isolate','mount','start'].includes(phase)
    const outcome = interrupted?'busy':doctor==='zhao'?'open':'denied'
    const notices = {
      busy:['RefreshCw','暂时无法调阅','服务正在恢复，请在接管完成后重试。'],
      denied:['LockKeyhole','无法调阅','患者已撤销对许医生的授权。'],
      open:['CircleCheck','调阅成功','赵医生的授权有效，已打开原报告。']
    }
    const [icon,title,copy] = notices[outcome]
    result.dataset.outcome = outcome
    result.innerHTML=svg(icon)+'<div><strong>'+title+'</strong><p>'+copy+'</p></div>'
    if (outcome==='open') {
      result.insertAdjacentHTML('beforeend','<svg class="record-trace" viewBox="0 0 300 44" role="img" aria-label="虚构心电图波形"><path d="M0 25H17Q21 16 25 25H36L39 29 44 5 49 39 53 25H62Q70 13 78 25H111Q115 16 119 25H130L133 29 138 5 143 39 147 25H156Q164 13 172 25H205Q209 16 213 25H224L227 29 232 5 237 39 241 25H250Q258 13 266 25H300"/></svg>')
    }
    one('span',read).textContent=interrupted?'重试调阅':'再次调阅'
    reveal(result)
  }
  nodes.forEach((node,i)=>node.addEventListener('click',()=>power(i)))
  readers.forEach(r=>r.addEventListener('click',()=>selectDoctor(r.dataset.readerId)))
  action.addEventListener('click',()=>{
    if (phase==='ready') power(1)
    else if (phase==='resumed') power(offline)
    else if (phase==='restored') reset()
    else enter(reduced.matches?transitions[phase]:phase==='rebuild'?'restored':'resumed')
  })
  read.addEventListener('click',openRecord)
  one('#lab-reset').addEventListener('click',reset)
  new IntersectionObserver(entries=>{
    inView=entries.at(-1).isIntersecting
    schedule()
  }).observe(lab)
  reduced.addEventListener('change',()=>enter(phase))
  document.addEventListener('visibilitychange',schedule)
  movie.addEventListener('toggle',schedule)
  reset()
})()
