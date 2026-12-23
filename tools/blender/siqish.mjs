// modellarni siqish: npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions; node siqish.mjs <kirish papka> <chiqish papka>
import {NodeIO} from '@gltf-transform/core';import {KHRONOS_EXTENSIONS} from '@gltf-transform/extensions';import {weld,quantize,prune,dedup} from '@gltf-transform/functions';import fs from 'fs';
const [,,a,b]=process.argv;const io=new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);let t=0;
for(const f of fs.readdirSync(a).filter(f=>f.endsWith('.glb'))){const d=await io.read(a+'/'+f);await d.transform(dedup({propertyTypes:['Accessor']}),weld(),quantize({quantizePosition:12,quantizeNormal:8,quantizeColor:8}),prune({keepAttributes:true}));await io.write(b+'/'+f,d);t+=fs.statSync(b+'/'+f).size}
console.log((t/1024|0)+' KB jami');
