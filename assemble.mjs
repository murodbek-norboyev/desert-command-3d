// Compile the same rules used by the offline HTML into an isolated closure per match.
// Only local source files are read. No network messages become code.
import {readFileSync,writeFileSync} from 'node:fs'
const html=readFileSync('public/index.html','utf8')
function section(a,b){
 const start=html.indexOf(a),stop=html.indexOf(b,start+a.length)
 if(start<0||stop<0)throw Error('Missing game section '+a)
 return html.slice(start,stop)
}
const shared=[
 section('const names=', 'function model('),
 section('function grid()', 'function reset()'),
 section('function route(', 'function visible('),
 section('function boom(', 'let fog='),
 section('function siteOK(', 'function valid('),
 section('const colors=', 'let settings='),
 section('function expand(', 'function label('),
 section('const positions=', 'let posts='),
 section('function control(', 'function setupPanel('),
 section('function altitude(', 'function roof('),
 section('// Shared canyon obstacles','// End canyon obstacles')
].join('\n')
const src=readFileSync('match.js','utf8').replace('/* SHARED RULES */',()=>shared)
writeFileSync('engine.generated.mjs',src)
