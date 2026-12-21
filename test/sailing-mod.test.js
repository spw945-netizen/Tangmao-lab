import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seaAllowed,boatHome,steer,advance,sailingSaveKey} from '../src/seaPlay.js'
import {newGame,key} from '../src/game.js'
import {places} from '../src/journey.js'
import {alignLand} from '../src/atlas.js'
import {confirmation} from '../src/confirm.js'

test('sailboat is offered alongside the original fishing action without a pirate ship',()=>{
  const s=newGame(), [x,z]=places.harbor.land
  const host={dataset:{},style:{},querySelectorAll:()=>[]}
  alignLand(host,{x,z},s,false,false)
  assert.match(host.innerHTML,/data-act="boat"/)
  assert.match(host.innerHTML,/data-act="fishing"/)
  assert.ok(confirmation(s,'boat',null,''))
  assert.equal(s.ownsShip,false)
})

test('sailing uses its own progress key and leaves when changing pages',()=>{
  const entry=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
  assert.notEqual(key,sailingSaveKey)
  assert.match(entry,/sailingSaveKey as key/)
  assert.match(entry,/localStorage\.getItem\(key\)/)
  assert.match(entry,/localStorage\.setItem\(key,/)
  assert.match(entry,/current==='boat'&&pageName!=='boat'\)world\.setBoating\(false\)/)
  assert.match(entry,/page==='boat'\)\{show\(\)/)
})

test('ship can leave harbor, change course, stop, and wait for another tap',()=>{
  const boat={...boatHome}
  assert.ok(seaAllowed(boat.x,boat.z))
  assert.equal(steer(boat,NaN,5),false)
  assert.ok(steer(boat,-7.85,18))
  assert.ok(advance(boat,.05))
  assert.ok(boat.z>boatHome.z)
  assert.ok(boat.heading>boatHome.heading)
  steer(boat,-7,13)
  for(let i=0;i<100;i++)advance(boat,.05)
  assert.ok(Math.hypot(boat.x+7,boat.z-13)<.06)
  assert.equal(boat.target,null)
  assert.equal(advance(boat,.05),false)
})

test('west bridge, shipyard, beach, reef and both jetties stay off limits',()=>{
  for(const [x,z] of [[0,-14.95],[18,2],[-30,-14.95],[-17,5],[-23.45,5.3],[-11,5.5],[-3,8],[-5.2,-38.22]]){
    assert.equal(seaAllowed(x,z),false)
  }
  const boat={...boatHome}
  for(const [x,z] of [[-11,6.93],[0,-15],[-7.85,12],[25,19],[35,-20],[-60,-45],[-45,45],[0,12]]){
    steer(boat,x,z)
    for(let i=0;i<500&&boat.target;i++){
      const {x:px,z:pz}=boat
      advance(boat,3)
      assert.ok(seaAllowed(boat.x,boat.z))
      assert.ok(Math.hypot(boat.x-px,boat.z-pz)<=.24)
    }
  }
})
