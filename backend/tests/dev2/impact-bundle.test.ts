import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
it('publica el frontend de actividad del piloto, no la pantalla anterior de impacto',()=>{
  const root=new URL('../../public/',import.meta.url);
  const html=readFileSync(new URL('index.html',root),'utf8');
  const script=html.match(/src="(\/assets\/[^\"]+\.js)"/)?.[1];
  expect(script).toBeDefined();
  const bundle=readFileSync(new URL(script!.slice(1),root),'utf8');
  expect(bundle).toContain('/api/v1/gamification/activity');
  expect(bundle).toContain('Tu aporte a la reutilización');
  expect(bundle).toContain('Acumulado de tus intercambios completados, según los factores por categoría de las publicaciones.');
  expect(bundle).toContain('Certificado ambiental · Próximamente');
  expect(bundle).toContain('Impacto personal');
  expect(bundle).toContain('Impacto global del campus');
  expect(bundle).toContain('/api/v1/gamification/kiosk');
});
