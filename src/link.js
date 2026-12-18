// Row-major cell numbers are used for selections. Paths use [column, row]
// centres, with a single free ring outside the board for going around edges.
const legacyPictures = [
  'dog','berry','duck','bunny','fish','cat','leaf','ball',
  'corn','bow','fox','shell','carrot','cookie','water','bee'
]

const legacyLevels = [
  [4,3,3], [4,3,4], [4,3,5],
  [4,4,5], [4,4,6],
  [5,4,6], [5,4,7], [5,4,8],
  [6,4,8], [6,4,9], [6,4,10],
  [6,5,10], [6,5,11], [6,5,12],
  [6,6,12], [7,6,13], [7,6,14],
  [8,6,14], [8,6,15], [8,6,16]
].map(([cols,rows,kinds],i)=>({level:i+1,cols,rows,kinds}))

const pictures = [
  'dog','cat','bunny','fox','parrot','penguin',
  'berry','fish','corn','carrot','cookie','apple',
  'leaf','yarn','wood','shell','water','seed',
  'duck','ball','bow','bee','frisbee','scarf','flower','cape',
  'clam','crab','moonShell','razor','kingRazor','octopus',
  'salad','soup','rice','cake','noodles','royal','bento',
  'garden','math','map','shop','paw','star','heart','coin',
  'house','gift','bag','basket','bubbles','shovel',
  'kitchen','bed','outside','robot','dogCan'
]

// Each size spans several stages. Later stages of the same size favour
// longer, more indirect connections. A picture has exactly one partner.
export const linkLevels = [
  [2,2,1], [2,3,2], [3,4,2], [4,4,2], [5,4,3], [6,5,3],
  [6,6,3], [7,6,2], [8,6,3], [8,7,3], [8,8,2], [9,8,3],
  [10,8,1]
].flatMap(([cols,rows,count])=>Array.from({length:count},()=>({cols,rows,kinds:cols*rows/2})))
  .map((spec,i)=>({level:i+1,...spec}))

export function linkPath({cols,rows,tiles}, a, b) {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a===b ||
      a<0 || b<0 || a>=tiles.length || b>=tiles.length ||
      tiles[a]==null || tiles[a]!==tiles[b]) return null
  const start = [a%cols, Math.floor(a/cols)]
  const end = [b%cols, Math.floor(b/cols)]
  const [sx,sy] = start, [tx,ty] = end
  const free = (x,y)=>x<0 || x>=cols || y<0 || y>=rows || tiles[y*cols+x]==null
  function horizontal(x,u,y) {
    for (let i=Math.min(x,u)+1; i<Math.max(x,u); i++) if (!free(i,y)) return false
    return true
  }
  function vertical(y,v,x) {
    for (let i=Math.min(y,v)+1; i<Math.max(y,v); i++) if (!free(x,i)) return false
    return true
  }
  if ((sy===ty && horizontal(sx,tx,sy)) || (sx===tx && vertical(sy,ty,sx))) return [start,end]
  if (sx!==tx && sy!==ty) {
    if (free(tx,sy) && horizontal(sx,tx,sy) && vertical(sy,ty,tx)) return [start,[tx,sy],end]
    if (free(sx,ty) && vertical(sy,ty,sx) && horizontal(sx,tx,ty)) return [start,[sx,ty],end]
  }
  // Two bends can only make H-V-H or V-H-V. Prefer the shortest detour.
  let best=null, distance=Infinity
  if (sy!==ty) for (let x=-1; x<=cols; x++) {
    const d=Math.abs(sx-x)+Math.abs(tx-x)+Math.abs(ty-sy)
    if (d>=distance || !free(x,sy) || !free(x,ty)) continue
    if (horizontal(sx,x,sy) && vertical(sy,ty,x) && horizontal(x,tx,ty)) {
      distance=d
      best=[start,[x,sy],[x,ty],end]
    }
  }
  if (sx!==tx) for (let y=-1; y<=rows; y++) {
    const d=Math.abs(sy-y)+Math.abs(ty-y)+Math.abs(tx-sx)
    if (d>=distance || !free(sx,y) || !free(tx,y)) continue
    if (vertical(sy,y,sx) && horizontal(sx,tx,y) && vertical(y,ty,tx)) {
      distance=d
      best=[start,[sx,y],[tx,y],end]
    }
  }
  return best
}

export function removePair(board,a,b) {
  const path=linkPath(board,a,b)
  if (path) board.tiles[a]=board.tiles[b]=null
  return path
}

export const isCleared = board=>board.tiles.every(tile=>tile==null)
export const isStuck = board=>!isCleared(board) && !findPair(board)

// Partial saves can have holes or even be stuck. Reject impossible tile
// counts, but leave the shuffle button available to rescue a blocked save.
function validLayout(board,legacy) {
  if (!board || Array.isArray(board) || !Number.isInteger(board.level)) return false
  const spec=(legacy ? legacyLevels : linkLevels)[board.level-1]
  if (!spec || board.cols!==spec.cols || board.rows!==spec.rows ||
      !Array.isArray(board.tiles) || board.tiles.length!==spec.cols*spec.rows) return false
  const counts=new Map()
  for (const tile of board.tiles) {
    if (tile===null) continue
    const id=(legacy ? legacyPictures : pictures).indexOf(tile)
    if (id===-1 || (legacy && id>=spec.kinds)) return false
    const n=(counts.get(tile)||0)+1
    // The original deck cycled through the stage's prefix of 16 pictures.
    const limit=legacy ? 2*Math.ceil((board.tiles.length/2-id)/spec.kinds) : 2
    if (n>limit) return false
    counts.set(tile,n)
  }
  return counts.size>0 && [...counts.values()].every(n=>n%2===0)
}
export const validBoard=board=>validLayout(board,false)
export const validLegacyBoard=board=>validLayout(board,true)

function mix(list,rng) {
  for (let i=list.length-1; i>0; i--) {
    const j=Math.min(i,Math.floor(rng()*(i+1)))
    const temp=list[j]
    list[j]=list[i]
    list[i]=temp
  }
  return list
}

function occupied(board) {
  const cells=[]
  board.tiles.forEach((tile,i)=>{ if (tile!=null) cells.push(i) })
  return cells
}

function scan(board,cells) {
  for (let i=0; i<cells.length; i++) {
    const a=cells[i]
    for (let j=i+1; j<cells.length; j++) {
      const b=cells[j]
      if (board.tiles[a]===board.tiles[b] && linkPath(board,a,b)) return [a,b]
    }
  }
  return null
}

// Hints follow the known solution while possible. This is only a cache:
// restored boards and players who choose a different order can always scan.
const solutions = new WeakMap()
export function findPair(board) {
  const planned=solutions.get(board)
  if (planned) for (const [a,b] of planned) {
    if (board.tiles[a]!=null && linkPath(board,a,b)) return [a,b]
  }
  return scan(board,occupied(board))
}

// Walk unordered pairs in random cyclic order. Sample several legal moves
// to avoid simply filling one row at a time. If no distant pair works, the
// top tiles of any two columns always connect around the outer border. A
// single column always has a straight move between consecutive tiles.
function chooseCells(mask,rng,easy) {
  const cells=mix(occupied(mask),rng)
  const {cols,level=1}=mask
  const target=3+level/4
  const samples=2+Math.ceil(level*.6)
  let adjacent=null,best=null,bestScore=-Infinity,seen=0
  for(let gap=1;gap<=cells.length/2;gap++){
    const limit=gap*2===cells.length ? gap : cells.length
    for(let i=0;i<limit;i++){
      const a=cells[i],b=cells[(i+gap)%cells.length]
      const dx=Math.abs(a%cols-b%cols),dy=Math.abs(Math.floor(a/cols)-Math.floor(b/cols))
      if(dx+dy===1){
        if(easy)return [a,b]
        adjacent??=[a,b]
        continue
      }
      const path=linkPath(mask,a,b)
      if(!path)continue
      const bends=path.length-2
      const score=Math.min(dx+dy,target)/target + (dx&&dy ? 1 : 0) + bends*(level-6)/32
      if(score>bestScore){
        bestScore=score
        best=[a,b]
      }
      if(!easy && ++seen>=samples)return best
    }
  }
  return best||adjacent
}

// Plan a legal clearing sequence on the occupied shape before dealing faces.
// With one pair per picture, choosing any other legal match early can only
// clear more space for the remaining moves. No retries or hidden reshuffle.
function deal(shape,pairs,rng) {
  const board={...shape,tiles:Array(shape.tiles.length).fill(null)}
  const mask={...shape,tiles:shape.tiles.map(t=>t==null?null:true)}
  const plan=[]
  mix(pairs,rng)
  const warmup=board.level<=3 ? 2 : board.level<=9 ? 1 : 0
  for(const picture of pairs){
    const [a,b]=chooseCells(mask,rng,plan.length<warmup)
    plan.push([a,b])
    mask.tiles[a]=mask.tiles[b]=null
    board.tiles[a]=board.tiles[b]=picture
  }
  // A shuffle should change the layout whenever two different pictures remain.
  if (board.tiles.every((v,i)=>v===shape.tiles[i])) {
    const other=pairs.findIndex(t=>t!==pairs[0])
    if (other!==-1) {
      for (const i of plan[0]) board.tiles[i]=pairs[other]
      for (const i of plan[other]) board.tiles[i]=pairs[0]
    }
  }
  solutions.set(board,plan)
  return board
}

export function createBoard(level=1,rng=Math.random) {
  const spec=linkLevels[Number(level)-1]
  if (!spec) throw new RangeError('关卡应在 1 到 '+linkLevels.length+' 之间')
  const {cols,rows,kinds}=spec
  const pairs=mix([...pictures],rng).slice(0,kinds)
  return deal({level:spec.level,cols,rows,tiles:Array(cols*rows).fill(true)},pairs,rng)
}

export function shuffleBoard(board,rng=Math.random) {
  const unmatched=new Set(),pairs=[]
  for (const tile of board.tiles) {
    if (tile==null) continue
    if (unmatched.delete(tile)) pairs.push(tile)
    else unmatched.add(tile)
  }
  if (unmatched.size) throw new RangeError('图案必须成对')
  return deal(board,pairs,rng)
}
