import { apiError,readJsonBody,withApi } from '@/lib/api.server';
import { isInternalRequest } from '@/lib/internal-request.server';
import { pocketbaseAdmin } from '@/lib/pocketbase-client.server';
import { syncClientsToDrive } from '@/lib/google-drive.server';
import type { Client } from '@/lib/client-types';
export const action=withApi(async({request})=>{
 if(!isInternalRequest(request)) return apiError(401,'Unauthorized');
 const {clientId}=await readJsonBody<{clientId?:string}>(request);
 if(!clientId||!/^[a-z0-9]{15}$/.test(clientId)) return apiError(422,'Valid client ID required.');
 if(!process.env.GAS_SHARED_SECRET)return {configured:false};
 const client=await pocketbaseAdmin.getRecord<Client>('clients',clientId);
 return syncClientsToDrive([client]);
});
