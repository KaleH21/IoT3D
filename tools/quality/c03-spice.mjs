// Optional independent oracle. Only the fixed circuit below is sent to ngspice.
import {spawnSync} from 'node:child_process'
import {statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {dividerProject,prepareMeter} from '../../packages/circuit/meter.ts'

const deck=`IoTLab C03 reference
Vbench supply 0 5
R1 supply probe 1k
R2 probe 0 1k
.control
op
print v(probe)
print i(vbench)
quit
.endc
.end
`
for(const bin of ['ngspice','ngspice_con']){
  const start=performance.now()
  const result=spawnSync(bin,['-n','-b'],{input:deck,timeout:5000,encoding:'utf8',windowsHide:true})
  if(result.error?.code==='ENOENT')continue
  if(result.error)throw result.error
  assert.equal(result.status,0,result.stderr)
  const p=dividerProject(),s=prepareMeter(p,p.meter).step()
  const volts=Number(/v\(probe\)\s*=\s*([-+.\de]+)/i.exec(result.stdout)?.[1])
  const amps=-Number(/i\(vbench\)\s*=\s*([-+.\de]+)/i.exec(result.stdout)?.[1])
  assert.ok(Math.abs(volts-s.volts[p.meter.probe])<=1e-9&&Math.abs(amps-s.injections[p.meter.positive])<=1e-10,result.stdout)
  const elapsedMs=performance.now()-start
  const where=spawnSync(process.platform==='win32'?'where.exe':'which',[bin],{encoding:'utf8',windowsHide:true})
  const path=where.stdout?.split(/\r?\n/)[0]
  console.log({bin,volts,amps,elapsedMs,executableBytes:path?statSync(path).size:undefined})
  process.exit(0)
}
console.error('Không tìm thấy ngspice hoặc ngspice_con trên PATH. Chưa đối chứng SPICE.')
process.exitCode=2
