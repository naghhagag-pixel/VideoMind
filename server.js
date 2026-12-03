const express = require("express");
const path = require("path");
const app = express();
app.use(express.json({limit:"2mb"}));
app.use(express.static(path.join(__dirname,"public")));

app.post("/api/chat", async (req,res) => {
  const { prompt, ratio="9:16", style="واقعي سينمائي" } = req.body || {};
  if (!prompt) return res.status(400).json({error:"اكتب وصف الفيديو أولاً"});
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({error:"الموقع يحتاج OPENAI_API_KEY في إعدادات السيرفر. لا تضع المفتاح داخل المتصفح."});
  }
  try {
    const r = await fetch("https://api.openai.com/v1/responses", {
      method:"POST",
      headers:{
        "Authorization":"Bearer "+process.env.OPENAI_API_KEY,
        "Content-Type":"application/json"
      },
      body:JSON.stringify({
        model:process.env.TEXT_MODEL || "gpt-6.1-sol",
        input:[
          {role:"system",content:"أنت مساعد محترف لصناعة الفيديو. رد بالعربية. حوّل طلب المستخدم إلى خطة فيديو عملية: فكرة وبداية جذابة ومشاهد مرقمة ووصف بصري وتعليق صوتي ونصوص على الشاشة ومؤثرات وانتقالات. وضّح أن هذا تخطيط وليس ملف فيديو مُولّد، ولا تخترع رابط تنزيل."},
          {role:"user",content:`الطلب: ${prompt}\nالمقاس: ${ratio}\nالأسلوب: ${style}`}
        ]
      })
    });
    const data = await r.json();
    if (!r.ok) return res.status(r.status).json({error:data.error?.message || "تعذر الاتصال بخدمة الذكاء الاصطناعي"});
    const answer = (data.output || []).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
    res.json({answer});
  } catch(e) {
    res.status(500).json({error:"حدث خطأ في الاتصال. حاول مرة أخرى."});
  }
});

app.post("/api/video", async (req,res) => {
  res.status(501).json({
    error:"مولّد الفيديو غير مربوط بعد. نحتاج اختيار مزوّد فيديو API (مثل Runway أو Kling) وإضافة مفتاحه بشكل آمن على السيرفر.",
    next:"بعد ربط المزوّد نضيف إرسال المهمة، متابعة حالة التوليد، ثم عرض MP4."
  });
});

const port = process.env.PORT || 3000;
app.listen(port,()=>console.log(`VideoMind AI running on port ${port}`));
