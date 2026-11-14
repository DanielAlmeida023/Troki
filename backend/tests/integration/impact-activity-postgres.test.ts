import { beforeAll, afterAll, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import { testDatabase } from '../helpers/database.js';
import { PostgresEscrowRepository } from '../../src/modules/escrow/repositories/PostgresEscrowRepository.js';
import { PostgresUnitOfWork } from '../../src/shared/db/supabase-admin.js';
import { PostgresImpactRepository } from '../../src/modules/gamification/repositories/PostgresImpactRepository.js';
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
 const impactRepo=new PostgresImpactRepository(new PostgresUnitOfWork(db.pool));
 expect(await impactRepo.getGlobalStats()).toEqual({totalExchangesCompleted:3,totalCo2eSavedKg:8.1,totalWaterSavedLiters:3600,totalWasteDivertedKg:2.4,activeStudentsCount:3});
 const item=randomUUID(),need=randomUUID();
 await db.pool.query(`INSERT INTO items(id,owner_id,title,description,category,condition,specs,operational_checklist,unit_price_tl,is_solidarity_donation,preferred_safe_point,quantity_total,quantity_available,created_at,last_activity_at,expires_at)
 VALUES($1,$2,'Bata','Prueba','BATAS','BUENO','{}','{"functional":true,"safe":true,"clean":true}',27,false,'CIA',2,2,now(),now(),now()+interval '1 day')`,[item,b]);
 await db.pool.query(`INSERT INTO needs(id,owner_id,title,description,category,specs,preferred_safe_point,quantity_needed,quantity_pending,created_at,expires_at)
 VALUES($1,$2,'Calculadora','Prueba','CALCULADORAS','{}','CIA',1,1,now(),now()+interval '1 day')`,[need,a]);
 await db.pool.query("UPDATE escrows SET item_id=$1,quantity_committed=2 WHERE status='COMPLETED' AND buyer_id=$2 AND seller_id=$3",[item,a,b]);
 await db.pool.query("UPDATE escrows SET need_id=$1 WHERE status='COMPLETED' AND buyer_id=$2 AND seller_id=$3",[need,b,a]);
 expect(await impactRepo.getGlobalStats()).toEqual({totalExchangesCompleted:3,totalCo2eSavedKg:41.9,totalWaterSavedLiters:7050,totalWasteDivertedKg:2.05,activeStudentsCount:3});
 // Los perfiles de ambos participantes no deben duplicar el total del campus.
 await db.pool.query('INSERT INTO user_impact_profiles(user_id,total_exchanges,total_co2e_saved_kg,total_water_saved_liters,total_waste_diverted_kg) VALUES($1,99,999,999,999)',[a]);
 expect((await impactRepo.getGlobalStats()).totalCo2eSavedKg).toBe(41.9);
});
