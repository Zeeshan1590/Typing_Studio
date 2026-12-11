const path = require('node:path')
const {createHash} = require('node:crypto')

// An archive with shifted offsets can list the right files while loading the
// wrong bytes. Verify the payload before Electron Builder creates the installer.
module.exports = async function verifyPackage({appOutDir}) {
  const asar = await import('@electron/asar')
  const archive = path.join(appOutDir, 'resources', 'app.asar')
  let checked = 0
  for (const entry of asar.listPackage(archive)) {
    const file = entry.replace(/^[/\\]+/, '')
    const stat = asar.statFile(archive, file)
    if (stat.files || stat.link) continue
    const data = asar.extractFile(archive, file)
    const hash = createHash('sha256').update(data).digest('hex')
    if (stat.size !== data.length || stat.integrity?.hash !== hash) {
      throw Error('Packaged file failed integrity verification: ' + file)
    }
    checked++
  }
  const manifest = JSON.parse(asar.extractFile(archive, 'package.json').toString('utf8'))
  if (manifest.main !== 'build/electron/main.cjs' || !asar.statFile(archive, path.normalize(manifest.main))?.size) {
    throw Error('Invalid desktop entry point')
  }
  console.log('Verified all ' + checked + ' application archive files for ' + manifest.version)
}
