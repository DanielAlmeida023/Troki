import { it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source=readFileSync(new URL('../../../frontend/src/services/api.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {api}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
afterEach(()=>vi.unstubAllGlobals());
it('describe bonos, devoluciones, pagos y cobros sin alterar importes ni referencias',async()=>{
  const rows=[['SAFE_POINT_BONUS',5,'Bono por punto seguro'],['ESCROW_UNLOCK',27,'Devolución de Trokilines'],['ESCROW_SETTLEMENT',-27,'Pago de entrega desde custodia'],['ESCROW_SETTLEMENT',27,'Cobro por entrega'],['ESCROW_LOCK',-27,'Trokilines retenidos'],['DISPUTE_REFUND',27,'Devolución por resolución de reclamo'],['LATE_CANCEL_FINE',-5,'Penalidad por cancelación tardía']] as const;
  vi.stubGlobal('sessionStorage',{getItem:()=>null});vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({balanceAvailable:28,balanceLocked:0,totalBalance:28,recentTransactions:rows.map(([type,amount],i)=>({id:String(i),type,amount,balanceAfter:28,referenceId:'same-commitment',hash:'unchanged',timestamp:'2026-11-14T00:11:09Z'}))}))));
  const wallet=await api.fetchWallet();expect(wallet.availableTL).toBe(28);expect(wallet.lockedTL).toBe(0);
  rows.forEach((row,i)=>{expect(wallet.transactions[i].description).toBe(row[2]);expect(wallet.transactions[i].amountTL).toBe(row[1]);expect(wallet.transactions[i].referenceId).toBe('same-commitment');expect(wallet.transactions[i].currentHash).toBe('unchanged');});
});
