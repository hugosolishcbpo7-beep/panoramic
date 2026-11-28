import type { Client } from '@/lib/client-types';

const DEFAULT_GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbwYa0JHA3lQuRVgf8OpcmPgWrvf3TIC9JCls6_4nJJ2XHnpT40zQIohcaMLLaxQR2J1kA/exec';

export async function syncClientsToDrive(clients: Client[]) {
 const endpoint=process.env.GAS_WEB_APP_URL || DEFAULT_GAS_WEB_APP_URL;
 const secret=process.env.GAS_SHARED_SECRET;
 if(!secret) return {configured:false as const};
 const parsed=new URL(endpoint);
 if(parsed.protocol!=='https:'||parsed.hostname!=='script.google.com'||!parsed.pathname.endsWith('/exec')) throw new Error('Use an HTTPS Google Apps Script /exec deployment URL.');
 for(let i=0;i<clients.length;i+=100) {
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret,clients:clients.slice(i,i+100)}),signal:AbortSignal.timeout(60000)});
 if(!response.ok) throw new Error(`Google Apps Script sync failed: ${response.status} ${response.statusText}`);
 const result=await response.json() as {ok?:boolean};
 if(result.ok!==true) throw new Error('Google Apps Script did not confirm storage.');
 }
 return {configured:true as const,count:clients.length};
}
