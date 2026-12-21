export function activityFromCalendar(calendar, now = new Date()) {
  const local = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const end = local(now);
  const days = calendar.weeks.flatMap(w => w.contributionDays)
    .filter(d => d.date <= end).sort((a,b) => a.date.localeCompare(b.date));
  if (!Number.isSafeInteger(calendar.totalContributions) || calendar.totalContributions < 0 ||
      !days.length || days.some(d => !Number.isSafeInteger(d.contributionCount) || d.contributionCount < 0))
    throw new Error('Invalid contribution data');
  let current = 0, best = 0, last;
  for (const {date,contributionCount} of days) {
    const day = Date.parse(date);
    if (!Number.isFinite(day)) throw new Error('Invalid day');
    if (day - last !== 86400000) current = 0;
    last = day;
    if (contributionCount) ++current;
    else if (date !== end) current = 0;
    best = Math.max(best, current);
  }
  if (Date.parse(end) - last > 86400000) current = 0;
  const asOf = local(now);
  return {total: calendar.totalContributions, current, best, asOf, source:'github'};
}

export async function fetchActivity(owner, token, request = fetch, now = new Date()) {
  if (!token) throw new Error('Missing GitHub token');
  const query = 'query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}';
  const res = await request('https://api.github.com/graphql', {
    method:'POST', headers:{authorization:'Bearer '+token, 'content-type':'application/json','user-agent':'shidot3m-profile'},
    body:JSON.stringify({query,variables:{login:owner}}), signal:AbortSignal.timeout(20000), redirect:'error'
  });
  if (!res.ok) throw new Error('GitHub API unavailable');
  const result = await res.json();
  if (result.errors?.length || !result.data?.user) throw new Error('GitHub GraphQL request failed');
  return activityFromCalendar(result.data.user.contributionsCollection.contributionCalendar, now);
}

export async function fetchSong(user,key,request=fetch) {
  const url = new URL('https://ws.audioscrobbler.com/2.0/');
  url.search = new URLSearchParams({method:'user.gettoptracks',period:'7day',user,api_key:key,limit:'1',format:'json'});
  const res = await request(url, {headers:{'user-agent':'shidot3m-profile/1.0'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if (!res.ok) throw new Error('Last.fm unavailable');
  const data = await res.json();
  const top = data.toptracks?.track;
  if (!Array.isArray(top)) throw new Error('Invalid Last.fm response');
  if (!top.length) return null;
  if (typeof top[0]?.name !== 'string' || typeof top[0]?.artist?.name !== 'string') throw new Error('Invalid track');
  return {title:top[0].name.slice(0,160), artist:top[0].artist.name.slice(0,90)};
}

export async function fetchProjects(owner, token, request = fetch, exclude = []) {
  if (!token) throw new Error('Missing GitHub token');
  const query = 'query($login:String!){user(login:$login){repositories(first:10,privacy:PUBLIC,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){nodes{name isFork}}}}';
  const res = await request('https://api.github.com/graphql', {
    method:'POST', headers:{authorization:'Bearer '+token, 'content-type':'application/json','user-agent':'shidot3m-profile'},
    body:JSON.stringify({query,variables:{login:owner}}), signal:AbortSignal.timeout(20000), redirect:'error'
  });
  if (!res.ok) throw new Error('GitHub API unavailable');
  const result = await res.json();
  const nodes = result.data?.user?.repositories?.nodes;
  if (!Array.isArray(nodes)) throw new Error('GitHub GraphQL request failed');
  return nodes.filter(n => !n.isFork && n.name !== owner && !exclude.includes(n.name)).slice(0, 3).map(n => n.name);
}

export async function update(old, env=process.env, request=fetch, exclude=[], pinned=[]) {
  const state = {...old};
  const failures = [];
  try {
    const owner = env.GITHUB_REPOSITORY_OWNER || 'shidot3m';
    state.activity = await fetchActivity(owner, env.GH_TOKEN, request);
    const fetched = await fetchProjects(owner, env.GH_TOKEN, request, exclude);
    state.projects = [...new Set([...pinned, ...fetched])].slice(0, 3);
  } catch { failures.push('GitHub'); }
  if (env.LASTFM_USER && env.LASTFM_API_KEY) {
    try { state.track = await fetchSong(env.LASTFM_USER,env.LASTFM_API_KEY,request); }
    catch { failures.push('Last.fm'); }
  } else if (env.LASTFM_USER || env.LASTFM_API_KEY) {
    failures.push('Last.fm configuration');
  }
  return {state, failures};
}
