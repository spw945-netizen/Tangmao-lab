import test from 'node:test'
import assert from 'node:assert/strict'
import {
  linkLevels, createBoard, validBoard, validLegacyBoard, linkPath, findPair, isStuck,
  isCleared, removePair, shuffleBoard
} from '../src/link.js'
import {icon} from '../src/icons.js'

function seeded(n) {
  return ()=> (n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296
}

function board(...lines) {
  return {cols:lines[0].length,rows:lines.length,tiles:[...lines.join('')].map(v=>v==='.'?null:v)}
}

function checkPath(b,a,c,path) {
  const point=i=>[i%b.cols,Math.floor(i/b.cols)]
  assert.deepEqual(path[0],point(a))
  assert.deepEqual(path.at(-1),point(c))
  assert.ok(path.length>=2 && path.length<=4)
  let previous
  for (let j=1; j<path.length; j++) {
    const [x,y]=path[j-1], [u,v]=path[j]
    assert.ok(Number.isInteger(u) && Number.isInteger(v))
    assert.ok(u>=-1 && u<=b.cols && v>=-1 && v<=b.rows)
    assert.notEqual(x===u,y===v,'segment must change exactly one coordinate')
    assert.notEqual(previous,x===u,'consecutive segments must turn')
    previous=x===u
    const dx=Math.sign(u-x), dy=Math.sign(v-y)
    for (let k=1; k<=Math.abs(u-x)+Math.abs(v-y); k++) {
      const px=x+k*dx, py=y+k*dy
      if (px<0 || py<0 || px>=b.cols || py>=b.rows) continue
      const cell=py*b.cols+px
      if (cell!==c) assert.equal(b.tiles[cell],null,'path crosses another tile')
    }
  }
}

test('straight lines, open corners and two-turn paths inside the grid',()=>{
  assert.deepEqual(linkPath(board('a..a'),0,3),[[0,0],[3,0]])
  assert.deepEqual(linkPath(board('a','.','a'),0,2),[[0,0],[0,2]])
  assert.deepEqual(linkPath(board('ax','.a'),0,3),[[0,0],[0,1],[1,1]])
  const b=board('a..x','....','x..a')
  const path=linkPath(b,0,11)
  assert.equal(path.length,4)
  checkPath(b,0,11,path)
  for (const [x,y] of path) assert.ok(x>=0 && x<b.cols && y>=0 && y<b.rows)
})

test('the path can run outside any of the four edges',()=>{
  for (const [a,b,p,q] of [
    [0,2,[0,-1],[2,-1]],[6,8,[0,3],[2,3]],
    [0,6,[-1,0],[-1,2]],[2,8,[3,0],[3,2]]
  ]) {
    const grid=board('xxx','xxx','xxx')
    grid.tiles[a]=grid.tiles[b]='dog'
    const path=linkPath(grid,a,b)
    assert.deepEqual(path.slice(1,-1),[p,q])
    checkPath(grid,a,b,path)
  }
})

test('blocked, mismatched, empty and invalid selections leave the board alone',()=>{
  const b=board('ab.','ba.')
  const before=structuredClone(b)
  for (const [a,c] of [[0,4],[1,3],[0,1],[0,0],[2,5],[2,1],[-1,0],[0,6],[.5,4],['0',4]]) {
    assert.equal(linkPath(b,a,c),null)
    assert.equal(removePair(b,a,c),null)
    assert.deepEqual(b,before)
  }
  assert.equal(findPair(b),null)
  assert.ok(isStuck(b))
  assert.equal(isCleared(b),false)
})

test('a successful selection clears exactly two cells and cannot be reused',()=>{
  const b=board('aba','.b.')
  const expected=linkPath(b,0,2)
  assert.deepEqual(removePair(b,0,2),expected)
  assert.deepEqual(b.tiles,[null,'b',null,null,'b',null])
  assert.equal(removePair(b,0,2),null)
  assert.ok(removePair(b,...findPair(b)))
  assert.equal(findPair(b),null)
  assert.ok(isCleared(b))
  assert.equal(isStuck(b),false)
})

// Independent oracle: walk the padded grid one step at a time. Track facing
// as well as position because the next step might use up the last turn.
function fewestTurns(b,a,c) {
  const directions=[[0,1],[1,0],[0,-1],[-1,0]]
  const queue=[[a%b.cols,Math.floor(a/b.cols),-1,0]]
  const best=new Map()
  let result=Infinity
  for (let head=0; head<queue.length; head++) {
    const [x,y,dir,used]=queue[head]
    for(let d=0;d<4;d++) {
      const turns=used+Number(dir!==-1 && dir!==d)
      if(turns>2 || turns>=result)continue
      const u=x+directions[d][0], v=y+directions[d][1]
      if (u< -1 || v< -1 || u>b.cols || v>b.rows)continue
      if(u>=0 && v>=0 && u<b.cols && v<b.rows) {
        const index=v*b.cols+u
        if(index===c){result=turns;continue}
        if(b.tiles[index]!=null)continue
      }
      const key=((v+1)*(b.cols+2)+u+1)*4+d
      if(best.get(key)<=turns)continue
      best.set(key,turns)
      queue.push([u,v,d,turns])
    }
  }
  return result
}

test('all 4,608 three-by-three cases agree with an independent grid search',()=>{
  for(let a=0;a<9;a++)for(let c=a+1;c<9;c++)for(let mask=0;mask<128;mask++){
    const b=board('...','...','...')
    let bit=0
    for(let j=0;j<9;j++) {
      if(j===a || j===c)b.tiles[j]='dog'
      else if(mask&(1<<bit++))b.tiles[j]='duck'
    }
    const path=linkPath(b,a,c)
    assert.equal(path?path.length-2:Infinity,fewestTurns(b,a,c))
    if(path)checkPath(b,a,c,path)
  }
})

function solve(b) {
  let left=b.tiles.filter(t=>t!==null).length
  while(left>0) {
    assert.equal(isStuck(b),false)
    const pair=findPair(b)
    assert.ok(pair)
    const [a,c]=pair
    assert.equal(b.tiles[a],b.tiles[c])
    const path=linkPath(b,a,c)
    checkPath(b,a,c,path)
    assert.deepEqual(removePair(b,a,c),path)
    left-=2
  }
  assert.equal(isCleared(b),true)
  assert.equal(isStuck(b),false)
  assert.equal(findPair(b),null)
}

test('thirty levels start at 2x2 and grow to 80 tiles with only one pair of each picture',()=>{
  assert.equal(linkLevels.length,30)
  assert.deepEqual(linkLevels[0],{level:1,cols:2,rows:2,kinds:2})
  assert.deepEqual(linkLevels.at(-1),{level:30,cols:10,rows:8,kinds:40})
  let width=2,height=2
  const pool=new Set()
  for(const [i,spec] of linkLevels.entries()) {
    assert.equal(spec.level,i+1)
    assert.ok(spec.cols>=width && spec.cols<=10)
    assert.ok(spec.rows>=height && spec.rows<=8)
    width=spec.cols;height=spec.rows
    const b=createBoard(spec.level,seeded(i+1))
    assert.ok(validBoard(b))
    assert.equal(b.tiles.length,width*height)
    const faces=new Set(b.tiles)
    assert.equal(faces.size,spec.kinds)
    assert.equal(spec.kinds*2,b.tiles.length)
    for(const tile of faces){
      pool.add(tile)
      assert.equal(b.tiles.filter(other=>tile===other).length,2)
    }
    const other=new Set(createBoard(spec.level,seeded(9742+i)).tiles)
    assert.notDeepEqual(other,faces,'different random seeds should draw different pictures')
  }
  assert.equal(pool.size,58)
  // Unknown icon names silently become a paw. Check the actual drawing too.
  const images=[...pool].map(tile=>icon(tile).replace(/paw\d+-/g,''))
  assert.equal(new Set(images).size,pool.size)
  for(const invalid of [0,31,1.5,NaN]) assert.throws(()=>createBoard(invalid),RangeError)
})

test('later stages steer matches away from adjacent cells and require more turns',()=>{
  let early=0,late=0
  for(const {level,kinds} of linkLevels){
    for(let i=0;i<4;i++){
      const b=createBoard(level,seeded(2938+i))
      let adjacent=0,turns=0
      for(let j=0;j<kinds;j++){
        const [a,c]=findPair(b)
        const dx=Math.abs(a%b.cols-c%b.cols),dy=Math.abs(Math.floor(a/b.cols)-Math.floor(c/b.cols))
        if(dx+dy===1)adjacent++
        turns+=removePair(b,a,c).length-2
      }
      // Only a final 2x2 block can force two neighbours, apart from warm-ups.
      assert.ok(adjacent<=2+(level<=3?2:level<=9?1:0))
      if(level===1)early+=turns/kinds
      if(level===30)late+=turns/kinds
    }
  }
  assert.ok(late>early)
  assert.ok(late/4>1.5)
})

test('any legal choice remains solvable after saving without the planned solution',()=>{
  for(const {level} of linkLevels){
    const b=JSON.parse(JSON.stringify(createBoard(level,seeded(804+level))))
    while(!isCleared(b)){
      const first=findPair(b)
      assert.ok(first)
      // Search backwards so play does not just follow the default hint order.
      let chosen=null
      for(let i=b.tiles.length-1;i>=0&&!chosen;i--){
        if(!b.tiles[i])continue
        const j=b.tiles.indexOf(b.tiles[i])
        if(linkPath(b,i,j))chosen=[i,j]
      }
      assert.ok(chosen)
      assert.ok(removePair(b,...chosen))
    }
  }
})

test('legacy saves use their original 20 stage dimensions and per-picture deck limits',()=>{
  const old=['dog','berry','duck','bunny','fish','cat','leaf','ball',
    'corn','bow','fox','shell','carrot','cookie','water','bee']
  const layouts=[
    [4,3,3],[4,3,4],[4,3,5],[4,4,5],[4,4,6],[5,4,6],[5,4,7],[5,4,8],
    [6,4,8],[6,4,9],[6,4,10],[6,5,10],[6,5,11],[6,5,12],[6,6,12],
    [7,6,13],[7,6,14],[8,6,14],[8,6,15],[8,6,16]
  ]
  for(const [i,[cols,rows,kinds]] of layouts.entries()){
    const tiles=Array.from({length:cols*rows},(_,j)=>old[Math.floor(j/2)%kinds])
    const b={level:i+1,cols,rows,tiles}
    assert.equal(validLegacyBoard(b),true)
    assert.equal(validBoard(b),false)
    assert.equal(validLegacyBoard(createBoard(i+1,seeded(i))),false)
    const changed=first=>({...b,tiles:[first,first,...tiles.slice(2)]})
    assert.equal(validLegacyBoard(changed(old[kinds]||'robot')),false)
    assert.equal(validLegacyBoard(changed('berry')),false,'excess copies of a legal face')
    assert.equal(validLegacyBoard(changed(null)),true)
    assert.equal(validLegacyBoard({...b,tiles:[null,...tiles.slice(1)]}),false)
    assert.equal(validLegacyBoard({...b,cols:cols+1}),false)
    assert.equal(validLegacyBoard({...b,level:21}),false)
  }
})

test('generated and reshuffled boards can be cleared completely, even with fixed RNG',()=>{
  for(const {level} of linkLevels)for(const rng of [()=>0,()=>.999999,seeded(level),seeded(2026)]) {
    const b=createBoard(level,rng)
    const before=structuredClone(b)
    const shuffled=shuffleBoard(b,rng)
    assert.deepEqual(b,before)
    assert.notDeepEqual(shuffled.tiles,b.tiles)
    assert.ok(validBoard(shuffled))
    solve(b)
    solve(shuffled)
  }
})

test('stuck saves may be restored and shuffled without filling holes or changing inventory',()=>{
  const b={level:11,cols:6,rows:5,tiles:Array(30).fill(null)}
  b.tiles[0]=b.tiles[7]='dog'
  b.tiles[1]=b.tiles[6]='duck'
  assert.ok(validBoard(b))
  assert.ok(isStuck(b))
  const shuffled=shuffleBoard(b,seeded(5))
  assert.ok(validBoard(shuffled))
  assert.deepEqual(shuffled.tiles.map(Boolean),b.tiles.map(Boolean))
  assert.deepEqual([...shuffled.tiles].sort(),[...b.tiles].sort())
  assert.ok(isStuck(b))
  solve(shuffled)
  assert.equal(validBoard(shuffled),false)
})

test('saved boards need a matching level, legal icons and at least one complete pair',()=>{
  const b=createBoard(3,seeded(52))
  const copy=JSON.parse(JSON.stringify(b))
  assert.ok(validBoard(copy))
  assert.ok(findPair(copy))
  const invalid=[
    null,undefined,[],{}, {...b,level:0},{...b,level:31},{...b,level:'3'},{...b,level:4},
    {...b,cols:3},{...b,rows:4},{...b,tiles:{}},{...b,tiles:b.tiles.slice(1)},
    {...b,tiles:Array(b.tiles.length)},{...b,tiles:b.tiles.map(()=>null)}
  ]
  invalid.push({...b,tiles:b.tiles.map(()=>b.tiles[0])})
  for(const bad of [0,false,undefined,'','__proto__','made-up','<b>',['dog']]) {
    invalid.push({...b,tiles:b.tiles.map(()=>bad)})
  }
  for(const v of invalid)assert.equal(validBoard(v),false)
  copy.tiles[0]=null
  assert.equal(validBoard(copy),false)
  assert.throws(()=>shuffleBoard(copy),RangeError)
})
