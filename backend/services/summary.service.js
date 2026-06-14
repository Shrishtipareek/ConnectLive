const OpenAI = require("openai");

const client = new OpenAI({
 apiKey: process.env.OPENAI_API_KEY
});

async function generateSummary(text){

 const response =
 await client.chat.completions.create({
   model:"gpt-4o-mini",
   messages:[
     {
      role:"user",
      content:
      `Summarize this meeting:
      ${text}`
     }
   ]
 });

 return response.choices[0].message.content;
}

module.exports = generateSummary;