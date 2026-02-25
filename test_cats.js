
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

const connectDB = async () => {
    await mongoose.connect(process.env.MONGODB_ATLAS_URI);
    const Agent = mongoose.model('Agent', new mongoose.Schema({}, { strict: false }));
    const agents = await Agent.find({});
    
    let img = [], vid = [], aud = [], search = [];
    agents.forEach(a => {
      const name = a.agentName || a.name || 'Unknown';
      const cat = a.category || '';
      
      const isASeries = name.startsWith('AI');

      if (!isASeries && !name.includes('Generate') && !name.includes('Convert') && !name.includes('Deep Search')) {
          const cat_low = cat.toLowerCase();
          const n2 = name.toLowerCase();
          
          if (cat_low.includes('video') || n2.includes('video') || n2.includes('synthesia') || n2.includes('vidiq')) vid.push(name);
          if (cat_low.includes('audio') || cat_low.includes('voice') || cat_low.includes('music') || n2.includes('eleven') || n2.includes('speak') || n2.includes('lovo') || n2.includes('murf')) aud.push(name);
          if (cat_low.includes('image') || cat_low.includes('design') || cat_low.includes('creative') || cat_low.includes('photo') || n2.includes('midjourney') || n2.includes('headshot')) img.push(name);
          if (cat_low.includes('search') || cat_low.includes('research') || cat_low.includes('seo') || n2.includes('originality') || n2.includes('perplexity')) search.push(name);
      }
    });

    const out = {
      image: [...new Set(img)].slice(0, 3),
      video: [...new Set(vid)].slice(0, 3),
      audio: [...new Set(aud)].slice(0, 3),
      search: [...new Set(search)].slice(0, 3)
    };
    
    fs.writeFileSync('mall_out3.json', JSON.stringify(out, null, 2));
    process.exit();
}
connectDB();

