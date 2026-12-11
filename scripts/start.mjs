import electron from 'electron'
import {spawn} from 'node:child_process'
const env={...process.env}
delete env.ELECTRON_RUN_AS_NODE
const app=spawn(electron,['.'],{stdio:'inherit',env})
app.on('error',err=>{console.error(err.message);process.exitCode=1})
app.on('exit',code=>{process.exitCode=code??1})
