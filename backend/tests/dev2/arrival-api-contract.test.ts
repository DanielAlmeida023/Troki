import { it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source = readFileSync(new URL('../../../frontend/src/services/api.ts', import.meta.url), 'utf8');
const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { api } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));
import { UpdateMeetingStatusSchema } from '../../src/modules/coordination/usecases/UpdateMeetingStatusUseCase.js';
const id='00000000-0000-4000-8000-000000000001';
afterEach(()=>vi.unstubAllGlobals());
it.each(['ON_MY_WAY','DELAYED_5M','ARRIVED'] as const)('contrato de llegada %s',async status=>{
vi.stubGlobal('sessionStorage',{getItem:()=>null});let body:any;
vi.stubGlobal('fetch',vi.fn(async (_url,init)=>{body=JSON.parse(init.body);return {ok:true,text:async()=>"{}"};}));
await api.updateMeetingStatus(id,status);
const parsed=UpdateMeetingStatusSchema.parse({...body,userId:id});
expect(parsed.meetingId).toBe(id);
expect(parsed.status).toBe({ON_MY_WAY:'STATUS_ON_WAY',DELAYED_5M:'STATUS_DELAY_5M',ARRIVED:'STATUS_AT_TOTEM'}[status]);
});
