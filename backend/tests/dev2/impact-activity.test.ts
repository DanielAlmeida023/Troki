import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { InMemoryEscrowRepository } from '../../src/modules/escrow/repositories/InMemoryEscrowRepository.js';
import { EscrowContract } from '../../src/modules/escrow/domain/EscrowContract.js';
import { EscrowStatus } from '../../src/shared/contracts/exchange-contracts.js';
import { gamificationRoute } from '../../src/modules/gamification/gamification.routes.js';
import type { HttpContext } from '../../src/http/context.js';

export const a=randomUUID(), b=randomUUID(), c=randomUUID();
export function fixtures(){const now=new Date().toISOString();return [
  [a,b,27,EscrowStatus.COMPLETED], [b,a,0,EscrowStatus.COMPLETED], [c,b,0,EscrowStatus.COMPLETED],
  [a,b,0,EscrowStatus.LOCKED_72H], [a,b,0,EscrowStatus.CANCELLED_FREE], [a,b,0,EscrowStatus.REJECTED_PHYSICAL], [a,b,0,EscrowStatus.EXPIRED],
].map(([buyer,seller,amount,status])=>new EscrowContract({id:randomUUID(),buyerId:buyer as string,sellerId:seller as string,quantityCommitted:1,unitPriceTL:amount as number,totalAmountTL:amount as number,isSolidarityDonation:false,status:status as EscrowStatus,expiresAt:now,createdAt:now,updatedAt:now}));}

describe('Actividad verificable del piloto',()=>{
  it('cuenta cada compromiso una vez y separa donaciones y roles',async()=>{
    const repo=new InMemoryEscrowRepository();for(const row of fixtures())await repo.create(row);
    expect(await repo.getCompletedActivity()).toEqual({completedExchanges:3,deliveries:3,receipts:3,donations:2,participants:3});
    expect(await repo.getCompletedActivity(a)).toEqual({completedExchanges:2,deliveries:1,receipts:1,donations:1,participants:2});
    expect((await repo.getCompletedActivity(randomUUID())).completedExchanges).toBe(0);
  });
  it('usa el usuario autenticado, no un identificador proporcionado en la URL',async()=>{
    const repo=new InMemoryEscrowRepository();for(const row of fixtures())await repo.create(row);
    const ctx={container:{escrowRepo:repo,auth:{authenticate:async()=>({id:a})}}} as unknown as HttpContext;
    const res=await gamificationRoute(new Request('https://troki.test/api/v1/gamification/activity?userId='+c,{headers:{authorization:'Bearer test'}}),ctx,'activity');
    const json=await res!.json();expect(json.personal.completedExchanges).toBe(2);expect(json.campus.completedExchanges).toBe(3);
  });
  it('requiere sesión',async()=>{
    await expect(gamificationRoute(new Request('https://troki.test/api/v1/gamification/activity'),{} as HttpContext,'activity')).rejects.toThrow();
  });
});
