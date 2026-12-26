import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
  if(req.url!=='/'){res.writeHead(404);res.end();return;}
  const file=await readFile('鹈鹕飞骑.html');
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
  res.end(file);
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
