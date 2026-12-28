'use strict';

// 独立的浏览器演示。资料与医生均为虚构，页面不处理文件、密钥或真实病历。
(() => {
  const files = [
    ['FileText', '转诊病历摘要.pdf', '328 KB', '转诊目的与既往就诊记录'],
    ['Image', '胸部影像.jpg', '2.4 MB', '影像资料与检查日期'],
    ['ClipboardList', '检查报告.pdf', '610 KB', '检查项目与报告摘要']
  ]
  const fields = [
    ['接诊医院', '市第一人民医院', '市中心医院'],
    ['接诊科室', '心内科', '神经内科', '呼吸内科'],
    ['医生职称', '主治医师', '主任医师', '副主任医师']
  ]
  const screen = one('#screen')
  const steps = all('#demo .step')
  const say = text => { one('#announce').textContent = text }
  let stage = 0
  let selected, scope, current, outcome, code
  function reset() {
    selected = new Set([0, 1])
    scope = [1, 1, 1]
    current = 0
    outcome = ''
    code = ''
  }
  function heading(title, badge = '演示资料') {
    return '<div class="app-title"><h3>' + title + '</h3><span class="demo-tag">' + badge + '</span></div>'
  }
  function action(key, label, icon = '') {
    return '<button class="action" data-action="' + key + '">' + (icon ? svg(icon) : '') + label + '</button>'
  }
  function plain(key, label) {
    return '<button class="plain" data-action="' + key + '">' + label + '</button>'
  }
  function fileSelection() {
    return heading('病例资料库') +
      '<div class="file-list">' + files.map(([icon, name, size], n) =>
        '<label class="file-row"><input type="checkbox" data-file="' + n + '" ' + (selected.has(n) ? 'checked' : '') + '>' +
        svg(icon) + '<b>' + name + '</b><small>' + size + '</small></label>'
      ).join('') + '</div>' +
      '<div class="files-footer"><span id="count"></span>' + action('scope', '设置调阅权限') + '</div>'
  }
  function setScope() {
    return heading('设置调阅权限', '已选 ' + selected.size + ' 份资料') +
      '<div class="scope">' + fields.map(([title, ...options], n) =>
        '<label>' + title + '<span class="select"><select data-field="' + n + '">' +
        options.map((label,k) => '<option value="' + (k+1) + '" ' + (scope[n] === k+1 ? 'selected' : '') + '>' + label + '</option>').join('') +
        '</select>' + svg('ChevronDown') + '</span></label>'
      ).join('') + '</div>' +
      '<p class="form-note">医生的同一份任职须同时满足这三个条件。</p>' +
      '<div class="files-footer">' + plain('files','重新选择资料') + action('share','生成病历编号','KeyRound') + '</div>'
  }
  function access() {
    const [hospital, department, rank] = scope
    // 同一次共享中两位医生只有科室不同，便于比较调阅结果。
    const physicians = [
      { name:'赵医生', post:[hospital, department, rank] },
      { name:'吴医生', post:[hospital, department % 3 + 1, rank] }
    ]
    const doctor = physicians[current]
    const authorized = scope.every((value, n) => value === doctor.post[n])
    const feedback = outcome === 'checked'
      ? (authorized
        ? '<div class="feedback">' + svg('CircleCheck') + '<div><b>调阅成功</b>赵医生的任职符合条件，可查看 ' + selected.size + ' 份演示资料。</div></div>'
        : '<div class="feedback deny">' + svg('LockKeyhole') + '<div><b>无法调阅</b>吴医生所在的' + fields[1][doctor.post[1]] + '不在本次授权范围内。</div></div>')
      : ''
    if (outcome === 'opened' && authorized) {
      return heading('转诊病历', '虚构病例') +
        '<p class="rule-summary">赵医生 · ' + fields[0][hospital] + ' · ' + fields[1][department] + '</p>' +
        [...selected].sort().map(index => {
          const [icon, name, , detail] = files[index]
          return '<div class="report-line">' + svg(icon) + '<span><b>' + name + '</b><br><small>' + detail + '</small></span></div>'
        }).join('') +
        '<p class="form-note">仅展示虚构资料目录，本次演示未下载实际文件。</p>' +
        '<div class="files-footer">' + plain('access','返回调阅') + action('switch','换吴医生试试') + '</div>'
    }
    return heading('按编号调阅','模拟接诊') +
      '<div class="access-code"><span>病历编号</span><b>' + code + '</b><small>已自动填入</small></div>' +
      '<p class="rule-summary">允许调阅　<b>' + scope.map((value, n) => '<span>' + fields[n][value] + '</span>').join(' · ') + '</b></p>' +
      '<div class="actors" role="group" aria-label="选择接诊医生">' +
      physicians.map(({name,post}, n) =>
        '<button class="actor" data-doctor="' + n + '" aria-pressed="' + (n === current) + '"><span class="actor-icon">' + svg('UserRound') +
        '</span><b>' + name + '<small><span>' + fields[1][post[1]] + '</span><span class="split"> · </span><span>' + fields[2][post[2]] + '</span></small></b>' + svg('CircleCheck') + '</button>'
      ).join('') + '</div>' + feedback + '<div class="files-footer">' +
      (feedback ? plain('switch',authorized ? '换吴医生试试' : '换赵医生试试') : plain('scope','修改权限')) +
      (feedback ? authorized ? action('preview','查看资料目录','Eye') : action('scope','重新设置权限') :
       action('verify','调阅病历','ScanLine')) + '</div>'
  }
  function selectionState() {
    one('#count').textContent = selected.size ? '已选 ' + selected.size + ' 份资料' : '请至少选择一份资料'
    one('[data-action="scope"]', screen).disabled = selected.size === 0
    steps[1].disabled = steps[2].disabled = selected.size === 0
  }
  function render(focus = '') {
    steps.forEach((button, n) => {
      if (stage === n) button.setAttribute('aria-current', 'step')
      else button.removeAttribute('aria-current')
      button.disabled = n > 0 && !selected.size
    })
    screen.innerHTML = [fileSelection, setScope, access][stage]()
    if (stage === 0) selectionState()
    const target = focus && one(focus,screen)
    if (target) {
      if (target.tagName === 'H3') target.tabIndex = -1
      target.focus({preventScroll:true})
    }
  }
  function go(n, focus = true) {
    if (n > 0 && !selected.size) return
    stage = n
    outcome = ''
    if (n === 2) {
      if (!code) code = 'DEMO-' + String(Math.floor(Math.random() * 9000) + 1000)
      current = 0
    }
    render(focus ? 'h3' : '')
    say(['选择病历资料','指定医生任职条件','已生成演示用病历编号，可切换医生调阅'][stage])
  }
  function chooseDoctor(n, focus = true) {
    current = n
    outcome = ''
    render(focus ? '[data-doctor="' + current + '"]' : '')
  }
  function verify(focus = true) {
    outcome = 'checked'
    render(focus ? '[data-action="switch"]' : '')
    say(one('.feedback').innerText)
  }
  screen.addEventListener('change', event => {
    const {file,field} = event.target.dataset
    if (file !== undefined) {
      if (event.target.checked) selected.add(+file)
      else selected.delete(+file)
      code = ''
      selectionState()
    } else if (field !== undefined) {
      scope[+field] = +event.target.value
      code = ''
    }
  })
  screen.addEventListener('click', event => {
    const button = event.target.closest('button')
    if (!button) return
    if ('doctor' in button.dataset) {
      chooseDoctor(+button.dataset.doctor)
      return
    }
    switch (button.dataset.action) {
      case 'scope': go(1); break
      case 'files': go(0); break
      case 'share': code = ''; go(2); break
      case 'verify': verify(); break
      case 'switch': chooseDoctor(1 - current); break
      case 'access': go(2); break
      case 'preview': outcome = 'opened'; render('h3'); break
    }
  })
  steps.forEach((button, n) => button.addEventListener('click', () => { go(n, false) }))
  one('#restart').addEventListener('click', () => { reset(); go(0, false) })
  reset()
  render()
  one('#demo').addEventListener('practice',({detail:chapter})=>{
    reset()
    if (chapter>=2) code = 'DEMO-3628'
    go(Math.min(chapter,2),false)
    if (chapter===4) chooseDoctor(1,false)
  })
})()
