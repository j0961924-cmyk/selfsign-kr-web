export const norm=x=>x.toLowerCase().trim().replace(/^https?:\/\//,'').replace(/^www\./,'').replace(/[\s.·()ㆍ/-]/g,'')
export function rank(items,query,group='전체'){
 const q=norm(query)
 const results=[]
 for(let item of Object.values(items)){
  if(group!=='전체'&&!item.groups.includes(group))continue
  let {url,name,service,keys,desc,s,id}=item,home=s===id
  const host=new URL(url).hostname,terms=[...keys.split('|'),name].map(norm).filter(Boolean)
  let score=0
  if(!q)score=query.trim()?0:home?1:0
  else if(norm(url)===q||norm(host)===q&&home||norm(name)===q&&home)score=120
  else if(terms.includes(q))score=home?108:112
  else if(terms.some(t=>t.includes(q)))score=85
  else if(norm(host).includes(q))score=home?76:42
  else if(norm(service).includes(q))score=50
  else if(norm(desc).includes(q))score=37
  else if(terms.some(t=>t.length>=3&&q.includes(t)))score=31+Math.min(20,Math.max(...terms.filter(t=>q.includes(t)).map(t=>t.length)))
  else if(query.trim().split(/\s+/).every(w=>norm([service,keys,name,desc].join(' ')).includes(norm(w))))score=25
  if(score)results.push([id,score])
 }
 const strong=results.some(r=>r[1]>=108);return results.filter(r=>!strong||r[1]>=50).sort((a,b)=>b[1]-a[1]).map(a=>a[0])
}

