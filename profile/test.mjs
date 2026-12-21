import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activityFromCalendar,fetchActivity,fetchSong,update} from './data.mjs';
import {design} from './design.mjs';
const config=JSON.parse(readFileSync(new URL('config.json',import.meta.url)));
const state=JSON.parse(readFileSync(new URL('state.json',import.meta.url)));
const date=new Date('2026-12-06T14:00:00Z');
const calendar=(counts)=>({totalContributions: counts.reduce((x,y)=>x+y,0),weeks:[{contributionDays:counts.map((count,i)=>({contributionCount:count,date:'2026-12-0'+(i+1)}))}]});
const github={data:{user:{contributionsCollection:{contributionCalendar:calendar([3,5,0,1,1,1])},repositories:{nodes:[{name:'shidot3m',isFork:false},{name:'aniplayer',isFork:false},{name:'tenselab',isFork:true}]}}}};
const lastfm={toptracks:{track:[{name:'a & b',artist:{name:'<test>'}}]}};
const reply=body=>({ok:true,json:async()=>body});
test('Streak ending yesterday is still current',()=>{
  const a=activityFromCalendar(calendar([1,1,1,0,2,0]),date);
  assert.deepEqual([a.total,a.current,a.best],[5,1,3]);
});
test('Fully inactive dates and consecutive days',()=>{
  for(const [counts,cur,best] of [[[0,0,0,0,0,0],0,0],[[0,0,2,1,1,3],4,4],[[3,0,0,0,0,0],0,1]]) {
    const a=activityFromCalendar(calendar(counts),date);
    assert.deepEqual([a.current,a.best],[cur,best]);
  }
});
test('GraphQL request and validation',async()=>{
  const a=await fetchActivity('shidot3m','test', async (url,opt)=>{
    assert.equal(new URL(url).hostname,'api.github.com');
    assert.equal(JSON.parse(opt.body).variables.login,'shidot3m');
    return reply(github);
  },date);
  assert.equal(a.current,3);
  assert.equal(a.total,11);
  await assert.rejects(fetchActivity('shidot3m','test', async()=>reply({errors:[{}]})));
});
test('Last.fm top track, empty week and error',async()=>{
  assert.equal((await fetchSong('test','test',async url=>{
    assert.equal(url.searchParams.get('period'),'7day');return reply(lastfm);
  })).title,'a & b');
  assert.equal(await fetchSong('test','test',async()=>reply({toptracks:{track:[]}})),null);
  await assert.rejects(fetchSong('test','test',async()=>reply({error:10})));
});
test('Independent sources keep the last valid data',async()=>{
  const env={GH_TOKEN:'test',LASTFM_USER:'user',LASTFM_API_KEY:'test'};
  const a=await update(state,env,async url=>String(url).includes('github.com')?{ok:false}:reply(lastfm));
  assert.deepEqual(a.failures,['GitHub']);
  assert.deepEqual(a.state.activity,state.activity);
  assert.equal(a.state.track.title,'a & b');
  const b=await update(a.state,env,async url=>String(url).includes('github.com')?reply(github):{ok:false});
  assert.deepEqual(b.failures,['Last.fm']);
  assert.equal(b.state.track.title,'a & b');
  assert.equal(b.state.activity.total,11);
});
test('SVGs are self-contained and escaped, including external text',()=>{
  for(const mobile of [false,true]) {
    const art=design(config,{...state,track:{title:'a & b',artist:'<test>'}},mobile);
    assert.match(art,/data:image\/jpeg;base64,/);
    assert.match(art,/a &amp; b/);
    assert.match(art,/&lt;test&gt;/);
    assert.doesNotMatch(art,/<script|<foreignObject|href="http/);
    assert.equal(art,design(config,{...state,track:{title:'a & b',artist:'<test>'}},mobile));
  }
});
