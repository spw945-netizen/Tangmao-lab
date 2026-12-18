import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cacheKeys,clearCache} from '../src/cache.js'
import {key} from '../src/game.js'

test('cache clearing removes the island save, parent settings and play clock only',()=>{
  const data=new Map([
    [key,'{"version":1}'],
    ['paw.public.family.v1','{"limit":10}'],
    ['paw.public.minutes.v1','{"day":"2026-12-17","ranges":[]}'],
    ['other.app','keep me'],
  ])
  const storage={
    getItem:k=>data.has(k)?data.get(k):null,
    removeItem:k=>{data.delete(k)},
  }
  assert.deepEqual(cacheKeys,[key,'paw.public.family.v1','paw.public.minutes.v1'])
  assert.equal(clearCache(storage),true)
  assert.equal(data.has(key),false)
  assert.equal(data.has('paw.public.family.v1'),false)
  assert.equal(data.has('paw.public.minutes.v1'),false)
  assert.equal(data.get('other.app'),'keep me')
})

test('cache clearing reports when storage refuses removal',()=>{
  const storage={removeItem(){throw Error('denied')}}
  assert.equal(clearCache(storage),false)
  assert.equal(clearCache(null),false)
})
