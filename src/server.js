import "dotenv/config";
import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { makeReply, classifyComment } from "./reply-engine.js";
const app=express(), here=path.dirname(fileURLToPath(import.meta.url)), dataDir=path.join(here,"../data"), dataFile=path.join(dataDir,"comments.json");
fs.mkdirSync(dataDir,{recursive:true});
let saved=[];try{saved=JSON.parse(fs.readFileSync(dataFile,"utf8"));if(!Array.isArray(saved))saved=[]}catch{}
const comments=new Map(saved.map(x=>[x.id,x]));
function persist(){fs.writeFileSync(dataFile,JSON.stringify([...comments.values()],null,2),"utf8")}
app.use(express.json({limit:"256kb"}));
app.use(express.static(path.join(here,"../public")));
app.get("/health",(_q,s)=>s.json({ok:true,mode:"dry-run",integration:"disabled"}));
app.get("/api/comments",(_q,s)=>s.json([...comments.values()].sort((a,b)=>b.createdAt-a.createdAt)));
app.get("/api/stats",(_q,s)=>{const a=[...comments.values()];s.json({total:a.length,pending:a.filter(x=>x.status==="pending").length,approved:a.filter(x=>x.status==="approved").length,moderated:a.filter(x=>x.status==="moderated").length})});
app.post("/api/comments",(q,s)=>{const text=typeof q.body?.text==="string"?q.body.text.trim():"";if(!text)return s.status(400).json({error:"اكتب التعليق الأول."});if(text.length>2000)return s.status(400).json({error:"التعليق طويل جدًا."});const id=String(q.body?.id||`local-${Date.now()}-${Math.random().toString(36).slice(2,8)}`);if(comments.has(id))return s.status(409).json({error:"التعليق موجود بالفعل."});const r=makeReply(text,{dedupe:false});const item={id,text,reply:r.reply||"",category:r.category||classifyComment(text),status:r.action==="moderate"?"moderated":r.action==="ignore"?"ignored":"pending",createdAt:Date.now()};comments.set(id,item);persist();s.status(201).json(item)});
app.post("/api/comments/:id/:action",(q,s)=>{const x=comments.get(q.params.id);if(!x)return s.status(404).json({error:"التعليق غير موجود."});if(q.params.action==="approve"){if(x.status!=="pending")return s.status(409).json({error:"التعليق ليس قيد المراجعة."});x.status="approved";x.note="موافقة محلية فقط؛ لم يتم النشر على TikTok."}else if(q.params.action==="reject")x.status="rejected";else if(q.params.action==="regenerate"){const r=makeReply(x.text,{dedupe:false});if(r.action!=="reply")return s.status(422).json({error:"لا يمكن اقتراح رد."});x.reply=r.reply;x.status="pending"}else return s.status(404).json({error:"إجراء غير معروف."});persist();s.json(x)});
app.post("/webhook/tiktok",(_q,s)=>s.status(501).json({accepted:false,message:"Integration disabled pending a permitted provider and webhook verification."}));
const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log(`Dashboard: http://localhost:${port}`));
