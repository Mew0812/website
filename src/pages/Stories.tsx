import {WorkCard} from '../components/WorkCard'
import { useState } from 'react'
import { media, sections, works, type Story } from '../data/catalog'

function Related({id}:{id:string}){
  const w=works.find(item=>item.id===id)
  if (w?.card) return <div className="story-link related-visual" data-work={id}><WorkCard work={w}/></div>
  if (!w && id!=='studio') return null
  return <a className="story-link" data-work={id} href={w?'#/'+w.category+'/'+w.id:'#/'}>
    <img src={media(w?.cover.src??'media/studio/sky.webp')} alt="" loading="lazy"/>
    <div>
      <span className="tag" data-theme={w?.category??'about'}>{sections.find(c=>c.id===w?.category)?.name??'Webサイト'}</span>
      <strong>{w?.title??'Playful Studio'}</strong>
      <p>{w ? w.summary??w.description : 'AIと一緒に、さまざまな創作に挑戦する場所。'}</p>
    </div>
  </a>
}

export function Stories({items}:{items:Story[]}){
  const [filter,setFilter]=useState('')
  const groups=[...new Set(items.map(item=>item.classification).filter(Boolean))]
  return <>
    {groups.length>1 && <label>分類で絞り込む <select value={filter} onChange={e=>setFilter(e.target.value)}>
      <option value="">すべて</option>{groups.map(g=><option key={g}>{g}</option>)}
    </select></label>}
    <div className="story-grid">{items.filter(s=>!filter||filter===s.classification).map(s=>
      <article key={s.id} className="story" data-slot={s.id} data-theme={s.page}>
        <header><img className="story-icon" src={media('media/icons/'+s.icon+'.webp')} alt=""/>
          <div>{s.classification && <small>{s.classification}　<span data-copy="period">{s.period}</span></small>}
          <h2 data-copy="title">{s.title}</h2></div></header>
        {s.page==='works'&&<h3>課題</h3>}<p data-copy="intro">{s.intro}</p>
        <h3>{s.page==='works'?'取り組み':'できること'}</h3><p data-copy="action">{s.action}</p>
        {s.page==='works'&&<><h3>成果</h3><p data-copy="result">{s.result}</p></>}
        <div className="story-links" aria-label="関連作品">{s.links.map(id=><Related key={id} id={id}/>)}</div>
      </article>)}</div>
  </>
}
