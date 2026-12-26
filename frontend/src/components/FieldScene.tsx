import { useEffect, useRef } from 'react';

// Load the renderer only when the panel is visible. Keep the photo for devices without WebGL.
export default function FieldScene({ mist=false }: { mist?: boolean }) {
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    let done=false, started=false, visible=false;
    let dispose=()=>{}, wake=()=>{};
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    async function build(){
      if (started || (mist && motion.matches)) return;
      started=true;
      const T=await import('three');
      if(done) return;
      const canvas=document.createElement('canvas');
      const context=canvas.getContext('webgl2',{alpha:true,antialias:!mist});
      if(!context) return;
      const renderer=new T.WebGLRenderer({context,canvas,alpha:true,antialias:!mist});
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
      el.appendChild(canvas);
      const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,80);
      const group=new T.Group();
      scene.add(group);
      const objects:(typeof T.BufferGeometry.prototype | typeof T.Material.prototype)[]=[];
      function keep<A extends InstanceType<typeof T.BufferGeometry>|InstanceType<typeof T.Material>>(o:A){objects.push(o);return o}
      let frame=0,last=0,mouse=0,tilt=0;
      let pulse:(now:number)=>void=()=>{};
      if(mist){
        camera.position.z=7;
        const dust=[];
        for(let i=0;i<112;i++) dust.push(Math.sin(i*4.21)*6,Math.sin(i*5.74)*3.5,Math.cos(i*3.97)*2);
        const geo=keep(new T.BufferGeometry());
        geo.setAttribute('position',new T.Float32BufferAttribute(dust,3));
        group.add(new T.Points(geo,keep(new T.PointsMaterial({color:0xfff1ac,size:.024,transparent:true,opacity:.6}))));
      }else{
        camera.position.set(0,3.3,7.6);
        camera.lookAt(0,.6,0);
        scene.fog=new T.FogExp2(0x0d342d,.075);
        const height=(x:number,z:number)=>{
          const hill=(a:number,b:number,r:number)=>Math.exp(-((x-a)**2+(z-b)**2)/r);
          return (1.9*hill(-.9,-.35,1.55)+1.5*hill(1.45,-1.2,1.7)+.9*hill(1.9,1,1.3)+.7*hill(-2,1.5,.7))
            *(.96+.13*Math.cos(5*x+2*z)+.07*Math.sin(8*z-3*x)+.034*Math.cos(18*x-8*z))-.24;
        };
        const grid=keep(new T.PlaneGeometry(9,6,144,92));
        grid.rotateX(-Math.PI/2);
        const pos=grid.getAttribute('position');
        const lines=[];
        for(let i=0;i<pos.count;i++){
          const x=pos.getX(i),z=pos.getZ(i),y=height(x,z);
          pos.setY(i,y);
          if(i%145) lines.push(pos.getX(i-1),pos.getY(i-1)+.012,z,x,y+.012,z);
        }
        grid.computeVertexNormals();
        group.add(new T.Mesh(grid,keep(new T.MeshStandardMaterial({color:0x276657,roughness:.94,side:T.DoubleSide}))));
        const rows=keep(new T.BufferGeometry());
        rows.setAttribute('position',new T.Float32BufferAttribute(lines,3));
        group.add(new T.LineSegments(rows,keep(new T.LineBasicMaterial({color:0xb7eab1,transparent:true,opacity:.55}))));
        const sun=new T.DirectionalLight(0xffefbc,3.3);
        sun.position.set(-4,5,2);
        scene.add(sun,new T.AmbientLight(0xadffda,1));
        // One illustrative survey beacon. The supplied files contain no GPS locations.
        const x=-1.16,z=-.25,y=height(x,z)+.07;
        const gold=keep(new T.MeshBasicMaterial({color:0xffda79,fog:false}));
        const beacon=new T.Mesh(keep(new T.SphereGeometry(.066,16,10)),gold);
        beacon.position.set(x,y,z);
        group.add(beacon);
        const outline=keep(new T.MeshBasicMaterial({color:0xffe48d,transparent:true,opacity:.78,side:T.DoubleSide,fog:false}));
        const ring=new T.Mesh(keep(new T.RingGeometry(.141,.159,48)),outline);
        ring.position.copy(beacon.position);
        ring.rotation.x=-.35;
        group.add(ring);
        pulse=now=>{
          const phase=motion.matches ? .29 : (now%2900)/2900;
          ring.scale.setScalar(1+1.1*phase);
          outline.opacity=.9*(1-phase);
        };
      }
      function draw(now:number){
        if(!visible || done || document.hidden) return;
        if(!motion.matches) frame=requestAnimationFrame(draw);
        if(now && now-last<40) return;
        last=now;
        const t=motion.matches?0:now*.00025;
        group.rotation.y=mist?Math.sin(t)*.12:Math.sin(t)*.17+mouse*.45-.22;
        group.rotation.x=mist?Math.cos(t)*.09:tilt*.19;
        group.position.y=mist?Math.sin(t*1.7)*.25:0;
        pulse(now);
        renderer.render(scene,camera);
      }
      wake=()=>{cancelAnimationFrame(frame);draw(0)};
      function resize(){
        if(!el.clientHeight)return;
        camera.aspect=el.clientWidth/el.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(el.clientWidth,el.clientHeight);
        wake();
      }
      function move(e:PointerEvent){
        if(motion.matches)return;
        const r=el.getBoundingClientRect();
        mouse=(e.clientX-r.left)/r.width-.5;
        tilt=(e.clientY-r.top)/r.height-.5;
      }
      const ro=new ResizeObserver(resize);
      ro.observe(el);
      el.addEventListener('pointermove',move);
      document.addEventListener('visibilitychange',wake);
      motion.addEventListener('change',wake);
      resize();
      dispose=()=>{
        cancelAnimationFrame(frame);
        ro.disconnect(); el.removeEventListener('pointermove',move);
        document.removeEventListener('visibilitychange',wake);
        motion.removeEventListener('change',wake);
        objects.forEach(o=>o.dispose()); renderer.dispose();canvas.remove();
      };
    }
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if(visible) void build().catch(()=>dispose());
      wake();
    });
    observer.observe(el);
    return ()=>{done=true;observer.disconnect();dispose()};
  },[mist]);
  return <div className={mist?'motes':'terrain'} ref={ref} aria-hidden />;
}
