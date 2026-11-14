import { it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { LCA_FACTORS } from '../../src/modules/gamification/services/ACVCalculator.js';
const source=readFileSync(new URL('../../../frontend/src/services/api.ts',import.meta.url),'utf8');
const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText;
const {api}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'));
afterEach(()=>vi.unstubAllGlobals());
it('usa los mismos seis factores que ambas pantallas de publicaciones',()=>{
 for(const path of ['DonateScreen','ProductDetailScreen']){
  const text=readFileSync(new URL('../../../frontend/src/views/'+path+'.tsx',import.meta.url),'utf8');
  const file=ts.createSourceFile('screen.tsx',text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);let literal='';
  const visit=(n:ts.Node)=>{if(ts.isVariableDeclaration(n)&&n.name.getText(file)==='LCA_FACTORS')literal=n.initializer!.getText(file);ts.forEachChild(n,visit);};visit(file);
  expect(Function('return ('+literal+')')()).toEqual(LCA_FACTORS);
 }
});
it.each(Object.entries(LCA_FACTORS))('muestra los campos existentes para %s sin recalcular la entrega',async(category,factor)=>{
 vi.stubGlobal('sessionStorage',{getItem:()=>null});
 const raw={userId:'user',totalExchanges:1,totalCo2eSavedKg:factor.co2eKg,totalWaterSavedLiters:factor.waterLiters,totalWasteDivertedKg:factor.weightGrams/1000,currentLevel:'Activo Circular PUCP',badges:[]};
 const fetch=vi.fn(async()=>new Response(JSON.stringify(raw)));vi.stubGlobal('fetch',fetch);
 const result=await api.fetchMyImpact();expect(result.totalCompletedExchanges).toBe(1);expect(result.totalCo2SavedKg).toBe(factor.co2eKg);expect(result.totalWaterSavedLiters).toBe(factor.waterLiters);expect(result.totalWasteDivertedKg).toBe(factor.weightGrams/1000);expect(fetch).toHaveBeenCalledOnce();
});
it('propaga un fallo de consulta sin transformarlo en ceros',async()=>{
 vi.stubGlobal('sessionStorage',{getItem:()=>null});vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({detail:'No disponible'}),{status:500})));
 await expect(api.fetchMyImpact()).rejects.toThrow('No disponible');
});
it('mapea las estimaciones globales sin duplicarlas ni confundirlas con las personales',async()=>{
 vi.stubGlobal('sessionStorage',{getItem:()=>null});
 vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({totalExchangesCompleted:3,totalCo2eSavedKg:41.9,totalWaterSavedLiters:7050,totalWasteDivertedKg:2.05}))));
 expect(await api.fetchKioskImpact()).toEqual({campusTotalExchanges:3,campusCo2SavedKg:41.9,campusWaterSavedLiters:7050,campusWasteDivertedKg:2.05});
});
