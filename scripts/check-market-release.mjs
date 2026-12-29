// Offline validation for the recorded 0.2.0 installation paths.
// This reads only repository files. Run the UI checks again to verify a later release.
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const read=async path=>JSON.parse(await readFile(path,'utf8'))
const sha=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
const report=await read('research/qa/win32-020-market.json')
const {listing,crossUpgrade,latestInstall,oldInstall,marketInstall,marketUpgrade,discovery,nativeUpgrade,downloads}=report
const {name,version}=await read('package.json')
const repo='https://github.com/gugewang76-ops/dsh-phaselens'
const base=repo+'/releases/'
assert.equal(name,'dsh-phaselens')
assert.equal(version,'0.2.0')
assert.equal(listing.matchedEntries,1)
assert.equal(listing.entry.repository.replace(/\/$/,''),repo)
assert.equal(listing.entry.tarball,base+'latest/download/'+name+'.tgz')
assert.equal(listing.entry.icon,'https://raw.githubusercontent.com/gugewang76-ops/dsh-phaselens/v0.2.0/assets/icon.png')
assert.match(listing.entry.description.zh,/相分离实验室.*PhaseLab.*蛋白质无序区与生物分子相分离分析平台/u)
assert.match(listing.entry.description.en,/PhaseLab/u)
assert(listing.website.zhName&&listing.website.zhSubtitle&&listing.website.enName)
assert.match(listing.mergeCommit,/^[a-f0-9]{40}$/)
assert(Date.parse(listing.mergedAt)<=Date.parse(listing.checkedAt))
const specs=downloads.filter(v=>v.file.endsWith('.tgz'))
assert.equal(specs.length,2)
assert.equal(specs[0].sha256,specs[1].sha256)
assert.equal(specs[0].bytes,specs[1].bytes)
assert.equal(specs[0].sha256,'5f6b4ad04dcb571e267aa4b43cbecc56c12a5f19c89200ff860074ca9c11ef3a')
assert.equal(downloads.find(x=>x.file==='PhaseLab.html').sha256,'3e3825b8a0291d1bbe423e8873fef25f97b79973ad87d22b4f70bea4df53dc0c')
assert.equal(await sha('assets/icon.png'),marketUpgrade.installed.iconSHA256)
assert.equal(listing.entry.screenshots.length,8)
assert.equal(listing.assets.length,9)
const images=new Set([...(await read('screenshots.json')),'assets/icon.png'])
for(const asset of listing.assets){
 assert(images.delete(asset.path))
 assert.equal(await sha(asset.path),asset.sha256)
 assert(listing.entry.screenshots.includes(asset.url)||asset.url===listing.entry.icon)
}
assert.equal(images.size,0)
assert(listing.entry.install.includes(listing.entry.tarball))
assert.equal(oldInstall.version,'0.1.1')
assert.equal(oldInstall.tarball,marketUpgrade.installed.from)
assert.equal(marketUpgrade.installed.to,base+'download/v0.2.0/dsh-phaselens.tgz')
assert(marketUpgrade.oneSidebar&&marketUpgrade.installed.singlePatch&&marketUpgrade.afterRestartAndReload)
assert(marketUpgrade.ok&&marketUpgrade.updateDone)
assert.equal(marketUpgrade.installed.version,version)
assert(marketInstall.ok&&marketInstall.installed.singleEntry)
assert.equal(marketInstall.installed.version,version)
assert([listing.entry.tarball,marketUpgrade.installed.to].includes(marketInstall.tarball))
const keywords=marketInstall.searches.filter(v=>v.found).map(v=>v.word)
for(const word of ['相分离实验室','PhaseLab','LLPS']){
 assert(keywords.includes(word))
 assert(discovery.terms.includes(word))
}
const plugins=(await read('index.json')).plugins
const source=plugins.find(p=>p.name===name)?.versions.find(v=>v.version===version)?.source
assert.equal(source.url,repo)
assert.equal(source.commit,discovery.commit)
assert.equal(source.type,'git')
assert.equal(crossUpgrade.installed.from,base+'download/v0.1.0/dsh-phaselens-0.1.0.tgz')
assert.equal(crossUpgrade.installed.to,marketUpgrade.installed.to)
assert.equal(crossUpgrade.installed.iconSHA256,marketUpgrade.installed.iconSHA256)
for(const row of [crossUpgrade,marketUpgrade]){
 assert(row.latest&&row.oneSidebar&&row.installed.singlePatch&&row.afterRestartAndReload)
 assert(row.route==='public'&&row.updateDone&&row.detected===version)
}
for(const row of [marketInstall,latestInstall]){
 assert.equal(row.catalog,'public')
 assert.equal(row.installed.version,version)
 assert(row.installed.singleEntry&&row.tarball===listing.entry.tarball)
 assert.deepEqual(row.searches.filter(s=>s.found).map(s=>s.word),keywords)
}
assert.equal(keywords.length,18)
for(const app of [marketInstall,marketUpgrade,nativeUpgrade,crossUpgrade,latestInstall]){
 assert(app.ok&&app.region.zoomAndReset)
 assert(app.afterReload.includes('PhaseLab 0.2.0')&&app.afterReload.includes('0.900'))
 assert.equal(app.region.range,'140–342')
 assert.equal(app.region.second,'412–466')
 assert.equal(app.region.length,203)
 assert.equal(app.region.cover,'55.4%')
 assert.equal(app.region.psap,'0.3025')
 assert.equal(app.fus,'0.930')
}
for(const file of ['01-search','02-confirm','03-reload','04-sidebar','05-check','06-updating','07-restart','08-version']){
 const png=await readFile('docs/market/'+file+'.png')
 assert.equal(png.readUInt32BE(0),0x89504e47)
 assert.equal(png.readUInt32BE(16),1424)
 assert.equal(png.readUInt32BE(20),908)
}
console.log('Validated the 0.2.0 market records, public and native updates,',keywords.length,'searches and eight screenshots')
