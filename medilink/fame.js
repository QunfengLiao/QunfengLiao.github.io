'use strict';

// FAME 共享使用按属性匹配的收件箱。所有数据都在当前页面内，下载仅生成虚构的文本样例。
(() => {
  const files = [
    ['会诊安排.txt','周三下午两点，在第二会议室讨论会诊流程。'],
    ['排班说明.txt','本周五前请各组提交下周的排班计划。'],
    ['培训通知.txt','周一上午九点，在示教室举行文件共享培训。']
  ]
  const people = [
    ['陈医生','心血管内科','主任医师'],
    ['许医生','心血管内科','主治医师']
  ]
  const fields = [
    ['科室','心血管内科','神经内科'],
    ['职称','主任医师','主治医师'],
    ['有效期','永久','7 天','30 天']
  ]
  const screen = one('#fame-screen')
  const steps = all('#fame .step')
  const status = one('#fame-announce')
  const phases = ['准备','加密','上传','共享']
  let selected, policy, matchAll, reader, stage, result, timer
  function reset() {
    clearTimeout(timer)
    selected = new Set([0])
    policy = fields.map(field=>field[1])
    matchAll = true
    reader = 0
    result = ''
    stage = 0
  }
  function matches(person) {
    const department = person[1] === policy[0]
    const title = person[2] === policy[1]
    return matchAll ? department && title : department || title
  }
  function heading(title,tag) {
    return '<div class="app-title"><h3 tabindex="-1">'+title+'</h3><span class="demo-tag">'+tag+'</span></div>'
  }
  function button(key,label,icon='') {
    return '<button data-action="'+key+'" class="'+(icon?'action':'plain')+'">'+(icon?svg(icon):'')+label+'</button>'
  }
  function library() {
    return heading('病例资料库','普通文件')+'<div class="file-list">'+files.map(([name],i)=>
      '<label class="file-row"><input type="checkbox" data-index="'+i+'" '+(selected.has(i)?'checked':'')+'>'+
      svg(i===1?'ClipboardList':'FileText')+'<b>'+name+'</b><small>文本文件</small></label>').join('')+
      '</div><div class="files-footer"><span class="chosen-count"></span>'+button('policy','安全共享','Share2')+'</div>'
  }
  function selection() {
    const ok = selected.size > 0
    one('.chosen-count',screen).textContent = ok?'已选 '+selected.size+' 份文件':'请先选择文件'
    one('[data-action="policy"]',screen).disabled = !ok
    steps[1].disabled = steps[2].disabled = !ok
  }
  function prediction() {
    const names = people.filter(matches).map(p=>p[0])
    one('.prediction',screen).textContent = names.length ? '示例中将收到文件的账号　'+names.join('、') : '两位示例医生均不符合当前条件。'
  }
  function options() {
    return heading('设置接收范围','FAME') +
      '<div class="logic" role="group" aria-label="条件组合">'+['满足全部 AND','满足任一 OR'].map((label,i)=>
        '<button data-logic="'+i+'" aria-pressed="'+(matchAll === (i===0))+'">'+label+'</button>').join('')+'</div>'+
      '<div class="scope file-scope">'+fields.map(([title,...values],i)=>
        '<label>'+title+'<span class="select"><select data-option="'+i+'">'+values.map(v=>
          '<option '+(policy[i]===v?'selected':'')+'>'+v+'</option>').join('')+'</select>'+svg('ChevronDown')+'</span></label>').join('')+'</div>'+
      '<p class="form-note prediction"></p><div class="files-footer">'+button('files','重选文件')+button('send','加密并共享','FileLock2')+'</div>'
  }
  function processing() {
    return heading('加密并共享','模拟过程')+
      '<div class="sharing">'+svg('FileLock2')+'<p>用 AES 加密文件，用 FAME 保护密钥。</p>'+
      '<div class="processing">'+phases.map(phase=>'<span>'+phase+'</span>').join('')+'</div></div>'
  }
  function tick(i) {
    all('.processing span',screen).forEach((el,n)=>el.classList.toggle('complete',n<=i))
  }
  function inbox() {
    const person = people[reader]
    const allowed = matches(person)
    let body
    if (!allowed) {
      body = '<div class="feedback deny">'+svg('Inbox')+'<div><b>没有收到这次共享</b>'+person[0]+'不符合接收条件。</div></div>'
    } else if (result) {
      body = '<div class="feedback">'+svg('CircleCheck')+'<div><b>模拟解密完成</b>'+result+'</div></div>'
    } else {
      body = '<div class="received">'+[...selected].sort().map(i=>
        '<div>'+svg('FileText')+'<b>'+files[i][0]+'</b><button data-save="'+i+'">解密下载</button></div>').join('')+'</div>'
    }
    return heading('接收的共享','文件共享')+
      '<p class="rule-summary"><b>'+policy[0]+(matchAll?' 且 ':' 或 ')+policy[1]+'</b>　有效期 '+policy[2]+'</p>'+
      '<div class="actors" role="group" aria-label="切换收件账号">'+people.map(([name,dept,rank],i)=>
        '<button class="actor" data-reader="'+i+'" aria-pressed="'+(i===reader)+'"><span class="actor-icon">'+svg('UserRound')+
        '</span><b>'+name+'<small><span>'+dept+'</span><span class="split"> · </span><span>'+rank+'</span></small></b>'+svg('CircleCheck')+'</button>').join('')+
      '</div>'+body+'<div class="files-footer">'+button('policy','修改接收范围')+(result?button('back','返回文件列表'):button('files','重新选择文件'))+'</div>'
  }
  function render(n,focus='') {
    clearTimeout(timer)
    stage = n
    steps.forEach((el,i)=>{
      if (i===n) el.setAttribute('aria-current','step')
      else el.removeAttribute('aria-current')
      el.disabled = i>0 && !selected.size
    })
    screen.innerHTML = [library,options,inbox,processing][stage]()
    if (stage===0) selection()
    if (stage===1) prediction()
    if (stage===3) {
      steps[1].setAttribute('aria-current','step')
      tick(0)
    }
    if (focus) {
      one(focus,screen)?.focus({preventScroll:true})
      status.textContent = (one('.feedback',screen) || one('h3',screen)).textContent
    }
  }
  function receive(i,focus='') {
    reader = i
    result = ''
    render(2,focus)
  }
  function send() {
    render(3,'h3')
    let i = 0
    function next() {
      if (++i===phases.length) {
        receive(Math.max(0,people.findIndex(matches)),'h3')
        return
      }
      tick(i)
      timer = setTimeout(next,410)
    }
    timer = setTimeout(next,410)
  }
  function save(i) {
    if (!selected.has(i) || !matches(people[reader])) return
    const [name,content] = files[i]
    const link = document.createElement('a')
    const sample = new Blob(['\uFEFF医联 MediLink · 虚构演示文件\r\n\r\n'+content+'\r\n'],{type:'text/plain;charset=utf-8'})
    link.href = URL.createObjectURL(sample)
    link.download = name
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
    result = '已请求下载示例文件「'+name+'」。'
    render(2,'h3')
  }
  screen.addEventListener('change',event=>{
    const el = event.target
    if ('index' in el.dataset) {
      if (el.checked) selected.add(+el.dataset.index)
      else selected.delete(+el.dataset.index)
      selection()
    } else if ('option' in el.dataset) {
      policy[+el.dataset.option] = el.value
      prediction()
    }
  })
  function setLogic(allRequired) {
    matchAll = allRequired
    all('[data-logic]',screen).forEach((el,i)=>el.setAttribute('aria-pressed',String(matchAll===(i===0))))
    prediction()
  }
  screen.addEventListener('click',event=>{
    const el = event.target.closest('button')
    if (!el) return
    const {logic,reader:who,save:index,action} = el.dataset
    if (logic !== undefined) setLogic(logic==='0')
    if (who !== undefined) receive(+who,'[data-reader="'+who+'"]')
    if (index !== undefined) save(+index)
    if (action==='files') render(0,'h3')
    if (action==='policy') render(1,'h3')
    if (action==='send') send()
    if (action==='back') receive(reader,'h3')
  })
  steps.forEach((el,i)=>el.addEventListener('click',()=>{
    if (i===2) send()
    else render(i)
  }))
  one('#fame-restart').addEventListener('click',()=>{ reset(); render(0) })
  reset()
  render(0)
  one('#fame').addEventListener('practice',({detail:chapter})=>{
    reset()
    if (chapter>0) selected.add(1)
    if (chapter>=3) receive(0)
    else if (chapter===2) send()
    else render(chapter)
  })
})()
