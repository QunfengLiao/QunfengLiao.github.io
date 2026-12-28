'use strict';

// 归档只用虚构的最新有效版本。日期均在同一演示月份内，精确到分钟。
(() => {
  const reports = [
    {id:'ECG-032', version:2, name:'心电图', hospital:'市第一人民医院', date:'12/06 09:00', dept:'心血管内科', icon:'Activity'},
    {id:'EG-217', version:1, name:'胃镜', hospital:'市中心医院', date:'12/07 14:00', dept:'消化内科', icon:'ClipboardList'},
    {id:'US-018', version:1, name:'心脏超声', hospital:'市中心医院', date:'12/08 10:00', dept:'心血管内科', icon:'FileHeart'}
  ]
  const projects = ['心电图或心脏超声','心电图','心脏超声']
  const doctors = ['赵医生 · 市第一人民医院','许医生 · 滨江医院']
  const days = ['1 天','7 天','30 天','90 天']
  const cutoffs = ['12/08 10:00','12/08 09:59','12/06 08:59']
  const patient = '林女士 · 患者'
  const section = one('#kpabe')
  const screen = one('#kpabe-screen')
  const steps = all('.step',section)
  const used = new Set()
  let form, grant, page, archived, activeReport, returnPage

  function reset(scene='archive') {
    form = {doctor:doctors[0],project:projects[0],days:days[1],cutoff:cutoffs[0],report:reports[0].id,range:scene!=='single'}
    archived = scene!=='archive'
    grant = ''
    if (['single','approve'].includes(scene)) grant='pending'
    if (['filter','matches','preview','manage'].includes(scene)) grant='signed'
    if (['withdrawn','revoked','denied'].includes(scene)) grant='revoked'
    used.clear()
    if (scene==='preview') {
      activeReport = reports[0]
      used.add(activeReport.id)
      returnPage = 'result'
    }
    render(({single:'approve',filter:'access',matches:'result',preview:'read',withdrawn:'manage',revoked:'access'})[scene] || scene,false)
  }
  function candidates() {
    return reports.filter(r=>r.dept==='心血管内科' && (form.project===projects[0] || form.project===r.name))
  }
  function matches() {
    return candidates().filter(r=>form.range ? r.date<=form.cutoff : r.id===form.report)
  }
  function heading(title,role) {
    return '<div class="app-title"><h3 tabindex="-1">'+title+'</h3><span class="demo-tag">'+role+'</span></div>'
  }
  function button(action,label,icon='') {
    return '<button data-action="'+action+'" class="'+(icon?'action':'plain')+'">'+(icon?svg(icon):'')+label+'</button>'
  }
  function footer(left,right) {
    return '<div class="files-footer">'+left+right+'</div>'
  }
  function field(key,label,values) {
    return '<label>'+label+'<span class="select"><select data-field="'+key+'">'+values.map(v=>
      '<option value="'+v+'" '+(v===form[key]?'selected':'')+'>'+v+'</option>').join('')+'</select>'+svg('ChevronDown')+'</span></label>'
  }
  function info(icon,title,detail,deny=false) {
    return '<div class="feedback'+(deny?' deny':'')+'">'+svg(icon)+'<div><b>'+title+'</b>'+detail+'</div></div>'
  }
  function card(r) {
    return '<div class="report-line">'+svg(r.icon)+'<span><b>'+r.name+'报告 · 第 '+r.version+' 版</b><br><small>'+
      r.id+'　'+r.date+'<br>'+r.hospital+' · '+r.dept+'</small></span></div>'
  }
  function list(items,own) {
    return '<div class="received">'+items.map(r=>{
      const read = !own && used.has(r.id)
      return '<div>'+svg(r.icon)+'<b>'+(own?r.name:r.id)+' · 第 '+r.version+' 版<small>'+r.hospital+' · '+r.date+
        '</small></b><button data-open="'+r.id+'" '+(read?'disabled':'')+'>'+(own?'自阅':read?'已使用':'解密查看')+'</button></div>'
    }).join('')+'</div>'
  }
  function archive() {
    return heading('归档病历','吴医生 · 市中心医院')+card(reports[2])+
      '<p class="rule-summary">患者　<b>林女士 · lin_demo</b></p>'+
      info('ShieldCheck','原件在本机加密','归档时无需指定未来的接诊医生。')+
      footer('<span>心脏超声报告.pdf</span>',button('store','加密归档','FileLock2'))
  }
  function records() {
    return heading('我的病历',patient)+list([...reports].reverse(),true)+
      (grant ? footer('<span>2 家医院 · 3 份报告</span>',button('authorization','授权管理','Fingerprint'))
        : footer(button('give','主动授权'),button('request','切换到赵医生','Stethoscope')))
  }
  function conditions() {
    return field('project','检查项目',projects)+field('days','调阅期限',days)
  }
  function request() {
    return heading('申请调阅','赵医生 · 接诊')+
      info('UserRound','林女士 · lin_demo','赵医生 · 市第一人民医院 · 心血管内科')+
      '<div class="scope kp-fields">'+conditions()+'</div><p class="form-note">患者签署授权前，医生无法调阅报告。</p>'+
      footer(button('records','返回我的病历'),button('submit','发送申请','Share2'))
  }
  function policy() {
    return info('Stethoscope',form.doctor,'心血管内科 · '+form.project+' · '+form.days)
  }
  function consent() {
    const pending = grant==='pending'
    return heading(pending?'审核调阅申请':'主动授权',patient)+
      (pending ? policy() : '<div class="scope">'+field('doctor','接诊医生',doctors)+conditions()+'</div>')+
      '<div class="logic" role="group" aria-label="授权范围">'+['单份报告','多份报告'].map((text,i)=>
        '<button data-mode="'+i+'" aria-pressed="'+(form.range===Boolean(i))+'">'+text+'</button>').join('')+'</div>'+
      '<div class="scope kp-pick"></div><p class="form-note" role="status"></p>'+
      footer(pending?button('reject','拒绝'):button('records','返回'),button('sign','确认并签署授权','Fingerprint'))
  }
  function preview() {
    const eligible = candidates()
    if (!eligible.some(r=>r.id===form.report)) form.report = eligible[0].id
    one('.kp-pick',screen).innerHTML = form.range
      ? field('cutoff','归档截止时间（含该时刻）',cutoffs)
      : field('report','选择病历版本',eligible.map(r=>r.id))
    if (!form.range) all('[data-field="report"] option',screen).forEach((el,i)=>{
      const r = eligible[i]
      el.textContent = r.name+' · 第 '+r.version+' 版 · '+r.hospital
    })
    const items = matches()
    one('.form-note',screen).textContent = items.length
      ? '将授权 '+items.length+' 份　'+items.map(r=>r.name+'（第 '+r.version+' 版）').join('、')
      : '没有符合条件的报告，请调整归档截止时间或检查项目。'
    one('[data-action="sign"]',screen).disabled = !items.length
  }
  function scopeText() {
    if (form.range) return '多份报告 · 归档截至 '+form.cutoff
    const r = matches()[0]
    return '单份报告 · '+r.id+' · 第 '+r.version+' 版'
  }
  function access() {
    const ready = grant==='signed'
    const title = heading('授权调阅',form.doctor.split(' · ')[0]+' · 接诊')
    if (!ready) {
      const reason = grant==='rejected'?'患者已拒绝申请。':'患者已撤销本次授权。'
      return title+info('LockKeyhole',page==='denied'?'无法调阅':'授权已失效',reason+'如需调阅，请重新申请。',true)+
        footer(button('records','我的病历'),page==='denied'?button('restart','重新体验','RotateCcw'):button('retry','再次调阅','RefreshCw'))
    }
    return title+info('CircleCheck','林女士已签署授权',scopeText())+
      '<p class="rule-summary">心血管内科 · '+form.project+' · '+form.days+'</p>'+
      footer(button('manage','患者管理授权'),form.range?button('screen','筛选报告','ScanLine'):button('open','解密查看','Eye'))
  }
  function result() {
    const items = matches()
    return heading('符合授权条件的报告',form.doctor.split(' · ')[0])+
      '<p class="rule-summary">林女士 · '+scopeText()+'</p>'+list(items,false)+
      '<p class="form-note">共 '+items.length+' 份，来自 '+new Set(items.map(r=>r.hospital)).size+' 家医院。再次打开同一份报告需重新筛选。</p>'+
      footer(button('manage','患者管理授权'),button('screen','重新筛选','RefreshCw'))
  }
  function read() {
    const own = returnPage==='records'
    const r = activeReport
    const trace = r.id==='ECG-032' ? '<svg aria-hidden="true" class="kp-trace" viewBox="0 0 1154 140"><path pathLength="1" d="'+kpabeTrace+'"/></svg>' : ''
    return heading(r.name+'报告',own?patient:form.doctor.split(' · ')[0])+card(r)+trace+
      info('CircleCheck',own?'本人自阅':'已在本机解密','林女士 · '+r.name+'报告（虚构样例）')+
      footer(button('back',own?'返回我的病历':form.range?'返回清单':'返回调阅'),own?'':button('manage','切换到患者','UserRound'))
  }
  function manage() {
    const summary = heading('授权管理',patient)+policy()+'<p class="rule-summary">'+scopeText()+'</p>'
    if (grant==='revoked') {
      return summary+info('LockKeyhole','已撤销授权','已停止在线调阅。已保存的副本无法收回。')+
        footer(button('records','我的病历'),button('access','切换到接诊医生','Stethoscope'))
    }
    return summary+info('CircleAlert','撤销后将停止在线调阅','已保存的副本无法收回。',true)+
      footer(button('access','返回调阅'),button('revoke','撤销授权','LockKeyhole'))
  }
  const views = {archive,records,request,approve:consent,access,result,read,manage,denied:access}
  function render(next,focus=true) {
    page = next
    if (page==='request') form.doctor=doctors[0]
    const current = page==='read' ? returnPage : page
    const step = ['archive','records'].includes(current) ? 0 : ['request','approve','manage'].includes(current) ? 1 : 2
    steps.forEach((button,i)=>{
      if (i===step) button.setAttribute('aria-current','step')
      else button.removeAttribute('aria-current')
    })
    steps[1].disabled = !archived
    steps[2].disabled = !grant || grant==='pending'
    screen.innerHTML = views[page]()
    if (page==='approve') preview()
    if (focus) {
      one('h3',screen).focus({preventScroll:true})
      screen.parentElement.scrollIntoView({block:'nearest',behavior:'instant'})
      one('#kpabe-announce').textContent = (one('.feedback',screen) || one('h3',screen)).textContent
    }
  }
  function authorization() {
    if (page==='approve') return
    if (!grant) render('request')
    else if (grant==='pending') render('approve')
    else render(grant==='rejected'?'access':'manage')
  }
  function openReport(r) {
    if (page!=='records') {
      if (grant!=='signed' || !matches().includes(r) || used.has(r.id)) return
      if (form.range) used.add(r.id)
    }
    activeReport = r
    returnPage = page
    render('read')
  }
  screen.addEventListener('change',event=>{
    const {field:key} = event.target.dataset
    form[key] = event.target.value
    if (page==='approve') {
      preview()
      one('[data-field="'+key+'"]',screen).focus({preventScroll:true})
    }
  })
  screen.addEventListener('click',event=>{
    const el = event.target.closest('button')
    if (!el) return
    const {action,mode,open} = el.dataset
    if (mode!==undefined) {
      form.range = mode==='1'
      all('[data-mode]',screen).forEach(btn=>btn.setAttribute('aria-pressed',String(btn===el)))
      preview()
    }
    if (open) openReport(reports.find(r=>r.id===open))
    switch (action) {
      case 'store': archived=true; render('records'); break
      case 'records': render('records'); break
      case 'request': render('request'); break
      case 'give': render('approve'); break
      case 'submit': grant='pending'; render('approve'); break
      case 'sign': grant='signed'; render('access'); break
      case 'reject': grant='rejected'; render('denied'); break
      case 'screen': used.clear(); render('result'); break
      case 'open': openReport(matches()[0]); break
      case 'back': render(returnPage); break
      case 'manage': render('manage'); break
      case 'revoke': grant='revoked'; render('access'); break
      case 'retry': render('denied'); break
      case 'access': render('access'); break
      case 'authorization': authorization(); break
      case 'restart': reset(); break
    }
  })
  steps[0].addEventListener('click',()=>render(archived?'records':'archive'))
  steps[1].addEventListener('click',authorization)
  steps[2].addEventListener('click',()=>render('access'))
  one('#kpabe-restart').addEventListener('click',()=>reset())
  section.addEventListener('practice',event=>reset(event.detail))
})()
