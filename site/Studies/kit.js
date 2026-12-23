function kit(T){
 const geometries=new Map()
 function mat(color,metalness=.08,roughness=.45,opacity=1){
  return new T.MeshStandardMaterial({color,metalness,roughness,opacity,transparent:opacity<1,depthWrite:opacity===1})
 }
 function part(p,g,m,x=0,y=0,z=0){
  let o=new T.Mesh(g,m?.isMaterial?m:mat(m));p.add(o);o.position.set(x,y,z);return o
 }
    function box(p, w, h, d, c, x = 0, y = 0, z = 0, r = 0) {
        if(!r)return part(p,new T.BoxGeometry(w,h,d),c,x,y,z)
        r = Math.min(r, w * .49, h * .49, d * .49);
        const key = [w, h, d, r].join();
        if (!geometries.has(key)) {
            // Odd counts give each planar face its own tangent vertices.
            const steps = 5;
            const n = 2 * steps + 1, geo = new T.BoxGeometry(w, h, d, n, n, n);
            const pos = geo.attributes.position, normal = geo.attributes.normal;
            const size = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
            for (let i = 0; i < pos.count; i++) {
                const v = new T.Vector3().fromBufferAttribute(pos, i);
                // Concentrate subdivisions at the bevels; preserve broad planar faces.
                for (const k of ["x", "y", "z"]) {
                    const q = v[k] / (size[k] + r);
                    const ring = Math.round((Math.abs(q) * n - 1) / 2);
                    const angle = ring / steps * Math.PI / 4;
                    v[k] = Math.sign(q) * (size[k] + r * Math.tan(angle));
                }
                const core = v.clone().clamp(size.clone().negate(), size);
                v.sub(core).normalize();
                normal.setXYZ(i, v.x, v.y, v.z);
                core.addScaledVector(v, r);
                pos.setXYZ(i, core.x, core.y, core.z);
            }
            geometries.set(key, geo);
        }
        return part(p, geometries.get(key), c, x, y, z);
    }
 function cyl(p,r,h,m,x,y,z,axis='y',segments=64){
  let o=part(p,new T.CylinderGeometry(r,r,h,segments),m,x,y,z)
  if(axis==='x')o.rotation.z=-Math.PI/2
  if(axis==='z')o.rotation.x=Math.PI/2
  return o
 }
 function rod(p,a,b,r,m){
  let v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
  let o=cyl(p,r,d.length(),m,...v.addScaledVector(d,.5).toArray())
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
 }
 return {mat,box,cyl,rod,ball:(p,r,m,x,y,z)=>part(p,new T.SphereGeometry(r,48,32),m,x,y,z)}
}
