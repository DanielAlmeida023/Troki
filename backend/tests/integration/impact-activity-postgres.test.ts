import { beforeAll, afterAll, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { testDatabase } from '../helpers/database.js';
import { PostgresEscrowRepository } from '../../src/modules/escrow/repositories/PostgresEscrowRepository.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
let db:Awaited<ReturnType<typeof testDatabase>>;
beforeAll(async()=>{db=await testDatabase();});
afterAll(async()=>{await db?.stop();});
it('cuenta compromisos completados en PostgreSQL sin duplicar participantes ni incluir reservas',async()=>{
 const a=randomUUID(),b=randomUUID(),c=randomUUID();
 for(const id of [a,b,c])await db.pool.query("INSERT INTO users(id,google_sub,email,full_name,is_freshman,role,created_at,updated_at) VALUES($1,$3,$2,'Prueba',false,'ROLE_STUDENT',now(),now())",[id,id+'@pucp.edu.pe','sub-'+id]);
 for(const [buyer,seller,amount,status] of [[a,b,27,'COMPLETED'],[b,a,0,'COMPLETED'],[c,b,0,'COMPLETED'],[a,b,0,'LOCKED_72H'],[a,b,0,'CANCELLED_FREE'],[a,b,0,'REJECTED_PHYSICAL']])await db.pool.query("INSERT INTO escrows(buyer_id,seller_id,quantity_committed,unit_price_tl,total_amount_tl,status,expires_at) VALUES($1,$2,1,$3,$3,$4,now()+interval '1 day')",[buyer,seller,amount,status]);
 const repo=new PostgresEscrowRepository(new PostgresUnitOfWork(db.pool));
 expect(await repo.getCompletedActivity()).toEqual({completedExchanges:3,deliveries:3,receipts:3,donations:2,participants:3});
 expect(await repo.getCompletedActivity(a)).toEqual({completedExchanges:2,deliveries:1,receipts:1,donations:1,participants:2});
 expect((await repo.getCompletedActivity(randomUUID())).completedExchanges).toBe(0);
 expect(Number((await db.pool.query('SELECT count(*) FROM escrows')).rows[0].count)).toBe(6);
});
