// Live scene approximation for the square studio swatches. Cache source pixels
// and their matte independently from the selected light and background.
const samples = new Map();
const clamp = x => Math.max(0, Math.min(1, x));
function sample(m) {
  if (samples.has(m.id)) return samples.get(m.id);
  const image = img(m);
  const pending = image.decode().then(() => {
    const size = 384, total = size * size;
    const buffer = document.createElement("canvas");
    buffer.width = buffer.height = size;
    const ctx = buffer.getContext("2d");
    ctx.drawImage(image,0,0,size,size);
    const pixels = ctx.getImageData(0,0,size,size).data;
    // Estimate the original studio gradient along both side margins.
    const matte = new Float32Array(total);
    for(let y=0;y<size;y++){
      const left=[0,0,0], right=[0,0,0];
      for(let k=0;k<16;k++) for(let c=0;c<3;c++){
        left[c]+=pixels[4*(y*size+k)+c]/16;
        right[c]+=pixels[4*(y*size+size-1-k)+c]/16;
      }
      for(let x=0;x<size;x++){
        const i=y*size+x, u=x/size, v=y/size;
        let dist=0;
        for(let c=0;c<3;c++){
          const delta=pixels[4*i+c]-left[c]*(1-u)-right[c]*u;
          dist+=delta*delta;
        }
        const diff=Math.sqrt(dist);
        const threshold=m.id==="holographic"?7:12;
        const a=clamp((diff-threshold)/15);
        matte[i]=(v>.82 && diff<52) ? 0 : a*a*(3-2*a);
      }
    }
    // Keep pale specular highlights inside contours. Only remove background
    // connected to a frame edge, leaving enclosed highlights on the object.
    const queue=new Int32Array(total), seen=new Uint8Array(total);
    let head=0,tail=0;
    function visit(i){
      if(!seen[i] && matte[i]<0.85){seen[i]=1;queue[tail++]=i;}
    }
    for(let n=0;n<size;n++){visit(n);visit(total-1-n);visit(n*size);visit(n*size+size-1);}
    while(head<tail){
      const i=queue[head++];
      if(i%size)visit(i-1);
      if(i%size<size-1)visit(i+1);
      if(i>=size)visit(i-size);
      if(i<total-size)visit(i+size);
    }
    for(let i=0;i<total;i++) if(!seen[i]) matte[i]=1;
    return {size,pixels,matte};
  });
  samples.set(m.id,pending);
  return pending;
}

function preview(m,mode,backdrop){
  if(m.kind==="ASCII")return img(m);
  const canvas=el("canvas");
  canvas.width=canvas.height=384;
  canvas.setAttribute("role","img");
  canvas.setAttribute("aria-label",m.name+" · "+mode+" / "+backdrop);
  sample(m).then(({size,pixels,matte})=>{
    if(!canvas.isConnected)return;
    const ctx=canvas.getContext("2d"), frame=ctx.createImageData(size,size);
    const hero=mode==="hero", dark=backdrop==="dark";
    const base=dark?[44,42,41]:backdrop==="cream"?[246,235,216]:[255,255,255];
    const reflective=m.tags.some(t=>["reflective","glass","iridescent","metal","translucent"].includes(t));
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const i=y*size+x, k=4*i, u=x/size, v=y/size, a=matte[i];
      const directional=.9-u*.7-v*.9;
      const shadow=hero?Math.exp(-(((u-.54)/.235)**2+((v-.852)/.041)**2)):0;
      const rim=dark && hero && a && (!matte[i-3]||!matte[i-3*size])?32:0;
      for(let c=0;c<3;c++){
        const paper=base[c]+(dark?-21*v:backdrop==="cream"?v*(255-base[c])*.6:0);
        const bgValue=paper*(1-(dark?.65:.27)*shadow);
        const original=pixels[k+c];
        const fill=hero?(original-128)*1.13+128+directional*74+rim:original*.91+19;
        const bounce=reflective ? (dark?-46:backdrop==="cream"?[5,0,-8][c]:7)*(1-original/300):0;
        frame.data[k+c]=bgValue*(1-a)+a*(fill+bounce);
      }
      frame.data[k+3]=255;
    }
    ctx.putImageData(frame,0,0);
  }).catch(()=>{canvas.replaceWith(img(m));$("status").textContent="Preview unavailable. Showing original swatch.";});
  return canvas;
}
