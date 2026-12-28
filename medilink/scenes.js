// 录制、角色标识和手动接管共用时间点。每章内也可以切换身份和画面。
const kpabeScenes = [
  ['archive',0,'吴医生'],
  ['records',2.35,'林女士'],
  ['request',5,'赵医生'],
  ['approve',10,'林女士'],
  ['filter',15,'赵医生'],
  ['matches',16.35,'赵医生'],
  ['preview',18.16,'赵医生'],
  ['manage',20,'林女士'],
  ['revoked',22.08,'赵医生']
]
const kpabeSceneAt = time=>kpabeScenes.findLast(([,start])=>time>=start)

// 同一画面内，按下按钮后立即接手也应看到操作结果。
const kpabeAt = {multiple:11.38,revoke:21.46,retry:23}
function kpabeHandoffAt(time) {
  const [scene] = kpabeSceneAt(time)
  if (scene==='approve' && time<kpabeAt.multiple) return 'single'
  if (scene==='manage' && time>=kpabeAt.revoke) return 'withdrawn'
  if (scene==='revoked' && time>=kpabeAt.retry) return 'denied'
  return scene
}

// 影片和手动打开报告时使用同一条示意曲线。
const kpabeTrace = 'M0 77H78Q87 51 98 77H141L154 90L170 14L185 119L200 77H222Q246 33 267 77H349Q358 51 369 77H412L425 90L441 14L456 119L471 77H493Q517 33 538 77H620Q629 51 640 77H683L696 90L712 14L727 119L742 77H764Q788 33 809 77H891Q900 51 911 77H954L967 90L983 14L998 119L1013 77H1035Q1059 33 1080 77H1154'
