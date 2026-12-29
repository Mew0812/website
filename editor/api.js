let token
export async function api(action,data={}){
 const upload=action==='image'
 const res=await fetch('/api/'+action,{method:'POST',
  headers:{'X-Studio':'local','X-Session':token||'','Content-Type':upload?'application/octet-stream':'application/json',
    ...(upload?{'X-Name':encodeURIComponent(data.name||'貼り付け画像')}:{})},
  body:upload?data:JSON.stringify(data)})
 const body=await res.json()
 if(!res.ok)throw Object.assign(Error(body.error),{status:res.status})
 if(action==='session')token=body.token
 return body
}
