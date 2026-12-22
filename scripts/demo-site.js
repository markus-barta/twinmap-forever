// Gathers the live demo of the site (M31) into site/demo/, before node scripts/deploy-site.js: the app's page built for a
// browser (npm run build:demo in app/), the recorded sessions (made by the maintainer's recording script: demo.json is
// Castor's, beside it those for the visitor's own character and what is the same in all of them, demo-fixed.json), the
// QuestieDB the search and the visitor's quests read, with what of Questie is not in it (scripts/demo-quests.js, which
// needs npm ci in addon/ and Questie in the game), the walking grids the app ships, and what the server answers for a file
// of the map it does not have. site/demo/ is never in the repository. The map itself is not copied here: it goes up apart,
// once, with node scripts/deploy-site.js --demo-tiles <the app's folder of tiles of one build>.
//   node scripts/demo-site.js <demo.json> <game folder, the one over _forever_>
const { execFileSync, execSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.join(__dirname, '..')
const OUT = path.join(ROOT, 'site', 'demo')
const [recording, game] = process.argv.slice(2)
if (!recording || !game || !fs.existsSync(recording)) {
  console.error('usage: node scripts/demo-site.js <demo.json> <game folder>')
  process.exit(1)
}
// The names of app/src/renderer/src/demo-run.ts.
const beside = ['fixed', 'horde-20', 'alliance-40', 'horde-40', 'alliance-60', 'horde-60'].map((name) => path.join(path.dirname(recording), `demo-${name}.json`))
const absent = beside.filter((file) => !fs.existsSync(file))
if (absent.length) {
  console.error(`not there: ${absent.join(', ')}`)
  process.exit(1)
}
const questie = path.join(game, '_forever_', 'Interface', 'AddOns', 'QuestieDB', 'QuestieDB_Forever.toc')
if (!fs.existsSync(questie)) {
  console.error(`no QuestieDB at ${questie}`)
  process.exit(1)
}

execSync('npm run build:demo', { cwd: path.join(ROOT, 'app'), stdio: 'inherit' })
fs.rmSync(OUT, { recursive: true, force: true })
fs.cpSync(path.join(ROOT, 'app', 'out', 'demo'), OUT, { recursive: true })
fs.copyFileSync(recording, path.join(OUT, 'demo.json'))
for (const file of beside) fs.copyFileSync(file, path.join(OUT, path.basename(file)))
// As text, so that the server sends it compressed: 17 MB become under 8.
fs.copyFileSync(questie, path.join(OUT, 'questie.txt'))
execFileSync(process.execPath, [path.join(__dirname, 'demo-quests.js'), game, path.join(OUT, 'quests.json')], { stdio: 'inherit' })
fs.cpSync(path.join(ROOT, 'app', 'resources', 'nav'), path.join(OUT, 'nav'), { recursive: true })

// The map's folder answers as the app answers: a picture the game has none of is an empty picture, any other file it has
// not an empty answer, and Questie's pictures (never copied) none at all.
fs.mkdirSync(path.join(OUT, 'tiles'), { recursive: true })
fs.writeFileSync(path.join(OUT, 'tiles', 'blank.gif'), Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'))
fs.writeFileSync(
  path.join(OUT, 'tiles', '.htaccess'),
  [
    '# The live demo: files of the map that are not here are answered as the app answers them.',
    'RewriteEngine On',
    'RewriteCond %{REQUEST_FILENAME} !-f',
    'RewriteCond %{REQUEST_URI} /questie/',
    'RewriteRule ^ - [R=404,L]',
    'RewriteCond %{REQUEST_FILENAME} !-f',
    'RewriteRule \\.png$ blank.gif [L]',
    'RewriteCond %{REQUEST_FILENAME} !-f',
    'RewriteRule ^ - [R=204,L]',
    '',
  ].join('\n'),
)
// The data the demo fetches is text: sent compressed.
fs.writeFileSync(path.join(OUT, '.htaccess'), ['<IfModule mod_deflate.c>', '  AddOutputFilterByType DEFLATE application/json text/plain', '</IfModule>', ''].join('\n'))

const size = (dir) => fs.readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(dir, e.name)) : fs.statSync(path.join(dir, e.name)).size), 0)
console.log(`site/demo: ${(size(OUT) / 1048576).toFixed(1)} MB; the map goes up apart (deploy-site.js --demo-tiles)`)
