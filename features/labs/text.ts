export const tokens = (s:string) => s.match(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)??[]
export const bytes = (s:string) => Array.from(new TextEncoder().encode(s), n=>n.toString(16).padStart(2,'0'))

export function softmax(logits:number[],temp=1) {
  const max=Math.max(...logits)
  const exp=logits.map(x=>Math.exp((x-max)/temp))
  const total=exp.reduce((s,x)=>s+x,0)
  return exp.map(x=>x/total)
}

// Six features selected for illustration. Similar example words share coordinates.
const lexicon = [
  'кот кошка котёнок котенок кота коту кошку кошке котик котом cat kitten kitty dog puppy пёс щенок собака',
  'птица птицу птицей птицы птичка птичку воробей воробья bird sparrow голубь голубя',
  'увидел увидела видит смотрит заметил заметила наблюдает заметив смотрел sees saw watches watched noticed',
  'пошёл пошел пошла идёт идет побежал бежит летит улетела улетел вспорхнула follows followed ran went flew flies',
  'ней ним она он его её за и на к в а по the a it her him and then he she after to up',
  '. , ! ? : — - …'
].map(s=>s.split(' '))
export function vector(word:string) {
  const token=word.toLowerCase(), group=lexicon.findIndex(row=>row.includes(token))
  if(group>=0) return lexicon.map((_,j)=>j===group?2.4:(group<2 && j<2)?.6:0)
  let h=79
  for(const char of token)h=(Math.imul(h,31)+char.codePointAt(0)!)>>>0
  return lexicon.map(()=>{
    h=(Math.imul(h,1664525)+1013904223)>>>0
    return (h/4294967296-.5)*2.8
  })
}

export function attention(words:string[],causal:boolean,temp:number) {
  const inputs=words.map(vector)
  const weights=inputs.map((q,i)=>softmax(inputs.map((k,j)=>
    causal&&j>i ? -Infinity : q.reduce((s,x,n)=>s+x*k[n],0)/Math.sqrt(q.length)
  ),temp))
  const outputs=weights.map(w=>lexicon.map((_,j)=>w.reduce((s,p,i)=>s+p*inputs[i][j],0)))
  return {inputs,weights,outputs}
}

export type Corpus=Map<string,Map<string,number>>
const key=(history:string[],n:number)=>n?history.slice(-n).join(' '):''
export function trainCorpus(text:string): Corpus {
  const all=tokens(text)
  const bank:Corpus=new Map()
  // Last token wraps around, to keep small examples going indefinitely.
  for(let i=0;i<all.length;i++)for(let n=0;n<=Math.min(2,all.length);n++){
    const ctx=key([all[(i-2+all.length*2)%all.length],all[(i-1+all.length)%all.length]],n)
    const row=bank.get(ctx)??new Map<string,number>()
    row.set(all[i],(row.get(all[i])??0)+1)
    bank.set(ctx,row)
  }
  return bank
}

export function predict(bank:Corpus,history:string[],order:number,temp:number) {
  let n=Math.min(order,history.length)
  while(n&&!bank.has(key(history,n)))n--
  const context=key(history,n)
  const row=Array.from(bank.get(context)??[]).sort((a,b)=>b[1]-a[1])
  const probs=softmax(row.map(([,c])=>Math.log(c)),temp)
  const choices=row.map(([token,count],i)=>({token,count,p:probs[i]}))
  return {context,choices}
}

export function draw(choices:{token:string,p:number}[],rand:number) {
  for(const {token,p} of choices) {
    rand-=p
    if(rand<0)return token
  }
  return choices[choices.length-1]?.token
}

export function asText(words:string[]) {
  return words.join(' ').replace(/ ([.,?!…:;)])/gu,'$1').replace(/\( /gu,'(')
}

export const initialText=[
  'Кот увидел птицу и тихо пошёл за ней.',
  'The cat saw a bird and quietly followed it.'
]
export const samples=[
  'Город слушает море. Город смотрит на звёзды. Море отражает звёзды. Город слушает ветер. Ветер качает огни. Город засыпает. Ночь стирает границы. Море засыпает. Город слушает шум прибоя. Море зовёт ветер. Ветер зовёт ночь. Город слушает море.',
  'The city listens to the sea. The city watches the stars. The sea reflects the stars. The city listens to the wind. The wind stirs the lights. The city sleeps. Night erases the horizon. The sea sleeps. The city listens to the waves. The sea calls the wind. The wind calls the night. The city listens to the sea.'
]
