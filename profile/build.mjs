import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {design} from './design.mjs';
import {update} from './data.mjs';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=path=>readFileSync(path,'utf8');
const json=obj=>JSON.stringify(obj,null,2)+'\n';
const cfg=JSON.parse(read('profile/config.json'));
const old=JSON.parse(read('profile/state.json'));
const apply=process.argv.includes('--install');
const file='README.md';
const existing=existsSync(file)?read(file):'';
const marker='<!-- shidot3m cover -->';
const start=existing.indexOf(marker);
const end=existing.indexOf('<!-- /shidot3m cover -->');
if (apply && !cfg.telegram) {
  const match=existing.match(/https:\/\/(?:t\.me|telegram\.me)\/([A-Za-z][A-Za-z0-9_]{3,31})(?=[\s)"'<>/?#]|$)/i);
  if(match && !['share','joinchat','addstickers'].includes(match[1].toLowerCase())) {
    cfg.telegram='https://t.me/'+match[1];
    console.log('Telegram link found in the previous README. Check profile/config.json before publishing.');
  }
}
if(cfg.telegram && !/^https:\/\/t\.me\/[a-zA-Z][a-zA-Z0-9_]{3,31}\/?$/.test(cfg.telegram)) throw new Error('Use https://t.me/username or an empty string');
if(!Array.isArray(cfg.stack)||cfg.stack.length>4||!Array.isArray(cfg.projects)||cfg.projects.length<1||cfg.projects.length>3)throw new Error('Expected up to four stack rows and one to three projects');
const {state,failures}=process.argv.includes('--refresh')?await update(old, process.env, fetch, cfg.excludeProjects||[]):{state:old,failures:[]};
const desktop=design(cfg,state);
const mobile=design(cfg,state,true);
const alt=['shidot3m',cfg.stack.join(', '),cfg.telegram?'Telegram':''].filter(Boolean).join(' — ').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const stamp=(existing.match(/\.svg\?v=([0-9a-z]+)/)||[])[1];
const suffix=stamp?'?v='+stamp:'';
const widget='https://raw.githubusercontent.com/shidot3m/shidot3m/widget/profile/';
const banner='<picture>\n  <source media="(max-width: 700px)" srcset="'+widget+'mobile.svg'+suffix+'">\n  <img src="'+widget+'cover.svg'+suffix+'" width="100%" alt="'+alt+'">\n</picture>';
const header=banner;
const projectNames=state.projects&&state.projects.length?state.projects:cfg.projects;
const links=projectNames.map(name=>{if(!/^[A-Za-z0-9_.-]+$/.test(name))throw new Error('Invalid repository name');return '['+name+'](https://github.com/shidot3m/'+name+')'});
links.unshift('[GitHub](https://github.com/shidot3m)');
if (cfg.telegram) links.push('[Telegram ↗]('+cfg.telegram+')');
const md=marker+'\n'+header+'\n\n'+links.join('  ·  ')+'\n<!-- /shidot3m cover -->';
if(apply && existing.length && start===-1){
  const backup='README.before-shidot3m.md';
  if(existsSync(backup) && read(backup)!==existing) throw new Error('Move the previous README.before-shidot3m.md backup first.');
  writeFileSync(backup,existing);
}
if(apply || !existing || (start!==-1 && end>start)) {
  const next=start!==-1 && end>start ? existing.slice(0,start)+md+existing.slice(end+'<!-- /shidot3m cover -->'.length) : md+'\n';
  if(next!==existing)writeFileSync(file,next);
}
if(apply)writeFileSync('profile/config.json',json(cfg));
if(json(old)!==json(state))writeFileSync('profile/state.json',json(state));
writeFileSync('profile/cover.svg',desktop);
writeFileSync('profile/mobile.svg',mobile);
if(failures.length) {
  console.warn('::warning::Kept cached data for '+failures.join(', ')+'.');
  if(process.env.GITHUB_OUTPUT)writeFileSync(process.env.GITHUB_OUTPUT,'stale=yes\n',{flag:'a'});
  else process.exitCode=1;
}
