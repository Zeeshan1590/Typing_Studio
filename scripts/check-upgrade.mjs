import { _electron as electron, expect } from '@playwright/test'
import { existsSync } from 'node:fs'
import path from 'node:path'

// Run "seed" with the previous installed binary, upgrade it using the new installer,
// then run "verify" with the same dedicated, disposable test-data directory.
const [step, executable, directory] = process.argv.slice(2)
if (!['seed', 'verify'].includes(step) || !executable || !directory) {
  throw Error('Usage: node scripts/check-upgrade.mjs seed|verify <installed exe> <test-data directory>')
}
const data = path.resolve(directory)
if (step === 'seed' && existsSync(data)) throw Error('Seeding requires a new, empty test-data location.')
if (step === 'verify' && !existsSync(path.join(data, 'studio.sqlite3'))) throw Error('Missing previous-release test database.')
const env = { ...process.env, TYPING_STUDIO_E2E: '1', TYPING_STUDIO_TEST_DATA: data }
delete env.ELECTRON_RUN_AS_NODE
const app = await electron.launch({ executablePath: path.resolve(executable), args: [], env })
try {
  const win = await app.firstWindow()
  await expect(win.getByRole('heading', {name:step==='seed'?'Practice lab':/^(Practice lab|Adaptive practice)$/})).toBeVisible()
  if (step === 'seed') {
    await win.getByRole('button', {name:'Profiles', exact:true}).click()
    await win.getByRole('button', {name:'Rename', exact:true}).click()
    await win.getByLabel('Display name').fill('Upgrade check')
    await win.getByRole('button', {name:'Save profile'}).click()
    await win.getByRole('button', {name:'Switch theme'}).click()
    await win.getByRole('button', {name:'Practice lab', exact:true}).click()
    await win.getByRole('button', {name:'Start typing'}).click()
    await win.keyboard.type('Fin')
    await win.getByRole('button', {name:'Finish', exact:true}).click()
    await expect(win.getByRole('heading', {name:'Session saved'})).toBeVisible()
  }
  const result = await win.evaluate(() => window.studio.load())
  const profile = result.profiles.find(p => p.id === result.active)
  expect(profile.name).toBe('Upgrade check')
  expect(profile.settings.theme).toBe('light')
  expect(result.sessions).toHaveLength(1)
  expect(result.sessions[0].score).toMatchObject({attempts:3,correct:3,accuracy:100})
  if (step === 'verify') {
    expect(profile.settings).toMatchObject({dimension:'3d',hands:true,camera:'top',switchSound:'brown'})
    await expect(win.locator('.sim-stage')).toHaveAttribute('data-renderer','3d',{timeout:30000})
    await win.getByRole('button', {name:'Session history',exact:true}).click()
    await expect(win.locator('tbody tr')).toHaveCount(1)
  }
  console.log(step, await app.evaluate(({app})=>app.getVersion()), 'profile, appearance, history, and original scores verified.')
} finally {
  await app.evaluate(({app})=>app.exit(0)).catch(()=>{})
}
