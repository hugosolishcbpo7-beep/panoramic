import { apiError, withApi } from '@/lib/api.server';
import { pocketbaseAsUser } from '@/lib/pocketbase-public.server';
import { syncClientsToDrive } from '@/lib/google-drive.server';
import type { Client } from '@/lib/client-types';
export const action=withApi(async({request})=>{
 const caller=await pocketbaseAsUser(request,request.headers.get('Authorization'));
 if(!caller) return apiError(401,'Sign in to sync clients.');
 if(caller.user.role!=='admin') return apiError(403,'Administrator access required.');
 if(!process.env.GAS_SHARED_SECRET) return {configured:false};
 const clients:Client[]=[];
 for(let page=1;;page++) {const result=await caller.pocketbase.listRecords<Client>('clients',{page,perPage:200});clients.push(...result.items);if(page>=result.totalPages)break;}
 return syncClientsToDrive(clients);
});
