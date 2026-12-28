'use strict';

// 各演示区使用同一套镜头参数。滚动只影响镜头和外框，不改播放时间。
(() => {
  const wide = matchMedia('(min-width:931px) and (min-height:581px)')
  const clamp = x=>Math.max(0,Math.min(1,x))
  const ease = x=>{ const v=clamp(x); return v*v*(3-2*v) }
  function setup(player) {
    const {space,section} = player
    const overview = section.id === 'tour'
    const pin = one('.pin',space)
    const frame = one('.stage',space)
    const launch = one('.screen-media',space)
    const rail = one('.chapters',space)
    const studio = one('.studio-view',space)
    const controls = all('.desk-side,.transport',space)
    const set = (key,value)=>space.style.setProperty('--'+key,value)
    let active=false, top=0, distance=1, raf=0, last=-1, entered=null
    function request() {
      if (!raf) raf = requestAnimationFrame(paint)
    }
    function paint(now=performance.now()) {
      raf = 0
      let t = 1
      if (active && !studio.hidden) {
        const offset = top - space.getBoundingClientRect().top + innerHeight*.19
        t = clamp(offset/distance)
        // 直接从导航跳到演示时，即使停下滚动，外框和章节也会自动展开。
        if (entered!==null) {
          t = Math.max(t,clamp((now-entered-220)/1860))
          if (t<1) request()
        }
      }
      if (t===last) return
      last = t
      const move = ease((t-.42)/.46)
      const zoom = 1-ease(t/.64)
      set('shell',ease((t+.1)/.63))
      set('rail',ease((t-.53)/.34))
      set('offset',rail.offsetWidth*(1-move)/2+'px')
      set('slide',-67*(1-move)+'px')
      set('zoom',1+.30*zoom)
      set('tx',-9.2*zoom+'cqw')
      set('ty',-.2*zoom+'cqw')
      set('clip',(1+zoom*.98)+'cqw')
      rail.inert = t<.68
      controls.forEach(el=>el.inert=t<.32)
      launch.setAttribute('aria-label',t<.4?'观看完整'+player.track.name:'放大观看'+player.track.name)
    }
    function measure() {
      const height = pin.offsetHeight
      active = height>0 && wide.matches && !reduced.matches && height<innerHeight-mast.offsetHeight-25
      top = Math.round(mast.offsetHeight+Math.max(12,(innerHeight-mast.offsetHeight-height)/2))
      distance = Math.round(Math.min(innerHeight*(overview?1.08:.65),1000))
      set('pin-top',top+'px')
      set('range',distance+'px')
      set('view-h',height+'px')
      space.toggleAttribute('data-scene',active)
      last=-1
      request()
    }
    const observer = new ResizeObserver(measure)
    for (const element of [frame,pin,mast]) observer.observe(element)
    if (!overview) {
      new IntersectionObserver(entries=>{
        const entry=entries.at(-1)
        if (!entry.isIntersecting) entered=null
        else if (entry.intersectionRatio>=.38 && entered===null) entered=performance.now()
        request()
      },{threshold:[0,.38]}).observe(pin)
    }
    window.addEventListener('resize',measure)
    reduced.addEventListener('change',measure)
    window.addEventListener('scroll',()=>{ if (active) request() },{passive:true})
    space.addEventListener('stagechange',measure)
    frame.addEventListener('focusin',event=>{
      if (active && event.target.matches(':focus-visible') && last<.85) {
        window.scrollBy({top:space.getBoundingClientRect().top-top+distance,behavior:'instant'})
      }
    })
    measure()
  }
  players.forEach(setup)
  const entering = new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      entry.target.classList.add('in-sight')
      entering.unobserve(entry.target)
    }
  },{rootMargin:'0px 0px -24px'})
  all('.reel-intro,.demo-heading,.workspace,.steps,.flow-head,.flow-figure,.cluster-head,.download-inner,.faq-grid').forEach(element=>entering.observe(element))
})()
