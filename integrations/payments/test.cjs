"use strict";const test=require("node:test");const assert=require("node:assert/strict");const {app}=require("./server.cjs");
async function call(path,body){const server=app.listen(0);try{const res=await fetch("http://127.0.0.1:"+server.address().port+path,{method:body?"POST":"GET",headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});return{status:res.status,data:await res.json()}}finally{server.close()}}
test("health cannot claim real payment",async()=>{const r=await call("/health");assert.equal(r.data.livePayments,false)});
test("Stripe test checkout fails closed without test credentials",async()=>{const r=await call("/checkout/stripe",{item:"food"});assert.equal(r.status,403)});
test("Adyen test checkout fails closed without credentials",async()=>{const r=await call("/checkout/adyen",{item:"food"});assert.equal(r.status,403)});
test("Stripe test refunds fail closed without credentials",async()=>{const r=await call("/refunds/stripe",{paymentIntentId:"pi_fake"});assert.equal(r.status,403)});
test("Adyen refunds remain disabled",async()=>{const r=await call("/refunds/adyen",{});assert.equal(r.status,403)});
test("Webhook endpoints fail closed",async()=>{for(const p of ["/webhooks/stripe","/webhooks/adyen"]){const r=await call(p,{});assert.equal(r.status,403)}});
test("Stripe checkout leaves payment methods to the account settings",async()=>{
 const stripePath=require.resolve("stripe"),serverPath=require.resolve("./server.cjs");const saved={stripe:require.cache[stripePath],server:require.cache[serverPath],env:{...process.env}};let sent;
 try{
  require.cache[stripePath]={id:stripePath,filename:stripePath,loaded:true,exports:class{constructor(){this.checkout={sessions:{create:async p=>{sent=p;return{url:"https://checkout.stripe.com/test"}}}}}}};
  delete require.cache[serverPath];const token="t".repeat(32);
  Object.assign(process.env,{HGW_SANDBOX_ONLY:"true",STRIPE_SECRET_KEY:"sk_test_fake",HGW_SANDBOX_ACCESS_TOKEN:token,PUBLIC_ORIGIN:"https://example.test"});
  const server=require("./server.cjs").app.listen(0);
  try{const res=await fetch("http://127.0.0.1:"+server.address().port+"/checkout/stripe",{method:"POST",headers:{"Content-Type":"application/json","X-HGW-Sandbox-Token":token},body:JSON.stringify({item:"food"})});assert.equal(res.status,200);assert.equal((await res.json()).paid,false)}finally{server.close()}
  assert.equal(sent.payment_method_types,undefined);assert.equal(sent.line_items[0].price_data.currency,"sek");
 }finally{if(saved.stripe)require.cache[stripePath]=saved.stripe;else delete require.cache[stripePath];require.cache[serverPath]=saved.server;process.env=saved.env}
});
