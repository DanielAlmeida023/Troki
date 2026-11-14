import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source = readFileSync(new URL('../../../frontend/src/views/VerificationScreen.tsx', import.meta.url), 'utf8');
const file = ts.createSourceFile('screen.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
let camera = '', redeem = '';
function visit(node: ts.Node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(file) === 'redeemQr') redeem = node.initializer!.getText(file);
  if (ts.isCallExpression(node) && node.expression.getText(file) === 'useEffect' && node.arguments[0]?.getText(file).includes('QR_READER_UNAVAILABLE')) camera = node.arguments[0].getText(file);
  ts.forEachChild(node, visit);
}
visit(file);
function bind(code: string, deps: Record<string, any>) {
  const js = ts.transpileModule('const run = ' + code + ';', {compilerOptions:{target:ts.ScriptTarget.ES2022}}).outputText;
  return Function(...Object.keys(deps), js + ';return run;')(...Object.values(deps));
}
const flush = async () => { for(let n=0;n<12;n++) await Promise.resolve(); };
afterEach(()=>vi.useRealTimers());
function cameraSetup(detect=vi.fn().mockResolvedValue([])) {
  const stop=vi.fn(), stream={getTracks:()=>[{stop}]};
  const deps={showCameraScanner:true, escrowId:'escrow', window:{BarcodeDetector:class{detect=detect}},navigator:{mediaDevices:{getUserMedia:vi.fn().mockResolvedValue(stream)}},videoRef:{current:{play:vi.fn().mockResolvedValue(undefined)}},mediaStreamRef:{current:null as any},stopCameraStream:vi.fn(()=>stop()),setShowCameraScanner:vi.fn(),setShowManualCode:vi.fn(),showToast:vi.fn(),redeemQr:vi.fn().mockResolvedValue(undefined)};
  return {deps,stop,stream,detect};
}
describe('Lector QR real de la pantalla',()=>{
  it('lee varias imágenes y valida automáticamente una sola vez',async()=>{
    vi.useFakeTimers(); const x=cameraSetup(vi.fn().mockResolvedValueOnce([]).mockResolvedValue([{rawValue:'token'}]));
    const close=bind(camera,x.deps)();await flush();expect(x.detect).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(400);expect(x.deps.redeemQr).toHaveBeenCalledExactlyOnceWith('token');
    await vi.advanceTimersByTimeAsync(2000);expect(x.detect).toHaveBeenCalledTimes(2);close();
  });
  it('ignora una lectura pendiente al cerrar y cancela el video',async()=>{
    let resolve!: (value:any)=>void;const x=cameraSetup(vi.fn(()=>new Promise(r=>resolve=r)));
    const close=bind(camera,x.deps)();await flush();close();resolve([{rawValue:'token'}]);await flush();
    expect(x.deps.redeemQr).not.toHaveBeenCalled();expect(x.stop).toHaveBeenCalled();
  });
  it('libera el stream si el permiso llega después de cerrar',async()=>{
    let resolve!:(value:any)=>void;const x=cameraSetup();x.deps.navigator.mediaDevices.getUserMedia.mockImplementation(()=>new Promise(r=>resolve=r));
    const close=bind(camera,x.deps)();close();resolve(x.stream);await flush();expect(x.stop).toHaveBeenCalled();expect(x.detect).not.toHaveBeenCalled();
  });
  it.each(['unsupported','denied'])('ofrece código manual ante %s',async mode=>{
    const x=cameraSetup();if(mode==='unsupported')delete (x.deps.window as any).BarcodeDetector;else x.deps.navigator.mediaDevices.getUserMedia.mockRejectedValue(new Error('denied'));
    bind(camera,x.deps)();await flush();expect(x.deps.setShowManualCode).toHaveBeenCalledWith(true);expect(x.deps.setShowCameraScanner).toHaveBeenCalledWith(false);expect(x.deps.redeemQr).not.toHaveBeenCalled();
  });
});
describe('Validación compartida por cámara y código manual',()=>{
  function setup(){return {escrowId:'escrow',qrValidationInFlight:{current:false},setStatusLoading:vi.fn(),api:{redeemQrCode:vi.fn().mockResolvedValue({})},refreshWallet:vi.fn(),refreshEscrows:vi.fn(),refreshCatalog:vi.fn(),showToast:vi.fn(),navigate:vi.fn()};}
  it.each(['token','TRK-123'])('envía %s y actualiza solo después del éxito',async value=>{
    const d=setup();await bind(redeem,d)(value);expect(d.api.redeemQrCode).toHaveBeenCalledExactlyOnceWith({escrowId:'escrow',...(value.startsWith('TRK-')?{alphanumericFallback:value}:{qrToken:value})});expect(d.refreshWallet).toHaveBeenCalledOnce();expect(d.navigate).toHaveBeenCalledWith('impact');
  });
  it.each(['QR ajeno','QR vencido','Otro compromiso','QR repetido'])('muestra el rechazo del servidor: %s',async error=>{
    const d=setup();d.api.redeemQrCode.mockRejectedValue(new Error(error));await bind(redeem,d)('token');expect(d.showToast).toHaveBeenCalledWith(error,'error');expect(d.refreshWallet).not.toHaveBeenCalled();expect(d.navigate).not.toHaveBeenCalled();expect(d.qrValidationInFlight.current).toBe(false);
  });
  it('evita dos envíos simultáneos',async()=>{
    const d=setup();let finish!:(value:any)=>void;d.api.redeemQrCode.mockImplementation(()=>new Promise(r=>finish=r));const run=bind(redeem,d);const pending=run('token');await run('token');expect(d.api.redeemQrCode).toHaveBeenCalledOnce();finish({});await pending;expect(d.qrValidationInFlight.current).toBe(false);
  });
});
