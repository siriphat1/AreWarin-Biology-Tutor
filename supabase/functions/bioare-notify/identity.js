// Adapted from Notify-AreWarin lib/awt-server.js
export async function lineIdentity(idToken){
 if(typeof idToken!=='string'||idToken.length<40||idToken.length>12000) throw Object.assign(new Error('Missing or invalid LINE token'),{statusCode:401});
 if(!Deno.env.get('LINE_LOGIN_CHANNEL_ID'))throw Object.assign(new Error('LINE login not configured'),{statusCode:503});
 const form=new URLSearchParams({id_token:idToken,client_id:Deno.env.get('LINE_LOGIN_CHANNEL_ID')});
 const response=await fetch('https://api.line.me/oauth2/v2.1/verify',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:form.toString(),signal:AbortSignal.timeout(10000)});
 if(!response.ok) throw Object.assign(new Error('LINE login verification failed; check LINE Login Channel ID'),{statusCode:401});
 const user=await response.json();
 if(user.aud!==Deno.env.get('LINE_LOGIN_CHANNEL_ID')||user.iss!=='https://access.line.me'||!/^U[0-9a-f]{32}$/.test(user.sub||''))throw Object.assign(new Error('LINE token claims mismatch'),{statusCode:401});
 return user;
}
