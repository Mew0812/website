// Bundled in memory only, inside an isolated browser context.
const day=i=>new Date(Date.UTC(2026,11,23+i)).toISOString().slice(0,10)
const time=new Date().toISOString()
export async function todo({update}){
 await update(data=>{
  data.groups=['今日の準備','暮らし','自分の時間'].map((name,i)=>({name,id:'g'+i,color:['#a18bfa','#51c7bd','#f5a367'][i],collapsed:false}))
  data.tasks=['資料を作成する','週末の予定を確認する','買い物に行く','部屋を掃除する','読書をする','運動をする','図書館に本を返す','花の水やり','来週の献立を考える','散歩に出かける','机まわりを整える','旅行の計画を立てる','写真を整理する'].map((title,i)=>({
   id:'t'+i,title,groupId:'g'+Math.floor(i/2)%3,date:i<6?day(0):i<11?day(1+Math.floor((i-6)/2)):null,
   ...(i>=11?{someday:true}:{}),important:[0,2,6].includes(i),note:i===0?'見やすいグラフを添える':'',
   checklist:i===0?['構成を決める','図を用意する','全体を確認する'].map((title,j)=>({id:'s'+j,title,checked:j===0})):[],
   completed:i===3,createdAt:time,updatedAt:time,completedAt:i===3?time:null,order:i,deletedAt:null}))
  return data
 })
}
export async function habit({update}){
 await update(data=>{
  data.groups.push(...['朝の習慣','学びと運動','夜の習慣'].map((name,i)=>({name,id:'g'+i})))
  data.habits=['朝のストレッチ','部屋の片付け','読書','散歩','英語の勉強','日記','早寝'].map((name,i)=>{
   const group=data.groups[i<2?1:i<5?2:3],records={}
   for(let n=-82;n<=0;n++){
    if(!n){if(i<2||i===3)records[day(n)]='clear';continue}
    const r=(Math.abs(n*17+i*7+n*n)%29)
    if(r>4)records[day(n)]='clear';else if(r===1)records[day(n)]='skip'
   }
   return {id:'h'+i,records,history:[{from:day(-82),name,memo:'',group:group.id,groupName:group.name,frequency:{days:[0,1,2,3,4,5,6]},archived:false}]}
  })
  return data
 })
}
export async function diet({db,initialGoals}){
 const foods=[['ご飯','杯',234,4,0.5,56],['卵','個',76,6.2,5.2,0.2],['鶏むね肉','人前',165,31,3.6,0],['野菜サラダ','皿',65,2,3,8],['ヨーグルト','個',72,4,3,7],['バナナ','本',93,1,0.2,23],['味噌汁','杯',48,3,2,5]].map(([name,unit,kcal,p,f,c],i)=>{
  const nutrition={kcal,p,f,c}
  return {id:'food'+i,name,unit,weight:0,image:'',nutrition,input:nutrition,mode:'unit',favorite:i<2,archived:false,order:i}
 })
 await db.foods.bulkPut(foods)
 await db.sets.bulkPut([[0,1,6],[2,3,0],[4,5]].map((list,i)=>({id:'set'+i,name:['和朝食','チキンランチ','フルーツとヨーグルト'][i],items:list.map(j=>({id:foods[j].id,count:1})),order:i})))
 for(let n=-36;n<=0;n++){
  const date=day(n)
  await db.days.put({date,kind:n%3?'rest':'training',goals:initialGoals,completed:n!==0})
  await db.entries.bulkPut(foods.slice(0,n===0?6:7).map(({name,id,unit,nutrition},i)=>({date,foodId:id,name,unit,nutrition,count:n===0?(i===0?2:1):i<3?2+Math.abs(n+i)%3:1})))
 }
}
