/* Same-origin WebAssembly worker; no Python runtime. */
importScripts("clue-book.js");
let api, words, lookup, ready, target, humanSolved, active, startCount;
const indexes = new Map();
const indexNames = ['vamana','opportunistic','trail'];
const N = 34808;
async function fetchChecked(path) {
  const response = await fetch(path);
  if (!response.ok) throw Error(path + ': HTTP ' + response.status);
  return response;
}
async function data(name, ext='.bin.gz') {
  const bytes = new Uint8Array(await (await fetchChecked('data/' + name + ext)).arrayBuffer());
  if (bytes[0] !== 31 || bytes[1] !== 139) return bytes;
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
function vocabulary(bytes) {
  let prev = new Uint8Array(), i = 0;
  const result = [], utf8 = new TextDecoder('utf-8', {fatal:true});
  while (i < bytes.length) {
    const prefix = bytes[i++], end = bytes[i++];
    if (prefix > prev.length || i + end > bytes.length) throw Error('Invalid vocabulary');
    const word = new Uint8Array(prefix + end);
    word.set(prev.subarray(0,prefix));
    word.set(bytes.subarray(i,i+end),prefix);
    i += end; prev = word;
    result.push(utf8.decode(word));
  }
  return result;
}
function decodeCards(buf) {
  const mode=buf[0], count=buf[1];
  if (mode>2 || count<1 || count>8) throw Error('Invalid card header');
  const starts=new Uint16Array(api.memory.buffer,api.input_starts(),8);
  const degree=new Uint8Array(api.memory.buffer,api.input_degree(),N);
  const graph=new Uint16Array(api.memory.buffer,api.input_graph(),N*12);
  let p=2;
  function readId(){const w=buf[p]+256*buf[p+1];p+=2;return w;}
  for(let i=0;i<count;i++){starts[i]=readId();if(starts[i]>=N)throw Error('Invalid start');}
  const headerEnd=p, degreePos=p, lowPos=p+N,
    edgeCount=mode===2 ? buf.subarray(degreePos,lowPos).reduce((x,y)=>x+y,0) : 0,
    highPos=lowPos+edgeCount;
  let edge=0;
  for(let i=0;i<N;i++){
    const k=mode===2?buf[degreePos+i]:buf[p++]; degree[i]=k;
    if (!Number.isInteger(k)||k>12) throw Error('Invalid graph degree');
    let prior=i;
    for(let j=0;j<k;j++){
      let w;
      if(mode===2){w=buf[lowPos+edge]+256*buf[highPos+edge++];}
      else if(mode===0)w=readId();
      else{
        let v=0,shift=0,b;
        do {if(p>=buf.length || shift>=21)throw Error('Invalid delta');b=buf[p++];v|=(b&127)<<shift;shift+=7;}while(b&128);
        w=prior+((v>>1)^-(v&1));prior=w;
      }
      if(!Number.isInteger(w)||w<0||w>=N||w===i)throw Error('Invalid neighbor');
      graph[i*12+j]=w;
    }
  }
  if((mode===2?highPos+edgeCount:p)!==buf.length)throw Error('Invalid graph length');
  return {count, starts:Array.from(starts.subarray(0,count),i=>words[i])};
}
function card(word){
  const i=lookup.get(word), degree=new Uint8Array(api.memory.buffer,api.input_degree(),N)[i];
  return Array.from(new Uint16Array(api.memory.buffer,api.input_graph()+i*24,degree),id=>words[id]);
}
async function init() {
  const [module, vocab, vectors] = await Promise.all([
    fetchChecked('cards.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.instantiate(b)),
    data('vocab'), data('vectors'),
  ]);
  api = module.instance.exports;
  words = vocabulary(vocab); lookup = new Map(words.map((w,i) => [w,i]));
  if (words.length !== N || lookup.size !== N || vectors.byteLength !== N*225)
    throw Error('Invalid model lengths');
  new Uint8Array(api.memory.buffer).set(vectors,api.input_vectors());
  if (!api.init()) throw Error('Invalid vectors');
}
function readWords(pointer, count) {
  return Array.from(new Uint16Array(api.memory.buffer,pointer,count), id => words[id]);
}
async function selectIndex(index) {
  if (!indexNames.includes(index)) throw Error('Invalid index');
  if (active !== index) {
    if(!indexes.has(index))indexes.set(index,await data(index,'.cards.gz'));
    const graph = indexes.get(index);
    startCount = decodeCards(graph);
    active = index;
  }
  return startCount.starts;
}
// Read only the player's already-displayed order; clue scoring never uses the target.
function getClues(d, focus) {
  if (humanSolved || !d.words.length || !['linked','annotated'].includes(d.mode)) return null;
  const order = readWords(api.output_human(), d.words.length);
  const book = ClueBook.build(order, card, focus, d.mode,
    (a,b) => api.association_bin(lookup.get(a),lookup.get(b)));
  return {...book, order};
}
let queue=Promise.resolve();
self.onmessage=({data})=>{queue=queue.then(()=>handle(data));};
async function handle(d) {
  const emit=(kind, extra={})=>postMessage({kind,epoch:d.epoch,...extra});
  try {
    if (d.kind === 'init') {
      await (ready = init());
      emit('ready');
      return;
    }
    await ready;
    if (d.kind === 'new') {
      const id = d.id ?? crypto.getRandomValues(new Uint32Array(1))[0] % N;
      if (!Number.isInteger(id) || id < 0 || id >= N) throw Error('Invalid target ID');
      target = id;
      humanSolved = false;
      api.new_game(id);
      const counts={};
      for(const index of indexNames){
        await selectIndex(index);
        counts[index]=api.solve(startCount.count);
        if(!counts[index] || counts[index]>N)throw Error('Solver could not finish');
        if(new Uint16Array(api.memory.buffer,api.output_trace(),counts[index]).at(-1)!==target)
          throw Error('Wrong final guess');
      }
      emit('new',{counts});
    } else if (d.kind === 'cards') {
      const starts=await selectIndex(d.index);
      const focus=d.focus ?? starts[0];
      const candidates=new Set([...starts,...d.words,focus,...card(focus)]);
      const clues=getClues(d,focus);
      if(clues){
        for(const row of clues.rows)candidates.add(row.word);
        if(clues.bridge)candidates.add(clues.bridge.word);
      }
      const cards=Array.from(candidates,w=>[w,card(w)]);
      emit('cards',{starts,focus,cards,clues,revision:d.revision});
    } else if (d.kind === 'give-up') {
      humanSolved = true;
      emit('give-up',{answer:words[target]});
    } else if (d.kind === 'guess') {
      if (humanSolved) throw Error('The game already ended');
      const id = lookup.get(d.guess);
      if (id === undefined) emit('unknown',{word:d.guess});
      else {
        const n = api.human_guess(id);
        humanSolved = id === target;
        emit('guess',{solved:humanSolved, word:d.guess, similarity:api.get_similarity(id), proximity:api.get_proximity(id)});
      }
    } else if (d.kind === 'bot') {
      await selectIndex(d.index);
      const count = api.solve(startCount.count);
      if (!count || count > N) throw Error('Solver could not finish');
      const trace = readWords(api.output_trace(),count);
      if (trace.at(-1) !== words[target]) throw Error('Wrong final guess');
      emit('bot',{answer:words[target],trace});
    }
  } catch (error) {
    emit('error',{error:String(error), operation:d.kind, revision:d.revision});
  }
};
