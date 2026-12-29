'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const dist=path.join(__dirname,'../dist');
const cueNames=['sword','blunt','bow','dagger','fire','arcane','radiant','shadow','nature','thunder','heal','enemy'];
const rooms=['trap','shrine','forge','camp','rift','vault'];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const audioHashes=new Set(),artHashes=new Set();
for(const name of cueNames){
 const b=fs.readFileSync(path.join(dist,'sfx','attack-'+name+'.mp3'));
 assert(b.length>2000,'empty cue: '+name);
 assert(b.subarray(0,3).toString()==='ID3'||(b[0]===0xff&&(b[1]&0xe0)===0xe0),'not an MP3: '+name);
 audioHashes.add(hash(b));
}
for(const name of rooms){
 const b=fs.readFileSync(path.join(dist,'art','room-'+name+'.webp'));
 assert(b.length>10000,'empty illustration: '+name);
 assert.equal(b.subarray(8,12).toString(),'WEBP');
 artHashes.add(hash(b));
}
assert.equal(audioHashes.size,cueNames.length,'duplicate attack cues');
assert.equal(artHashes.size,rooms.length,'duplicate room art');
console.log('PASS  12 distinct action sound assets and 6 distinct room illustrations');
