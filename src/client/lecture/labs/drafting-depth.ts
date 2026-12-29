import type {Cut,Extrusion,Finish,Point,Solid} from '../../../model/lecture/labs/drafting-solid.js'

/** Orthographic CSG. A ray is origin + t * eye. Larger t is nearer the eye.
 * The caller owns the hit record so rendering a frame allocates no per-ray objects. */
export interface Hit {
  depth:number
  nx:number
  ny:number
  nz:number
  finish:Finish
  id:number
  surface:'cap'|'outer'|'wall'|'cut'
  rim:number
}
export const emptyHit=():Hit=>({depth:-Infinity,nx:0,ny:0,nz:0,finish:'steel',id:-1,surface:'cap',rim:0})
type Cast=(x:number,y:number,z:number,h:Hit)=>void
const reciprocal=(d:number)=>Math.abs(d)<1e-12?0:1/d

/** Intersect one convex prism. First clip against the two ends and the section plane.
 * For each side keep the normal of the nearest endpoint. A bore can remove that
 * endpoint: advance to its FAR root, and discard it if it is outside the prism. */
function prism(p:Extrusion,eye:Point,cut:Cut|undefined,plug:boolean):Cast{
  const {a,i,j,from,to,halfU,halfV,round,bevel,hole}=p
  const du=eye[i],dv=eye[j],dw=eye[a],iw=reciprocal(dw),iy=reciprocal(eye[1])
  const iu=reciprocal(du),iv=reciprocal(dv),plus=reciprocal(du+dv),minus=reciprocal(du-dv)
  const sq=du*du+dv*dv,invSq=sq<1e-24?0:1/sq
  const su=Math.sign(du),sv=Math.sign(dv),sw=Math.sign(dw)
  const m=halfU+halfV-bevel,diag=Math.SQRT1_2
  return (x,y,z,h)=>{
    const w=a===0?x:a===1?y:z
    let lo=-Infinity,hi=Infinity,nu=0,nv=0,nw=sw
    let surface:Hit['surface']='cap'
    if(iw){
      hi=((iw>0?to:from)-w)*iw
      lo=((iw>0?from:to)-w)*iw
    }else if(w<from||w>to)return
    if(cut){
      if(iy<0){
        const t=(cut.y-y)*iy
        if(t<hi){hi=t;surface='cut'}
      }else if(iy>0)lo=Math.max(lo,(cut.y-y)*iy)
      else if(y<cut.y)return
    }
    if(hi<=h.depth||lo>=hi)return
    const ou=i===0?x:y,ov=j===1?y:z
    const u=ou-p.u,v=ov-p.v
    if(round){
      // Determinant form of the discriminant avoids subtracting two large depths.
      const cross=u*dv-v*du,delta=sq*halfU*halfU-cross*cross
      if(invSq){
        if(delta<=0)return
        const mid=-u*du-v*dv,root=Math.sqrt(delta),near=(mid+root)*invSq
        lo=Math.max(lo,(mid-root)*invSq)
        if(near<hi){
          hi=near;nu=(u+hi*du)/halfU;nv=(v+hi*dv)/halfU;nw=0;surface='outer'
        }
      }else if(u*u+v*v>halfU*halfU)return
    }else{
      if(iu){
        const t=(su*halfU-u)*iu
        if(t<hi){hi=t;nu=su;nw=0;surface='outer'}
        lo=Math.max(lo,(-su*halfU-u)*iu)
      }else if(Math.abs(u)>halfU)return
      if(iv){
        const t=(sv*halfV-v)*iv
        if(t<hi){hi=t;nu=nw=0;nv=sv;surface='outer'}
        lo=Math.max(lo,(-sv*halfV-v)*iv)
      }else if(Math.abs(v)>halfV)return
      if(hi<=h.depth||lo>=hi)return
      if(bevel>0){
        // |u|+|v| <= m is the intersection of two diagonal slabs.
        for(let k=1;k>=-1;k-=2){
          const inv=k===1?plus:minus,offset=u+k*v
          if(inv){
            const sign=inv>0?1:-1,t=(sign*m-offset)*inv
            if(t<hi){hi=t;nu=sign*diag;nv=k*nu;nw=0;surface='outer'}
            lo=Math.max(lo,(-sign*m-offset)*inv)
          }else if(Math.abs(offset)>m)return
        }
      }
    }
    if(hi<=h.depth||lo>=hi)return
    let id=p.id,rim=0
    if(hole){
      const x0=ou-hole.u,y0=ov-hole.v,dx=x0+du*hi,dy=y0+dv*hi,r=hole.r
      const rr=dx*dx+dy*dy
      if(rr<r*r){
        id=hole.id
        if(!plug){
          if(!invSq)return
          const det=x0*dv-y0*du
          hi=(-(x0*du+y0*dv)-Math.sqrt(Math.max(0,sq*r*r-det*det)))*invSq
          if(hi<=h.depth||hi<=lo)return
          nu=-(x0+du*hi)/r;nv=-(y0+dv*hi)/r;nw=0;surface='wall'
        }
      }else if(surface==='cap'&&rr<(r+1.1)**2){
        rim=1-(Math.sqrt(rr)-r)/1.1
        id=hole.id
      }
    }
    h.depth=hi;h.id=id;h.finish=p.finish;h.surface=surface;h.rim=rim
    if(surface==='cut'){h.nx=0;h.ny=-1;h.nz=0}
    else{
      h.nx=a===0?nw:nu
      h.ny=a===1?nw:i===1?nu:nv
      h.nz=a===2?nw:nv
    }
  }
}

export function tracer(solid:Solid,eye:Point,plug=false):Cast{
  const rays=solid.pieces.map(p=>prism(p,eye,solid.cut,plug))
  return (x,y,z,h)=>{
    h.depth=-Infinity;h.id=-1
    for(let k=0;k<rays.length;k++)rays[k]!(x,y,z,h)
  }
}
