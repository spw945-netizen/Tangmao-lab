// 小帆船自由航行，改编自 Ray512512 的 PR #3。共用实际海岸线，避免渲染和碰撞漂移。
import {shore, coastLimit} from './terrain.js'

export const sailingSaveKey='paw-island.mod.sailing.v1'
export const SEA={minX:-44,maxX:32,minZ:-46,maxZ:32}
export const WATER_Y=-.31
export const boatHome=Object.freeze({x:-7.851,z:6.93,heading:.307})

// 船身离雾桥、船坞、海盗船、两座码头、礁石保留间距。
const blocks=[
  [-38.7,-22.2,-17.25,-12.65],
  [-21,-14.2,2.1,7.6],
  [-27.6,-19.3,2.5,8.1],
  [-13.85,-8.15,1.1,9.85],
  [-6.15,-1,3.5,9.7],
  [-7.6,-2.8,-40.8,-36]
]

export function seaAllowed(x,z){
  return Number.isFinite(x)&&Number.isFinite(z)&&
    x>=SEA.minX&&x<=SEA.maxX&&z>=SEA.minZ&&z<=SEA.maxZ&&
    shore(x,z)>=coastLimit(x,z)+.5&&
    !blocks.some(([left,right,back,front])=>x>left&&x<right&&z>back&&z<front)
}

export function steer(boat,x,z){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false
  boat.target={x:Math.max(SEA.minX,Math.min(x,SEA.maxX)),z:Math.max(SEA.minZ,Math.min(z,SEA.maxZ))}
  return true
}

// 每步限制位移，撞岸时只允许沿障碍向目标滑动，不能瞬移穿过码头。
export function advance(boat,dt){
  if(!boat.target||!Number.isFinite(dt)||dt<=0)return false
  const dx=boat.target.x-boat.x,dz=boat.target.z-boat.z,d=Math.hypot(dx,dz)
  if(d<.06){boat.target=null;return false}
  const step=Math.min(d,3.3*Math.min(dt,.072)),mx=dx/d*step,mz=dz/d*step
  const candidates=[[mx,mz],[mx,0],[0,mz]]
  const vector=candidates.find(([a,b])=>Math.hypot(a,b)>1e-5&&seaAllowed(boat.x+a,boat.z+b))
  if(!vector){boat.target=null;return false}
  const [a,b]=vector
  const delta=Math.atan2(b,a)-boat.heading
  boat.heading+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*7)
  boat.x+=a;boat.z+=b
  return true
}
