import {readFileSync, writeFileSync} from 'node:fs';
const file = new URL('state.json', import.meta.url);
const [title, artist] = process.argv.slice(2);
const state = JSON.parse(readFileSync(file, 'utf8'));
state.track = title ? {title, artist: artist || ''} : null;
writeFileSync(file, JSON.stringify(state, null, 2) + '\n');
