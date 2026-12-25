const table=Uint32Array.from({length:256},(_,c)=>{for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c})
function pack(files){
 const body=[],dir=[];let offset=0,size=0
 for(const item of files){
 let bytes=item.data,crc=0xffffffff
 for(const x of bytes)crc=(crc>>>8)^table[(crc^x)&255]
 const name=new TextEncoder().encode(item.id+'.jpg')
 const h=new Uint8Array(30+name.length),v=new DataView(h.buffer)
 v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,0x5c21,true)
 v.setUint32(14,~crc,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,name.length,true);h.set(name,30)
 const r=new Uint8Array(46+name.length),d=new DataView(r.buffer)
 d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);r.set(h.slice(4,30),6);d.setUint32(42,offset,true);r.set(name,46)
 body.push(h,bytes);dir.push(r);offset+=h.length+bytes.length;size+=r.length
 }
 const e=new Uint8Array(22),v=new DataView(e.buffer)
 v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true)
 return new Blob([...body,...dir,e],{type:'application/zip'})
}
