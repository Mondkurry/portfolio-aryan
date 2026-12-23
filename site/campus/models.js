function kit(T){
 const geometries=new Map()
 function primitive(key,build){
  if(!geometries.has(key))geometries.set(key,build())
  return geometries.get(key)
 }
 function mat(color,metalness=.08,roughness=.45,opacity=1){
  return new T.MeshStandardMaterial({color,metalness,roughness,opacity,transparent:opacity<1,depthWrite:opacity===1})
 }
 function part(p,g,m,x=0,y=0,z=0){
  let o=new T.Mesh(g,m?.isMaterial?m:mat(m));p.add(o);o.position.set(x,y,z);return o
 }
    function box(p, w, h, d, c, x = 0, y = 0, z = 0, r = 0) {
        if(!r)return part(p,primitive('Box'+[w,h,d],()=>new T.BoxGeometry(w,h,d)),c,x,y,z)
        r = Math.min(r, w * .49, h * .49, d * .49);
        const key = [w, h, d, r].join();
        if (!geometries.has(key)) {
            // Odd counts give each planar face its own tangent vertices.
            const steps = 1;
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
  let o=part(p,primitive('Cylinder'+[r,r,h,Math.min(segments,16)],()=>new T.CylinderGeometry(r,r,h,Math.min(segments,16))),m,x,y,z)
  if(axis==='x')o.rotation.z=-Math.PI/2
  if(axis==='z')o.rotation.x=Math.PI/2
  return o
 }
 function rod(p,a,b,r,m){
  let v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v)
  let o=cyl(p,r,d.length(),m,...v.addScaledVector(d,.5).toArray())
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
 }
 return {mat,box,cyl,rod,ball:(p,r,m,x,y,z)=>part(p,primitive('Sphere'+[r,12,8],()=>new T.SphereGeometry(r,12,8)),m,x,y,z)}
}

function hardware(T,scene,renderer){
const tour=true,isStatic=false,autoPlay=true;
    // Linear radiance map. The white cards are several stops above the
    // background so rough metal reflects a light source, not a grey sky.
    const data = new Uint16Array(256 * 128 * 4);
    for (let y = 0; y < 128; y++)
        for (let x = 0; x < 256; x++) {
            const u = x / 256, v = y / 128;
            const card = (a, b, w, h) => Math.exp(-(((u - a) / w) ** 8 + ((v - b) / h) ** 8));
            const floor = .42 * T.MathUtils.smoothstep(1 - v, .49, .74);
            const keyCard = card(.84, .69, .067, .084) * 6;
            const strip = card(.14, .61, .026, .13) * 5.2;
            const top = card(.55, .83, .23, .068) * 2.4;
            const front = card(.655, .56, .015, .12) * 2.1;
            for (let c = 0; c < 3; c++) {
                const light = .023 + floor + top + front + keyCard * [1, .955, .88][c] + strip * [.78, .87, 1][c];
                data[4 * (y * 256 + x) + c] = T.DataUtils.toHalfFloat(light);
            }
            data[4 * (y * 256 + x) + 3] = T.DataUtils.toHalfFloat(1);
        }
    const room = new T.DataTexture(data, 256, 128, T.RGBAFormat, T.HalfFloatType);
    room.mapping = T.EquirectangularReflectionMapping;
    room.needsUpdate = true;
    const grain = new Uint8Array(256 * 256);
    let seed = 37;
    for (let i = 0; i < grain.length; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        grain[i] = seed >>> 24;
    }
    const textureGrain = new T.DataTexture(grain, 256, 256, T.RedFormat);
    textureGrain.wrapS = textureGrain.wrapT = T.RepeatWrapping;
    textureGrain.generateMipmaps = true;
    textureGrain.minFilter = T.LinearMipmapLinearFilter;
    textureGrain.magFilter = T.LinearFilter;
    textureGrain.needsUpdate = true;
    scene.environment = room;
    scene.environmentIntensity = 1.05;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const keyLight = new T.DirectionalLight(0xfff3e2, 2.65);
    keyLight.position.set(-16, 32, 14);
    keyLight.castShadow = true;
    Object.assign(keyLight.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: .1, far: 78 });
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.normalBias = .005;
    keyLight.shadow.bias = -.00023;
    const rim = new T.DirectionalLight(0xf0f7ff, 1.25);
    rim.position.set(5, 3, -6);
    const fill = new T.DirectionalLight(0xd2e4ff, .58);
    fill.position.set(5, 2, 4);
    scene.add(keyLight, rim, fill);
    const black = 0x25292f, gray = 0x505964, silver = 0xc9d1d6, white = 0xf6f5f0, gold = 0xdba04b, blue = 0x416483, guide = 0x87939c, red = 0xd4182b, yellow = 0xffd117;
    const materials = new Map(), geometries = new Map();
    function group(parent, x = 0, y = 0, z = 0) {
        const g = new T.Group();
        g.position.set(x, y, z);
        parent.add(g);
        return g;
    }
    function blendBevels(geo) {
        const { position, normal } = geo.attributes;
        const bins = new Map();
        for (let i = 0; i < position.count; i++) {
            const key = [position.getX(i), position.getY(i), position.getZ(i)].map(v => Math.round(v * 1e5)).join();
            if (!bins.has(key))
                bins.set(key, []);
            bins.get(key).push(i);
        }
        for (const ids of bins.values()) {
            const vectors = ids.map(i => new T.Vector3().fromBufferAttribute(normal, i));
            ids.forEach((id, i) => {
                const sum = new T.Vector3();
                vectors.forEach(v => { if (v.dot(vectors[i]) > .84)
                    sum.add(v); });
                sum.normalize();
                normal.setXYZ(id, sum.x, sum.y, sum.z);
            });
        }
    }
    // Grain stays attached to each moving piece, including the turret and wheels.
    function studioMaterial(color) {
        let roughness = .56, metalness = .19, grainAmount = .15;
        if ([silver, 0x81888e, 0x87939c, 0x9da6aa, 0xcad1d3, 0x8c9498, 0x444647].includes(color)) {
            roughness = .295;
            metalness = .79;
            grainAmount = .10;
        }
        else if ([gold, 0xc8a466, 0xe1b363].includes(color)) {
            roughness = .285;
            metalness = .84;
            grainAmount = .09;
        }
        else if ([gray, 0x3d4149, 0x44474d, 0x545a60, 0x484e55, 0x76d479, 0x68cd62, 0x424749, blue, 0x565d66].includes(color)) {
            roughness = .445;
            metalness = .64;
            grainAmount = .24;
        }
        else if ([0x17191a, 0x090c10, yellow, red].includes(color)) {
            roughness = .84;
            metalness = .015;
            grainAmount = .25;
        }
        else if (color === white || color === 0xddd9d0) {
            roughness = .48;
            metalness = .28;
            grainAmount = .14;
        }
        else if ([0xbe162b, 0x1c222a, 0x303b48].includes(color)) {
            roughness = .285;
            metalness = .39;
            grainAmount = .065;
        }
        else if ([0x25493f, 0x366052, 0x47745c, 0x715341].includes(color)) {
            roughness = .88;
            metalness = 0;
            grainAmount = .32;
        }
        else if (color === 0xbc4b33) {
            roughness = .47;
            metalness = .31;
        }
        const finish = new T.MeshStandardMaterial({ color, metalness, roughness });
        finish.onBeforeCompile = shader => {
            shader.uniforms.grain = { value: textureGrain };
            shader.uniforms.amount = { value: grainAmount };
            shader.vertexShader = 'varying vec3 grainP;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ngrainP=position;');
            shader.fragmentShader = 'varying vec3 grainP; uniform sampler2D grain; uniform float amount;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
          vec2 st=grainP.xy+vec2(.68,.81)*grainP.z;
          float fleck=texture2D(grain,st*.54).r-.5;
          float satin=texture2D(grain,vec2(st.x*.081,st.y*.69)).r-.5;
          outgoingLight*=1.+amount*(fleck+.46*satin);
          #include <opaque_fragment>`);
        };
        return finish;
    }
    function part(p, geo, color, x = 0, y = 0, z = 0) {
        if (geo instanceof T.ExtrudeGeometry)
            blendBevels(geo);
        if (!materials.has(color))
            materials.set(color, studioMaterial(color));
        const m = new T.Mesh(geo, materials.get(color));
        m.castShadow = m.receiveShadow = true;
        p.add(m);
        m.position.set(x, y, z);
        return m;
    }
    // Round the edges by projecting each vertex onto a smaller box plus a radius.
    function box(p, w, h, d, c, x = 0, y = 0, z = 0, r = .014) {
        r = Math.min(r, w * .49, h * .49, d * .49);
        const key = [w, h, d, r].join();
        if (!geometries.has(key)) {
            // Odd counts give each planar face its own tangent vertices.
            const steps = 1;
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
    function disc(p, r, h, c, x, y, z, axis = 'y') {
        // Revolve a rounded rim, sharing the profile between identical parts.
        const key = "rim:" + r + "," + h;
        if (!geometries.has(key)) {
            const radius = Math.min(.017, r * .1, h * .21);
            const sections = r > .2 ? 32 : r > .08 ? 20 : 12;
            const points = [new T.Vector2(0, -h * .5)];
            const steps = r > .2 ? 3 : 2;
            for (const sign of [-1, 1]) {
                for (let i = 0; i <= steps; i++) {
                    const theta = ((sign < 0 ? i - steps : i) / steps) * Math.PI * .5;
                    points.push(new T.Vector2(r - radius + radius * Math.cos(theta), sign * (h * .5 - radius) + radius * Math.sin(theta)));
                }
            }
            points.push(new T.Vector2(0, h * .5));
            const geo = new T.LatheGeometry(points, sections);
            const normals = geo.attributes.normal;
            for (let a = 0; a <= sections; a++) {
                const phi = a * Math.PI * 2 / sections;
                for (let j = 0; j < points.length; j++) {
                    const theta = j <= steps + 1 ? Math.max(-1, (j - 1 - steps) / steps) : Math.min(1, (j - steps - 2) / steps);
                    const v = theta * Math.PI / 2;
                    normals.setXYZ(a * points.length + j, Math.sin(phi) * Math.cos(v), Math.sin(v), Math.cos(phi) * Math.cos(v));
                }
            }
            geometries.set(key, geo);
        }
        const m = part(p, geometries.get(key), c, x, y, z);
        if (axis === 'z')
            m.rotation.x = Math.PI / 2;
        if (axis === 'x')
            m.rotation.z = Math.PI / 2;
        return m;
    }
    function sphere(p, r, c, x, y, z) { return part(p, new T.SphereGeometry(r, 16, 10), c, x, y, z); }
    function tube(p, points, r, c) {
        const curve = new T.CatmullRomCurve3(points.map(a => new T.Vector3(a[0], a[1], a[2])));
        return part(p, new T.TubeGeometry(curve, 25, r, 8), c);
    }
    const shade = document.createElement('canvas');
    shade.width = shade.height = 128;
    const ctx = shade.getContext('2d'), gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, '#19203888');
    gradient.addColorStop(.55, '#19203838');
    gradient.addColorStop(1, '#19203800');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
    const texture = new T.CanvasTexture(shade);
    function shadow(parent, w, d, opacity = .65) {
        const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity }));
        m.rotation.x = -Math.PI / 2;
        m.position.y = .002;
        parent.add(m);
        return m;
    }
    const roots = {};
    function project(id) {
        const g = group(scene);
        g.userData.id = id;
        roots[id] = g;
        return g;
    }
    const sides = [-1, 1];
    function beam(p, a, b, w, c, d = w) {
        const from = new T.Vector3(a[0], a[1], a[2]), to = new T.Vector3(b[0], b[1], b[2]);
        const m = box(p, w, from.distanceTo(to), d, c);
        m.position.lerpVectors(from, to, .5);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize());
        return m;
    }
    // Open equipment bays and corner guide rails from the paired CubeSat render.
    // Exterior finishes follow the photographed prototypes. Repeat the etched
    // panel pattern as instances so all four panels share the same geometry.
    function satellite(id, tall) {
        const g = group(project(id)), h = tall ? 1.98 : 1, rail = tall ? silver : 0x26272d;
        for (const s of sides) {
            for (const k of sides) {
                box(g, .082, h + .147, .082, rail, s * .459, 0, k * .459, .006);
                for (const y of sides) {
                    disc(g, .029, .012, guide, s * .352, y * (h / 2 + .035), k * .351);
                    disc(g, .013, .014, black, s * .352, y * (h / 2 + .036), k * .351);
                }
            }
            box(g, .968, .062, .968, rail, 0, s * h / 2, 0, .006);
        }
        if (tall) {
            const panel = group(g);
            box(panel, .842, 1.934, .018, 0x81888e, 0, 0, .466, .003);
            const tile = new T.InstancedMesh(new T.BoxGeometry(.262, .294, .012), studioMaterial(0xd7dfe4), 72);
            const tab = new T.InstancedMesh(new T.BoxGeometry(.034, .116, .01), studioMaterial(0xe8af68), 144);
            const matrix = new T.Matrix4();
            let n = 0;
            for (let face = 0; face < 4; face++) {
                const angle = face * Math.PI / 2;
                if (face)
                    g.add(panel.clone().rotateY(angle));
                const orient = new T.Matrix4().makeRotationY(angle);
                for (let r = 0; r < 6; r++)
                    for (let c = -1; c <= 1; c++) {
                        const y = (r - 2.5) * .307;
                        tile.setMatrixAt(n, matrix.makeTranslation(c * .275, y, .481).premultiply(orient));
                        for (const k of [0, 1])
                            tab.setMatrixAt(2 * n + k, matrix.makeTranslation(c * .275 + .125, y + (k - .5) * .145, .492).premultiply(orient));
                        n++;
                    }
                const rim = group(g);
                rim.rotation.y = angle;
                for (const x of sides)
                    for (const y of sides) {
                        disc(rim, .035, .018, black, x * .354, y * .864, .491, 'z');
                        disc(rim, .016, .023, gray, x * .354, y * .864, .491, 'z');
                    }
                box(rim, .17, .012, .119, guide, 0, 1.023, .208, .005);
                box(rim, .126, .013, .091, 0x9da6aa, 0, 1.024, .208, .004);
                box(rim, .025, .012, .059, gray, 0, 1.024, .452, .004);
            }
            disc(g, .058, .013, black, 0, 1.024, 0);
            g.add(tile, tab);
        }
        else {
            const pcb = 0x165c49;
            for (const x of sides)
                for (const z of sides) {
                    disc(g, .022, .856, black, x * .351, .013, z * .352);
                    disc(g, .031, .043, guide, x * .351, .414, z * .352);
                }
            for (const y of [.136, .246, .358]) {
                box(g, .764, .021, .767, pcb, 0, y, 0, .003);
                box(g, .472, .046, .408, black, 0, y + .035, 0, .004);
                for (const x of sides)
                    box(g, .074, .061, .088, guide, x * .273, y + .037, .269, .003);
            }
            box(g, .773, .031, .756, white, 0, -.335, 0, .009);
            box(g, .644, .27, .624, 0x18191d, 0, -.156, 0, .028);
            box(g, .717, .042, .692, rail, 0, .031, 0, .005);
            for (const z of sides) {
                box(g, .573, .151, .028, black, 0, -.179, z * .314, .009);
                for (const x of sides)
                    disc(g, .018, .017, gray, x * .231, -.182, z * .332, 'z');
            }
            for (const [i, c] of [red, black, 0xe4b141].entries()) {
                tube(g, [[-.26, .231, .23], [-.394, .09, .212 - i * .055], [-.389, -.147, .163 - i * .055], [-.31, -.216, .132 - i * .055]], .012, c);
            }
        }
        // Satellite shadows are enabled only in the space shot.
        return g;
    }
    const one = satellite('satellite1', false), two = satellite('satellite2', true);
    for (const sat of [one, two])
        sat.traverse(node => { node.castShadow = tour && !isStatic; });
    const cubes = project('cubes');
    const blocks = sides.concat(0).map(i => {
        const g = group(cubes);
        shadow(g, 1.65, 1.5, .78);
        shadow(g, 1.12, 1.13, .9);
        const color = i === 0 ? 0x424749 : i === 1 ? 0x68cd62 : 0x76d479;
        if (i !== -1)
            box(g, .835, .755, .835, color, 0, .383, 0, .036);
        box(g, .805, .018, .8, black, 0, .764);
        box(g, .832, .074, .832, color, 0, .806, 0, .024);
        for (const s of sides) {
            for (const k of sides)
                disc(g, .033, .009, gold, s * .415, .43, k * .088, 'x');
            for (let j = -1; j <= 1; j++)
                box(g, .029, .006, .075, 0x335343, j * .047, .843, s * .074);
        }
        return { g, i };
    });
    const [lamp, sonar, speaker] = blocks.map(b => b.g);
    const lens = box(lamp, .726, .668, .716, 0xf5ffed, 0, .39, .075, .035);
    // White diffuser in an open edge frame.
    for (const x of sides)
        for (const z of sides)
            box(lamp, .065, .748, .065, 0x76d479, x * .384, .4, z * .384);
    box(lamp, .83, .077, .83, 0x76d479, 0, .047, 0, .02);
    lens.scale.z = 1.055;
    lens.position.z = 0;
    lens.material = lens.material.clone();
    lens.material.emissive.setHex(0xffe68c);
    const lampGlow = new T.PointLight(0xffd299, 0, 1.42, 2);
    lamp.add(lampGlow);
    lampGlow.position.set(0, .44, .53);
    const pool = shadow(lamp, 2, 1.6);
    pool.material.color.setHex(0xffd240);
    pool.material.blending = T.AdditiveBlending;
    pool.position.z = .33;
    for (const s of sides) {
        disc(sonar, .106, .065, silver, s * .142, .418, .433, 'z');
        disc(sonar, .087, .071, black, s * .142, .418, .436, 'z');
        disc(sonar, .065, .075, gray, s * .142, .418, .436, 'z');
    }
    for (let j = -2; j <= 2; j++) {
        const x = j * .053;
        tube(speaker, [[x, .278, .418], [x - .014, .35, .418], [x + .014, .46, .418], [x, .535, .418]], .016, 0x0e1318);
    }
    // Twin contact stations and centered display from All Cubes.png.
    const controller=group(cubes);
    shadow(controller,2.46,1.6,.85);
    box(controller,1.67,.755,.835,0x424749,0,.383,0,.037);
    box(controller,1.64,.018,.8,black,0,.764);
    box(controller,1.67,.074,.832,0x424749,0,.806,0,.024);
    for(const side of sides){
        for(const k of sides){
            disc(controller,.033,.009,gold,side*.835,.43,k*.088,'x');
            for(let j=-1;j<=1;j++)
                box(controller,.029,.006,.075,0x182022,side*.418+j*.047,.843,k*.074);
        }
    }
    box(controller,.85,.597,.022,0x62696c,0,.391,.417,.01);
    box(controller,.812,.561,.022,0x0c1219,0,.391,.429,.01);
    const face=group(controller,0,.402,.445);
    const eyes=sides.map(s=>box(face,.059,.131,.01,0xb6fff3,s*.159,.025,0,.005));
    tube(face,[[-.074,-.071,0],[0,-.107,0],[.074,-.071,0]],.013,0xb6fff3);
    face.children.forEach(m=>{m.material.emissive.setHex(0x80ffe8);m.material.emissiveIntensity=1.2;m.castShadow=false});
    const notes = group(speaker);
    for (const x of [-.078, .078]) {
        sphere(notes, .052, gray, x, 0, 0).scale.set(1, .76, .38);
        box(notes, .02, .19, .018, gray, x + .04, .1);
    }
    box(notes, .174, .034, .018, gray, .04, .188);
    const waves = [0, 1, 2].map(i => {
        const arc = part(sonar, new T.TorusGeometry(.14 + .086 * i, .011, 16, 64, 1.64), blue, .42, .42, .32);
        arc.rotation.z = -.82;
        arc.material = arc.material.clone();
        arc.material.transparent = true;
        return arc;
    });
    // Housed cleaning roller. Travel and linkage motion await confirmation.
    const cleaner = project('matic');
    shadow(cleaner, 3.25, 3.6, .87);
    shadow(cleaner, 2, 2.4, .9);
    box(cleaner, 1.55, 1.08, 1.59, white, 0, .68, 0, .175);
    // Rounded footprint with a thin, flat lid.
    function lid(w, d, y, h, r, c, z = 0) {
        const shape = new T.Shape();
        const x = w / 2 - r, v = d / 2 - r;
        shape.absarc(x, v, r, 0, Math.PI / 2, false);
        shape.absarc(-x, v, r, Math.PI / 2, Math.PI, false);
        shape.absarc(-x, -v, r, Math.PI, 1.5 * Math.PI, false);
        shape.absarc(x, -v, r, 1.5 * Math.PI, 2 * Math.PI, false);
        shape.closePath();
        const m = part(cleaner, new T.ExtrudeGeometry(shape, { depth: h, bevelThickness: .008, bevelSize: .008, bevelSegments: 8, curveSegments: 32 }), c, 0, y, z);
        m.rotation.x = -Math.PI / 2;
    }
    lid(1.56, 1.6, 1.133, .163, .22, black);
    lid(1.31, 1.135, 1.303, .017, .147, white, -.097);
    lid(.43, .161, 1.302, .009, .038, gray, .612);
    disc(cleaner, .058, .015, gray, .425, 1.304, .614);
    for (const s of sides) {
        disc(cleaner, .514, .227, 0x17191a, s * .702, .514, .145, 'x');
        disc(cleaner, .468, .24, white, s * .711, .514, .145, 'x');
        disc(cleaner, .044, .031, 0x090c10, s * .342, 1.21, .798, 'z');
        disc(cleaner, .016, .035, gray, s * .342, 1.215, .799, 'z');
    }
    const head = group(cleaner, 0, 0, 1.176);
    shadow(head, 2.41, 1.06, .88);
    box(head, .717, .366, .557, white, 0, .36, -.35, .086);
    box(head, 1.74, .469, .674, white, 0, .304, 0, .112);
    disc(head, .094, 1.49, gray, 0, .1, .153, 'x');
    for (const s of sides)
        box(head, .026, .375, .574, silver, s * .794, .309, 0);
    const logo = document.createElement('canvas');
    logo.width = 256;
    logo.height = 80;
    const ink = logo.getContext('2d');
    ink.font = 'bold 72px Arial';
    ink.fillText('matic', 12, 67);
    const badge = new T.Mesh(new T.PlaneGeometry(.304, .096), new T.MeshBasicMaterial({ map: new T.CanvasTexture(logo), transparent: true }));
    badge.rotation.x = -Math.PI / 2;
    badge.position.set(.525, .541, -.107);
    head.add(badge);
    // Robot coordinates: +Z intake, -Z rear. The ball path and barrel share
    // one exit tangent, including the rotation of the entire chassis.
    const field = project('frc'), robot = group(field);
    shadow(robot, 4, 3.85, .88);
    shadow(robot, 2.87, 2.89, 1);
    box(robot, 1.94, .116, 1.89, gray, 0, .175);
    box(robot, 1.76, .067, 1.73, 0x343639, 0, .254);
    const tire = 0x17191a, alloy = 0xcad1d3;
    const lime = 0x3bb821, cobalt = 0x217ba3;
    // The three exposed intake shafts sit ahead of a continuous fabric bumper.
    const label = document.createElement('canvas');
    label.width = 512;
    label.height = 180;
    const pen = label.getContext('2d');
    pen.fillStyle = 'white';
    pen.textAlign = 'center';
    pen.font = '900 172px Arial';
    pen.fillText('840', 256, 152);
    const numberMaterial = new T.MeshBasicMaterial({ map: new T.CanvasTexture(label), transparent: true, depthWrite: false, toneMapped: false });
    for (const s of sides) {
        box(robot, 2.18, .30, .205, red, 0, .258, s * .987, .044);
        box(robot, .205, .30, 2.097, red, s * .988, .258, 0, .044);
        for (const axis of ['x', 'z']) {
            const decal = new T.Mesh(new T.PlaneGeometry(.818, .292), numberMaterial);
            decal.position.set(axis === 'x' ? s * 1.093 : 0, .256, axis === 'z' ? s * 1.093 : 0);
            decal.rotation.y = axis === 'x' ? s * Math.PI / 2 : s === 1 ? 0 : Math.PI;
            robot.add(decal);
        }
    }
    const clearShield = new T.MeshStandardMaterial({
        color: 0xbdd8e4, roughness: .2, metalness: .13, transparent: true,
        opacity: .23, depthWrite: false, side: T.DoubleSide
    });
    // Profiles are drawn in the side elevation (forward, height).
    function cheek(p, x, outline, depth, clear = false, windows = [], finish = alloy) {
        const shape = new T.Shape(outline.map(([z, y]) => new T.Vector2(z, y)));
        for (const loop of windows)
            shape.holes.push(new T.Path(loop.map(([z, y]) => new T.Vector2(z, y))));
        const geo = new T.ExtrudeGeometry(shape, { depth, bevelThickness: .004, bevelSize: .006, bevelSegments: 4 });
        const plate = part(p, geo, finish, x + depth / 2, 0, 0);
        plate.rotation.y = -Math.PI / 2;
        if (clear) {
            plate.material = clearShield;
            plate.castShadow = false;
            const pts = outline.concat([outline[0]]).map(([z, y]) => new T.Vector3(x, y, z));
            part(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'catmullrom', .045), 80, .009, 8), guide);
        }
    }
    // Small repeated marks on the drilled rail faces share a draw call.
    const drillPoints = [];
    function drilling(x, y, z) {
        drillPoints.push(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, y, z));
    }
    // Left/right are relative to the machine facing its intake (+Z).
    function decal(p, side, x, y, z, w, h, lines, dark = false) {
        const label = document.createElement('canvas');
        label.width = 512;
        label.height = Math.round(512 * h / w);
        const ctx = label.getContext('2d');
        ctx.fillStyle = dark ? '#21262b' : '#fafaf8';
        ctx.fillRect(0, 0, 512, label.height);
        const step = label.height / lines.length;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        lines.forEach((line, i) => {
            ctx.font = 'bold ' + Math.round(step * .78) + 'px Arial';
            ctx.fillStyle = dark ? '#fafafa' : line === 'NASA' ? '#174f9f' : line === 'SOLIDWORKS' ? '#be2027' : line === 'Google' ? '#3275cb' : '#154666';
            ctx.fillText(line, 256, (i + .54) * step, 475);
        });
        const map = new T.CanvasTexture(label);
        map.colorSpace = T.SRGBColorSpace;
        const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false }));
        m.rotation.y = side * Math.PI / 2;
        m.position.set(side * x, y, z);
        p.add(m);
        return m;
    }
    const sponsor = (s) => s > 0 ? ['NASA', 'Google'] : ['SOLIDWORKS', 'Intuitive'];
    const armMarks = [];
    function armDrill(x, y, z) {
        armMarks.push(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, y, z));
    }
    const pivot = group(robot, 0, .405, -.688), arm = group(pivot, 0, -.405, .688);
    "use strict";
    "use strict";
    "use strict";
    "use strict";
    const nose = [[.565, .971], [1.082, 1.04], [1.39, .967], [1.636, .705], [1.617, .551], [1.553, .502], [1.152, .491], [.915, .646], [.565, .741]];
    const rollers = [[.655, 1.54], [.884, 1.34], [.95, .986]];
    const rolling = [];
    const linkages = [];
    const bearing = (z, y, r) => Array.from({ length: 48 }, (_, j) => [z + r * Math.cos(j * Math.PI / 24), y + r * Math.sin(j * Math.PI / 24)]);
    for (const [y, z] of rollers) {
        const shaft = group(arm, 0, y, z);
        rolling.push(shaft);
        disc(shaft, .038, 1.79, guide, 0, 0, 0, 'x');
        disc(shaft, .057, 1.43, tire, 0, 0, 0, 'x');
        for (const s of sides) {
            disc(shaft, .068, .084, black, s * .71, 0, 0, 'x');
            disc(shaft, .059, .028, silver, s * .831, 0, 0, 'x');
            disc(shaft, .031, .031, gray, s * .874, 0, 0, 'x');
            box(shaft, .055, .006, .011, gray, s * .592, .057, 0, .002);
            part(arm, new T.TorusGeometry(.063, .008, 10, 48), guide, s * .812, y, z).rotation.y = Math.PI / 2;
        }
    }
    // Shafts were constructed from the nose inward. Number from the hopper.
    const [third, second, first] = rolling;
    const motorShaft = group(arm, 0, .708, 1.014);
    disc(motorShaft, .026, .127, silver, .843, 0, 0, 'x');
    const drives = [...rolling, motorShaft];
    function beltRun(side, from, to) {
        // A single extruded loop wraps both pulleys, including the return span.
        const dz = to.position.z - from.position.z, dy = to.position.y - from.position.y;
        const length = Math.hypot(dz, dy);
        const profile = (r) => {
            const path = new T.Path();
            path.moveTo(0, -r);
            path.lineTo(length, -r);
            path.absarc(length, 0, r, -Math.PI / 2, Math.PI / 2, false);
            path.lineTo(0, r);
            path.absarc(0, 0, r, Math.PI / 2, 3 * Math.PI / 2, false);
            return path.getPoints(30);
        };
        const loop = new T.Shape(profile(.067));
        loop.holes.push(new T.Path(profile(.053).reverse()));
        const frame = group(arm, side * .864, from.position.y, from.position.z);
        frame.rotation.x = -Math.atan2(dy, dz);
        const geo = new T.ExtrudeGeometry(loop, { depth: .031, bevelThickness: .0015, bevelSize: .0015, bevelSegments: 3 });
        part(frame, geo, tire, .0155).rotation.y = -Math.PI / 2;
        for (const hub of [from, to]) {
            disc(hub, .052, .04, gray, side * .864, 0, 0, 'x');
            disc(hub, .056, .008, alloy, side * .887, 0, 0, 'x');
            disc(hub, .034, .012, black, side * .897, 0, 0, 'x');
            disc(hub, .018, .014, silver, side * .904, 0, 0, 'x');
            disc(hub, .006, .004, gray, side * .892, .043, 0, 'x');
        }
    }
    beltRun(1, motorShaft, first);
    beltRun(-1, first, second);
    beltRun(1, second, third);
    box(arm, 1.6, .067, .044, alloy, 0, .971, 1.154, .006).rotation.x = .35;
    box(robot, 1.48, .045, .56, guide, 0, .358, .805, .009).rotation.x = -.145;
    box(robot, 1.37, .038, .85, guide, 0, .31, .145, .009);
    for (const s of sides) {
        const x = s * .798;
        cheek(arm, x, nose, .023, true, rollers.map(([y, z]) => bearing(z, y, .067)).concat([bearing(1.014, .708, .046)]));
        decal(arm, s, .817, .654, 1.257, .292, .167, sponsor(s));
        if (s === -1)
            disc(arm, .045, .052, guide, s * .812, .708, 1.014, 'x');
        if (s === 1) {
            disc(arm, .092, .204, tire, .704, .708, 1.014, 'x');
            disc(arm, .074, .024, red, .597, .708, 1.014, 'x');
            tube(arm, [[.592, .7, 1.014], [.61, .638, 1.06], [.752, .662, .85], [.759, .808, .37]], .012, red);
        }
        for (const z of [-.712, 0, .712]) {
            disc(robot, .169, .135, tire, s * .845, .169, z, 'x');
            const footprint = shadow(robot, .55, .56, .99);
            footprint.position.set(s * .846, .003, z);
        }
        box(robot, .101, .085, 1.78, guide, s * .823, .391, 0);
        // Side rails, drilled knuckle plates and pneumatic links in the pickup pose.
        beam(arm, [x, .405, -.688], [x, .836, .155], .092, alloy, .108);
        cheek(arm, x, [[.049, .836], [.167, .937], [.887, .977], [.889, .849], [.395, .812], [.179, .752]], .095, false, [[[.242, .907], [.376, .907], [.338, .85], [.235, .831]]]);
        cheek(arm, x + s * .056, [[.019, .82], [.161, .919], [.245, .919], [.171, .776]], .012, false, [], red);
        for (let i = 0; i < 9; i++)
            armDrill(x + s * .054, .868 + i * .005, .413 + i * .05);
        for (let i = 0; i < 11; i++)
            armDrill(x + s * .056, .442 + i * .035, -.583 + i * .065);
        disc(arm, .061, .142, black, x, .831, .155, 'x');
        disc(arm, .037, .154, silver, x, .831, .155, 'x');
        // Pivot bushing, short cylinder over the middle axle and return cord.
        disc(robot, .078, .159, black, x, .405, -.688, 'x');
        disc(robot, .052, .172, gold, x, .405, -.688, 'x');
        disc(robot, .025, .184, silver, x, .405, -.688, 'x');
        const rod = disc(robot, .019, 1, silver, 0, 0, 0);
        const barrel = disc(robot, .044, 1, guide, 0, 0, 0);
        const cord = disc(robot, .011, 1, black, 0, 0, 0);
        box(robot, .07, .094, .119, guide, s * .874, .451, .021);
        // Large climb cylinders with separately moving, flexible hook strips.
        const climb = group(robot, s * .692, .463, -.647);
        climb.rotation.x = .927;
        disc(climb, .067, 1.01, alloy, 0, .505, 0);
        for (const y of [.062, .964]) {
            disc(climb, .077, .073, guide, 0, y, 0);
            disc(climb, .022, .061, cobalt, 0, y, .08, 'z');
        }
        tube(climb, [[0, .965, .093], [.04, .848, .105], [.048, .148, .109], [0, .065, .102]], .01, 0x265b79);
        const piston = group(climb, 0, 1.01, 0);
        const hook = group(piston, 0, .135, 0);
        const strip = group(hook, 0, -.135, 0);
        disc(piston, .028, .55, silver, 0, -.175, 0);
        cheek(strip, 0, [[-.055, .084], [.058, .084], [.059, .402], [-.081, .402], [-.081, .343], [-.005, .342], [-.005, .169], [-.055, .165]], .029, true);
        box(piston, .073, .048, .101, 0x253572, 0, .112, 0);
        linkages.push({ rod, cord, barrel, piston, hook });
        // Stacked V wheels. Static views do not establish the drive directions.
        for (const y of [.369, .791])
            beam(robot, [s * .669, y, .63], [s * .413, y, -.092], .081, alloy, .054);
        for (let j = 0; j < 3; j++) {
            const tx = s * (.451 + j * .101), tz = .004 + j * .257;
            disc(robot, .031, .48, silver, tx, .596, tz);
            for (const y of [.476, .682]) {
                disc(robot, .105, .086, 0xabadab, tx, y, tz);
                disc(robot, .058, .094, guide, tx, y, tz);
            }
            disc(robot, .05, .036, black, tx, .827, tz);
            disc(robot, .026, .022, silver, tx, .855, tz);
        }
        beam(robot, [s * .451, .83, .004], [s * .653, .83, .518], .022, tire, .026);
        for (const z of [-.808, -.132]) {
            box(robot, .067, 1.036, .072, alloy, s * .363, .854, z, .007);
            for (let j = 0; j < 11; j++)
                drilling(s * .398, .455 + j * .082, z);
        }
        // Leave the elevator open. Chain runs on opposite faces of the sprockets.
        for (const y of [.902, 1.139]) {
            disc(robot, .085, .041, tire, s * .428, y, -.116, 'x');
            disc(robot, .056, .044, guide, s * .434, y, -.116, 'x');
            disc(robot, .022, .051, silver, s * .445, y, -.116, 'x');
        }
        for (const z of [-.196, -.036])
            box(robot, .026, .237, .019, tire, s * .428, 1.0205, z);
        for (const y of [.449, 1.239])
            box(robot, .058, .06, .694, silver, s * .363, y, -.47);
        // Period control system. Simplified connector and breaker banks.
        const rio = s === 1;
        box(robot, .064, .486, .409, black, s * .399, .948, -.534);
        box(robot, .034, .432, .362, rio ? red : 0x373940, s * .438, .948, -.534);
        decal(robot, s, .459, .974, -.534, .23, .068, [rio ? 'NI roboRIO' : 'CTRE PDP'], true);
        for (const k of sides) {
            box(robot, .04, .357, .073, black, s * .464, .954, -.534 + k * .151);
            for (let j = 0; j < 8; j++) {
                const tint = rio ? (j < 2 ? alloy : 0x393c3d) : j < 4 ? 0xe2a42f : 0xb9b1a0;
                box(robot, .033, .03, .052, tint, s * .489, .799 + j * .044, -.534 + k * .15, .003);
            }
        }
        for (let j = 0; j < 4; j++)
            box(robot, .023, .048, .035, j < 2 ? silver : black, s * .466, 1.09, -.604 + j * .048, .003);
        for (const k of sides)
            disc(robot, .024, .03, k === 1 ? red : black, s * .476, .785, -.534 + k * .054, 'x');
        disc(robot, .098, .186, tire, s * .478, .556, -.364, 'x');
        disc(robot, .075, .027, guide, s * .58, .556, -.364, 'x');
        box(robot, .101, .125, .254, guide, s * .448, .571, -.672);
        for (let j = 0; j < 3; j++) {
            disc(robot, .024, .038, gold, s * .509, .596, -.751 + j * .072, 'x');
            tube(robot, [[s * .529, .596, -.751 + j * .072], [s * .585, .623, -.74 + j * .06], [s * .6, .514, -.61 + j * .04], [s * .69, .479, -.56 + j * .021]], .009, cobalt);
        }
        for (const [j, c] of [black, red, black].entries()) {
            const a = .024 * j;
            tube(robot, [[s * .414, .938 + a, -.6], [s * .49, .864 + a, -.599], [s * (.526 + a), .802, -.418], [s * .482, .719, -.24 - a], [s * .451, .462, -.329]], .009, c);
        }
        for (const [j, c] of [red, black, 0xf2ece2].entries()) {
            const a = .036 * j;
            tube(robot, [[s * .41, .737, -.631], [s * (.555 + a), .583 + a, -.769], [s * (.678 + a), .381, -.513], [s * (.615 + a), .385, .135]], .011, c);
        }
        for (let j = 0; j < 7; j++)
            drilling(s * .437, 1.299, -.749 + j * .092);
    }
    const drill = new T.InstancedMesh(new T.CircleGeometry(.014, 16), studioMaterial(black), drillPoints.length);
    drill.material.side = T.DoubleSide;
    drillPoints.forEach((m, i) => drill.setMatrixAt(i, m));
    robot.add(drill);
    const marks = new T.InstancedMesh(drill.geometry, drill.material, armMarks.length);
    armMarks.forEach((m, i) => marks.setMatrixAt(i, m));
    arm.add(marks);
    // Two lower omni wheels and three upper green rollers.
    for (const y of [.902, 1.139])
        disc(robot, .027, .915, silver, 0, y, -.116, 'x');
    for (const s of sides) {
        const hub = group(robot, s * .128, .902, -.116);
        disc(hub, .089, .091, tire, 0, 0, 0, 'x');
        for (let j = 0; j < 8; j++) {
            const rim = group(hub);
            rim.rotation.x = j * Math.PI / 4;
            disc(rim, .022, .068, j % 2 ? black : 0xaaa89f, 0, .093, 0, 'z');
        }
    }
    for (const x of [-.166, 0, .166]) {
        disc(robot, .114, .098, lime, x, 1.139, -.116, 'x');
        disc(robot, .061, .112, 0x248037, x, 1.139, -.116, 'x');
    }
    // The turntable stays open through the center for the elevator.
    for (const s of sides) {
        box(robot, .128, .083, .848, silver, s * .369, 1.299, -.477);
        box(robot, .762, .081, .096, silver, 0, 1.299, -.477 + s * .386);
    }
    // Local +Z faces the intake. The hood opens toward -Z, along the shot.
    const pitch = .74, turret = group(robot, 0, 1.534, -.476);
    part(robot, new T.TorusGeometry(.356, .042, 16, 88), black, 0, 1.365, -.476).rotation.x = Math.PI / 2;
    // Tangent entry at the tower axis. One radius drives wheel, backing and ball.
    const ballR = .223, wheelR = .16, track = wheelR + ballR, back = track + ballR;
    const sweep = Math.PI / 2 - pitch, axisY = .085;
    const orbit = (a, r = track) => new T.Vector3(0, axisY + r * Math.sin(a), -track + r * Math.cos(a));
    const hood = [[-.493, -.078], [-.498, .156], [-.377, .234], [-.086, .58], [.089, .557], [.276, .293], [.29, -.08]];
    const windows = [[[-.233, .198], [-.058, .408], [.048, .199]], [[.104, .179], [.207, .179], [.201, .031]]];
    const wheel = group(turret, 0, axisY, -track);
    for (const s of sides) {
        box(turret, .125, .035, .816, guide, s * .319, -.119, -.048, .008);
        box(turret, .768, .036, .072, alloy, 0, -.119, s * .361, .006);
        cheek(turret, s * .284, hood, .023, true, [...windows, bearing(-track, axisY, .065), bearing(.195, -.003, .033)]);
        beam(turret, [s * .308, .145, -.403], [s * .308, .548, -.075], .04, alloy);
        beam(turret, [s * .31, .02, .235], [s * .31, .531, .041], .036, silver);
        decal(turret, s, .341, .066, -.109, .255, .128, sponsor(s));
        disc(turret, .098, .154, tire, s * .407, axisY, -track, 'x');
        disc(turret, .075, .019, gray, s * .488, axisY, -track, 'x');
        disc(turret, .039, .02, silver, s * .501, axisY, -track, 'x');
        disc(turret, .038, .083, guide, s * .311, -.003, .195, 'x');
        beam(turret, [s * .327, .004, .234], [s * .327, .408, .117], .036, cobalt);
        tube(turret, [[s * .344, .003, .196], [s * .387, .231, .209], [s * .343, .412, .136], [s * .31, .51, .059]], .009, cobalt);
        const rail = Array.from({ length: 25 }, (_, j) => { const v = orbit(sweep * j / 24, back + .025); return [s * .254, v.y, v.z]; });
        tube(turret, rail, .021, alloy);
    }
    const arcPoints = (r) => Array.from({ length: 49 }, (_, i) => { const v = orbit(sweep * i / 48, r); return [v.z, v.y]; });
    cheek(turret, 0, arcPoints(back + .007).concat(arcPoints(back + .022).reverse()), .469, false, [], guide);
    for (const angle of [0, sweep]) {
        const v = orbit(angle, back + .048);
        disc(turret, .021, .655, alloy, 0, v.y, v.z, 'x');
    }
    disc(wheel, .032, .85, silver, 0, 0, 0, 'x');
    for (const x of [-.133, 0, .133]) {
        disc(wheel, wheelR, .127, tire, x, 0, 0, 'x');
        for (const k of sides)
            box(wheel, .11, .003, .012, 0x414348, x, k * .1579, 0, .001);
    }
    const vision = group(turret, 0, .073, -.61);
    vision.rotation.x = .24;
    for (const x of [-.18, .18])
        beam(turret, [x, -.11, -.374], [x, .023, -.612], .031, guide);
    box(vision, .395, .152, .091, black);
    disc(vision, .052, .037, gray, 0, 0, -.057, 'z');
    disc(vision, .037, .042, 0x090c10, 0, 0, -.061, 'z');
    const leds = new T.MeshBasicMaterial({ color: 0x14ff58, toneMapped: false });
    for (const k of sides)
        for (const j of sides)
            for (const off of [.092, .149]) {
                const led = disc(vision, .018, .009, black, k * off, j * .032, -.049, 'z');
                led.material = leds;
            }
    const glowCam = new T.PointLight(0x16ff65, 0, .76, 2);
    vision.add(glowCam);
    glowCam.position.z = -.135;
    const halo = new T.Mesh(new T.PlaneGeometry(.78, .41), new T.MeshBasicMaterial({
        map: texture, color: 0x30ff70, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false
    }));
    halo.rotation.y = Math.PI;
    halo.position.z = -.086;
    vision.add(halo);
    // Stay below the turntable until beyond its swept radius. The service
    // loop follows the outside of the turret and enters from the cheek side.
    const socket = group(turret, -.36, .387, -.081);
    disc(socket, .042, .119, guide, 0, 0, 0, 'x');
    disc(socket, .049, .021, black, -.05, 0, 0, 'x');
    const hosePath = new T.CatmullRomCurve3(Array.from({ length: 12 }, () => new T.Vector3()));
    const routeCarrier = (yaw) => {
        const pts = hosePath.points;
        const start = -1.14, end = yaw - .11;
        const previous = new T.Vector3(), mid = new T.Vector3();
        // Solve the free bow against the control polygon length. The two
        // terminations stay fixed to their own assemblies throughout the sweep.
        const bow = (slack) => {
            pts[0].set(-.382, 1.09, -.755);
            pts[1].set(-.431, 1.12, -1.021);
            let length = 0;
            for (let j = 0; j <= 6; j++) {
                const t = j / 6, theta = start + (end - start) * t;
                const radius = .827 + slack * Math.sin(t * Math.PI);
                const point = pts[2 + j];
                point.set(-radius * Math.cos(theta), 1.241 + .493 * t, turret.position.z + radius * Math.sin(theta));
            }
            pts[9].set(-.729, .433, -.08);
            pts[10].set(-.562, .462, -.081);
            pts[11].set(-.412, .387, -.081);
            for (let j = 9; j <= 11; j++)
                pts[j].applyAxisAngle(up, yaw).add(turret.position);
            // Round the changes in direction without moving either attachment.
            for (let pass = 0; pass < 2; pass++) {
                previous.copy(pts[0]);
                for (let j = 1; j < 11; j++) {
                    mid.copy(pts[j]);
                    pts[j].multiplyScalar(.56).addScaledVector(previous, .22).addScaledVector(pts[j + 1], .22);
                    previous.copy(mid);
                }
            }
            for (let j = 1; j < 12; j++)
                length += pts[j].distanceTo(pts[j - 1]);
            return length;
        };
        let low = 0, high = .84;
        for (let pass = 0; pass < 11; pass++) {
            const mid = (low + high) * .5;
            if (bow(mid) < 2.397)
                low = mid;
            else
                high = mid;
        }
        hosePath.updateArcLengths();
    };
    const up = new T.Vector3(0, 1, 0);
    routeCarrier(0);
    const hose = part(robot, new T.TubeGeometry(hosePath, 48, .032, 20), guide);
    hose.frustumCulled = false;
    const aim = (u) => -2.57 + 2.75 * smooth((u - 1.83) / 1.58) - .16 * smooth((u - 4.08) / .31) - 2.59 * smooth((u - 5.22) / 1.87);
    const axis = new T.Vector3(1, 0, 0), vertical = new T.Vector3(0, 1, 0);
    function spanLink(m, a, b) {
        m.position.lerpVectors(a, b, .5);
        m.scale.y = a.distanceTo(b);
        m.quaternion.setFromUnitVectors(vertical, b.clone().sub(a).normalize());
    }
    function swivel(u) {
        const yaw = aim(u);
        turret.rotation.y = yaw;
        const signal = smooth(u / .22) * (1 - smooth((u - 4.93) / .39));
        leds.color.setHex(0x244836).lerp(new T.Color(0x33ff65), signal);
        glowCam.intensity = .035 * signal;
        halo.material.opacity = 3.6 * signal;
        wheel.rotation.x = -30 * Math.max(0, Math.min(3.1, u - 1.94));
        // Drop to floor contact, then pivot up to carry the balls over the bumper.
        pivot.rotation.x = -.175 * (1 - smooth((u - .41) / .91) + smooth((u - 5.57) / 1.41))
            + .066 * (smooth((u - .46) / .92) - smooth((u - 1.88) / .19));
        if (u > 1.81 && u < 2.08) {
            const q = balls[0].path.getPointAt(smooth((u - 1.63) / .881));
            const dz = q.z - pivot.position.z, dy = Math.max(ballR, q.y) - pivot.position.y;
            const [y, z] = rollers[0], a = y - pivot.position.y, b = z - pivot.position.z;
            const r = Math.hypot(a, b), d = Math.hypot(dy, dz), contact = ballR + .057;
            const alpha = Math.acos(T.MathUtils.clamp((r * r + d * d - contact * contact) / (2 * r * d), -1, 1));
            const contactAngle = Math.atan2(a, b) - Math.atan2(dy, dz) - alpha;
            const weight = smooth((u - 1.81) / .07) * (1 - smooth((u - 2.04) / .04));
            pivot.rotation.x = T.MathUtils.lerp(pivot.rotation.x, Math.max(0, contactAngle), weight);
        }
        drives.forEach(g => g.rotation.x = 24 * Math.max(0, Math.min(1.65, u - 1.01)));
        linkages.forEach(({ rod, barrel, cord, piston, hook }, i) => {
            const s = sides[i];
            const joint = new T.Vector3(s * .874, .836, .155).sub(pivot.position).applyAxisAngle(axis, pivot.rotation.x).add(pivot.position);
            const foot = new T.Vector3(s * .874, .477, .021);
            const end = foot.clone().lerp(joint, .265 / foot.distanceTo(joint));
            spanLink(barrel, foot, end);
            spanLink(rod, end, joint);
            spanLink(cord, new T.Vector3(s * .866, .45, -.86), joint);
            const extent = smooth((u - 5.21) / .68) - smooth((u - 6.42) / .77);
            piston.position.y = 1.01 + .341 * extent;
            hook.rotation.x = .088 * extent * Math.sin(13 * u + i);
        });
        routeCarrier(yaw);
        const attr = hose.geometry.attributes.position;
        const normals = hose.geometry.attributes.normal;
        const frame = hosePath.computeFrenetFrames(48, false);
        const n = new T.Vector3();
        for (let i = 0; i <= 48; i++) {
            const center = hosePath.getPointAt(i / 48);
            for (let j = 0; j <= 20; j++) {
                const phi = j * Math.PI / 10;
                n.copy(frame.normals[i]).multiplyScalar(-Math.cos(phi)).addScaledVector(frame.binormals[i], Math.sin(phi));
                normals.setXYZ(i * 21 + j, n.x, n.y, n.z);
                n.multiplyScalar(.032).add(center);
                attr.setXYZ(i * 21 + j, n.x, n.y, n.z);
            }
        }
        attr.needsUpdate = normals.needsUpdate = true;
    }
    const balls = sides.map(s => ({
        s, body: sphere(field, .223, yellow, 0, 0, 0), shade: shadow(field, .883, .87, .88),
        path: new T.CatmullRomCurve3([
            new T.Vector3(s * .274, .223, 1.888), new T.Vector3(s * .274, .223, 1.556),
            new T.Vector3(s * .274, .255, 1.422), new T.Vector3(s * .274, .372, 1.324),
            new T.Vector3(s * .274, .505, 1.296), new T.Vector3(s * .274, .604, 1.211),
            new T.Vector3(s * .274, .645, 1.084),
            new T.Vector3(s * .265, .645, .893), new T.Vector3(s * .265, .607, .718), new T.Vector3(s * .24, .561, .436)
        ]),
        feed: new T.CatmullRomCurve3([
            new T.Vector3(s * .24, .561, .436), new T.Vector3(s * .115, .561, .018),
            new T.Vector3(0, .604, -.457), new T.Vector3(0, 1.021, -.476),
            new T.Vector3(0, 1.36, -.476), new T.Vector3(0, 1.534 + axisY, -.476)
        ])
    }));
    // Small seam gives the foam ball a visible spin reference.
    for (const { body } of balls) {
        part(body, new T.TorusGeometry(.222, .0025, 8, 72), 0xd49b16);
    }
    // Local study only. The face is normal to the mean of the two shots.
    const port=group(field,-.34,3.36,-3.55)
    port.rotation.y=.1
    const hex=(radius)=>Array.from({length:6},(_,i)=>new T.Vector2(radius*Math.cos(i*Math.PI/3),radius*Math.sin(i*Math.PI/3)))
    function panel(outline,hole,color,z,depth){
      const face=new T.Shape(outline)
      if(hole)face.holes.push(new T.Path(hole))
      const geo=new T.ExtrudeGeometry(face,{depth,bevelSize:.009,bevelThickness:.008,bevelSegments:3})
      return part(port,geo,color,0,0,z)
    }
    // Hexagonal outer opening, recessed inner opening and lower tape.
    panel([[-1.42,-1.23],[1.42,-1.23],[1.42,1.25],[-1.42,1.25]].map(([x,y])=>new T.Vector2(x,y)),hex(1.11),0xdee0db,-.12,.1)
    panel(hex(1.116),hex(1.082),0x53585c,-.54,.545)
    panel(hex(1.22),hex(1.107),0xc72830,.004,.024)
    const inner=new T.Path()
    inner.absarc(0,0,.401,0,2*Math.PI,false)
    panel(hex(1.13),inner.getPoints(64),0x555a5e,-.59,.04)
    disc(port,.469,.02,0x17191a,0,0,-.665,'z')
    part(port,new T.TorusGeometry(.404,.02,10,72),0x90979a,0,0,-.537)
    const portRim=hex(1.164)
    for(const j of [3,4,5]){
      const a=portRim[j],b=portRim[(j+1)%6]
      beam(port,[a.x,a.y,.044],[b.x,b.y,.044],.058,0xfbf9e9,.016)
    }
    for(const s of sides){
      box(port,.081,4.61,.093,guide,s*1.412,-1.055,-.067)
      box(port,.25,.045,.74,guide,s*1.412,-3.332,-.186)
    }
    box(port,2.84,.082,.105,silver,0,1.254,-.064)
    box(port,2.84,.104,.106,red,0,-1.232,-.064)
    box(port,2.77,2.065,.076,0xe2e3e0,0,-2.312,-.1)
    box(port,1.89,.654,.054,0x353a42,0,-2.597,-.047)
    box(port,1.89,.063,.083,red,0,-2.938,-.043)

    // A short cleaning pass. Rigid head with the roller tucked underneath.
    const travel=group(cleaner);
    for(const o of [...cleaner.children])if(o!==travel)travel.add(o);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let mobile = false, visible = true;
    let paused = !autoPlay || reduced.matches, time = 0, last = 0, frame = 0;
    const clamp = (x) => T.MathUtils.clamp(x, 0, 1);
    const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
    // The closed case has 1.45 × 1.10 × 2.90 m clear space at this scale.
    const crate = group(scene, 10, 0, 0);
    crate.rotation.y = -.71;
    const shell = group(crate);
    shell.scale.set(1.5/1.61,2.8/3.078,1.2/1.27);
    // Brushed sheet, weld heat tint and scuffs. Static texture, generated locally.
    let forgeSeed=3191;
    const rand=()=>((forgeSeed=Math.imul(forgeSeed,1664525)+1013904223>>>0)/4294967296);
    const plate=document.createElement('canvas');
    plate.width=512;plate.height=1024;
    const brush=plate.getContext('2d');
    brush.fillStyle='#aeb4bd';brush.fillRect(0,0,512,1024);
    for(let i=0;i<19000;i++){
        brush.fillStyle=rand()>.48?'#ffffff0a':'#0000000b';
        brush.fillRect(rand()*512,rand()*1200-180,rand()*1.35,rand()*194);
    }
    for(const x of [0,512]){
        const tint=brush.createLinearGradient(x,0,x?472:40,0);
        tint.addColorStop(0,'#1c1d24ad');tint.addColorStop(.3,'#68544944');tint.addColorStop(1,'#586b8000');
        brush.fillStyle=tint;brush.fillRect(x?472:0,0,40,1024);
    }
    const mill=new T.CanvasTexture(plate);mill.colorSpace=T.SRGBColorSpace;
    const steel=0x9ca4ad,rail=0x737e89,iron=0x373e46;
    box(shell,1.55,3,1.2,iron,0,1.57,0,.009);
    for(const side of sides){
        box(shell,.735,2.864,.042,steel,side*.373,1.57,.607,.006);
        box(shell,.025,2.864,1.13,steel,side*.778,1.57,0,.005);
        for(const k of sides){
            box(shell,.061,2.92,.078,rail,side*.763,1.57,k*.583,.006);
            box(shell,.016,2.865,.018,silver,side*.729,1.57,k*.624,.005);
            box(shell,.049,.106,1.135,rail,side*.789,1.57+k*.89,0,.006);
        }
        box(shell,1.61,.096,1.27,rail,0,1.57+side*1.46,0,.006);
        box(shell,.185,.1,1.07,iron,side*.59,.05);
        box(shell,.032,2.88,.023,rail,side*.022,1.57,.63,.005);
        for(const y of [.42,1.5,2.71]){
            box(shell,.148,.131,.022,rail,side*.683,y,.64,.004);
            disc(shell,.03,.172,iron,side*.754,y,.658);
            for(const k of sides)disc(shell,.014,.009,silver,side*.641,y+.038*k,.654,'z');
        }
    }
    Object.assign(materials.get(steel),{map:mill,roughness:.44,metalness:.84});
    Object.assign(materials.get(rail),{metalness:.89,roughness:.29});
    Object.assign(materials.get(iron),{metalness:.76,roughness:.36});
    shadow(shell,3.1,2.6,.92);
    shadow(shell,2.1,1.65,.95);
    // Continuous oblong steel links. Both ends meet at the shackle.
    const loop=[];
    for(const side of sides)for(let j=0;j<=12;j++){
        const a=(j/12-.5)*Math.PI;
        loop.push(new T.Vector3(side*(.036+.039*Math.cos(a)),side*.039*Math.sin(a),0));
    }
    const linkGeo=new T.TubeGeometry(new T.CatmullRomCurve3(loop,true),56,.014,12,true);
    const route=[];
    for(const side of sides){
        const corners=[[0,1.49,.738],[side*.81,1.75,.684],[side*.839,1.77,-.656],[0,1.65,-.68]];
        for(let i=0;i<3;i++){
            const start=new T.Vector3(...corners[i]),end=new T.Vector3(...corners[i+1]);
            const count=Math.round(start.distanceTo(end)/.119);
            for(let j=0;j<count;j++){
                const t=j/count,point=start.clone().lerp(end,t);
                point.y-=Math.sin(Math.PI*t)*.05;
                if(side===1)route.push(point);else if(i+j>0)route.unshift(point);
            }
        }
    }
    route.forEach((point,i)=>{
        const link=part(shell,linkGeo,0xadb3b9);
        link.position.copy(point);
        const dir=route[Math.min(i+1,route.length-1)].clone().sub(route[Math.max(0,i-1)]);
        link.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),dir.normalize());
        link.rotateX((i%2?1.18:-.39)+rand()*.18);
    });
    Object.assign(materials.get(0xadb3b9),{metalness:.92,roughness:.245});
    const lock=group(shell,0,1.37,.75);
    lock.rotation.z=-.07;
    tube(lock,[[-.084,0,0],[-.084,.105,0],[-.064,.162,0],[0,.19,0],[.064,.162,0],[.084,.105,0],[.084,0,0]],.021,silver);
    box(lock,.318,.247,.137,0x82735b,0,-.053,0,.021);
    Object.assign(materials.get(0x82735b),{metalness:.88,roughness:.32});
    box(lock,.299,.211,.015,iron,0,-.052,.067,.009);
    for(const x of sides){
        disc(lock,.031,.012,iron,x*.084,.071,0);
        disc(lock,.009,.005,silver,x*.122,-.133,.076,'z');
    }
    // Public header mark from gradientrobotics.ai. No product imagery.
    const mark = document.createElement("canvas");
    mark.width = mark.height = 256;
    const logoCtx = mark.getContext("2d");
    logoCtx.scale(10, 10);
    logoCtx.fillStyle = "#fff";
    logoCtx.fill(new Path2D("M0 10.6272V14.3765C4.97733 14.3765 7.53194 14.9004 8.81576 16.1842C10.0996 17.468 10.6235 20.0227 10.6235 25H14.3728C14.3728 22.0496 14.2074 19.9744 13.8358 18.2707C13.3936 16.2344 12.617 14.6849 11.467 13.5349C10.3151 12.3829 8.7656 11.6082 6.73119 11.166C5.02749 10.7944 2.95222 10.6291 0.00185972 10.6291L0 10.6272ZM16.1842 8.81391C17.4681 10.0977 20.0227 10.6217 25 10.6217V14.3709C22.0496 14.3709 19.9744 14.2056 18.2707 13.834C16.2344 13.3918 14.6849 12.6152 13.5349 11.4651C12.383 10.3132 11.6082 8.76374 11.166 6.72934C10.7945 5.02563 10.6291 2.95036 10.6291 -8.57421e-07H14.3783C14.3783 4.97733 14.9022 7.53195 16.1861 8.81577L16.1842 8.81391Z"));
    const logoMesh = new T.Mesh(new T.PlaneGeometry(.128, .128), new T.MeshBasicMaterial({ map: new T.CanvasTexture(mark), transparent: true }));
    logoMesh.position.set(0, -.048, .076);
    lock.add(logoMesh);
    // Two turbulent streams of ember dust, depth tested against the sealed case.
    const motes=new T.BufferGeometry(),seeds=[];
    for(let i=0;i<880;i++)seeds.push(rand(),rand(),rand());
    motes.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
    const shimmer=new T.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
        vertexShader:`
          uniform float clock;
          varying float life;
          void main(){
            float t=clock*.52, id=position.y*630.;
            float strand=step(.64,position.z);
            float a=position.x*6.283185+t*(.85+position.z*.28)+strand*2.;
            float drift=sin(id+t)*cos(id*1.71+t*.68);
            float r=1.82+.12*sin(3.*a+t)+drift*(.13+.74*pow(position.y,3.));
            float y=2.57+1.08*sin(a+.5*t+strand*2.8)+.32*cos(a*2.-t)+drift*(.21+position.y*.57);
            vec3 p=vec3(r*cos(a),y,r*sin(a));
            vec4 eye=modelViewMatrix*vec4(p,1.);
            gl_Position=projectionMatrix*eye;
            life=.32+.68*pow(.5+.5*sin(id+clock*2.4),2.);
            gl_PointSize=(4.2+16.*pow(position.z,6.))*life*14./(-eye.z);
          }`,
        fragmentShader:`
          varying float life;
          void main(){
            float d=length(gl_PointCoord-.5)*2.;
            float alpha=exp(-d*d*4.)*.78+exp(-d*d*32.);
            gl_FragColor=vec4(mix(vec3(.53,.12,1.),vec3(.94,.79,1.),exp(-d*d*18.)),alpha*life);
          }`
    });
    const dust=new T.Points(motes,shimmer);
    dust.frustumCulled=false;
    dust.scale.setScalar(.6);crate.add(dust);
    const fire=new T.PointLight(0x9944ff,2.5,3.4);
    crate.add(fire);
const {bike,bridge}=(()=>{
    function panel(p, points, depth, z, color, edge = .028) {
        // Ease each change of direction without losing the crease of the fairing.
        const shape = new T.Shape();
        const corners = points.map(([x, y]) => new T.Vector2(x, y));
        corners.forEach((v, i) => {
            const towards = (offset) => {
                const other = corners[(i + offset + corners.length) % corners.length];
                return v.clone().lerp(other, Math.min(.44, edge * 5.8 / v.distanceTo(other)));
            };
            const a = towards(-1), b = towards(1);
            if (i)
                shape.lineTo(a.x, a.y);
            else
                shape.moveTo(a.x, a.y);
            shape.quadraticCurveTo(v.x, v.y, b.x, b.y);
        });
        shape.closePath();
        const geo = new T.ExtrudeGeometry(shape, { depth, bevelThickness: edge, bevelSize: edge * .55, bevelSegments: 7, curveSegments: 12 });
        return part(p, geo, color, 0, 0, z - depth / 2);
    }
    const bike = group(scene);
    const scarlet = 0x861e31, rubber = 0x17191a;
    function wheel(x, front) {
        const axle = group(bike, x, .531, 0);axle.name="wheel";
        const outer = part(axle, new T.TorusGeometry(.444, .092, 16, 72), rubber);
        outer.scale.z = front ? 1.1 : 1.47;
        part(axle, new T.TorusGeometry(.355, .032, 12, 64), gray);
        part(axle, new T.TorusGeometry(.377, .008, 16, 144), scarlet, 0, 0, .054);
        for (let j = 0; j < 5; j++) {
            const arm = group(axle);
            arm.rotation.z = j * Math.PI * .4;
            for (const sign of sides)
                beam(arm, [0, 0, 0], [sign * .115, .329, 0], .032, black, .054);
        }
        disc(axle, .098, .251, gray, 0, 0, 0, 'z');
        const r = front ? .229 : .168;
        part(axle, new T.TorusGeometry(r, .039, 12, 64), guide, 0, 0, .087);
        for (let j = 0; j < 6; j++) {
            const arm = group(axle, 0, 0, .084);
            arm.rotation.z = j * Math.PI / 3;
            box(arm, .042, r, .017, silver, 0, r * .5);
        }
        disc(axle, .048, .288, silver, 0, 0, 0, 'z');
        shadow(bike, 1.41, .59, .86).position.x = x;
    }
    wheel(-1.18, false);
    wheel(1.18, true);
    shadow(bike, 4.8, 1.42, .85);
    for (const s of sides) {
        beam(bike, [-1.177, .529, .132 * s], [-.15, .649, .174 * s], .112, gray);
        beam(bike, [-1.27, 1.297, .117 * s], [-.173, .65, .155 * s], .056, black);
        beam(bike, [.872, 1.268, .14 * s], [1.18, .53, .14 * s], .076, silver);
        beam(bike, [.949, 1.116, .14 * s], [1.18, .53, .14 * s], .103, gray);
        beam(bike, [.719, 1.617, .147 * s], [.951, 1.118, .147 * s], .096, black);
        beam(bike, [.723, 1.527, 0], [.53, 1.609, .44 * s], .048, black);
        beam(bike, [.534, 1.61, .344 * s], [.496, 1.61, .573 * s], .069, rubber);
        beam(bike, [.67, 1.592, .312 * s], [.776, 1.862, .471 * s], .026, black);
        sphere(bike, .099, black, .788, 1.873, .478 * s).scale.set(1.32, .62, .52);
        tube(bike, [[.387, .85, s * .079], [.479, .485, s * .092], [.313, .362, s * .092], [-.444, .333, s * .108]], .043, guide);
    }
    panel(bike, [[-1.55, 1.449], [-.95, 1.405], [-.541, 1.25], [-.208, 1.244], [-.381, 1.027], [-1.28, 1.253]], .27, 0, scarlet);
    panel(bike, [[-1.334, 1.454], [-.96, 1.452], [-.673, 1.339], [-.147, 1.283], [-.214, 1.183], [-.762, 1.23]], .348, 0, black, .045);
    panel(bike, [[-.48, .979], [.32, 1.191], [.465, .71], [.202, .416], [-.301, .424]], .394, 0, gray, .067);
    disc(bike, .224, .483, black, -.063, .727, 0, 'z');
    disc(bike, .159, .501, 0x444647, -.063, .727, 0, 'z');
    disc(bike, .077, .52, gray, .211, .791, 0, 'z');
    // Loft smooth elliptical cross-sections along the tank.
    const ringCount = 32, steps = 22, coords = [], indices = [];
    const profile = new T.CatmullRomCurve3([
        new T.Vector3(-.435, 1.271, .014), new T.Vector3(-.29, 1.31, .154),
        new T.Vector3(-.065, 1.371, .276), new T.Vector3(.211, 1.352, .318),
        new T.Vector3(.425, 1.368, .255), new T.Vector3(.57, 1.398, .055)
    ]);
    for (let i = 0; i <= steps; i++) {
        const v = profile.getPoint(i / steps);
        for (let j = 0; j < ringCount; j++) {
            const a = j / ringCount * Math.PI * 2;
            coords.push(v.x, v.y + v.z * Math.cos(a), v.z * 1.125 * Math.sin(a));
            const k = i * ringCount + j, next = i * ringCount + (j + 1) % ringCount;
            if (i < steps)
                indices.push(k, next, k + ringCount, next, next + ringCount, k + ringCount);
        }
    }
    const tank = new T.BufferGeometry();
    tank.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    tank.setIndex(indices);
    tank.computeVertexNormals();
    part(bike, tank, black);
    panel(bike, [[-.696, 1.213], [-.292, 1.232], [-.116, 1.066], [-.397, .829]], .456, 0, black);
    panel(bike, [[.013, 1.141], [.608, 1.369], [.489, .866], [.367, .761], [.383, 1.06]], .535, 0, black);
    panel(bike, [[.026, 1.22], [.622, 1.419], [.482, 1.153], [.28, .989], [.393, 1.19]], .566, 0, scarlet, .017);
    panel(bike, [[.826, 1.535], [1.127, 1.5], [1.283, 1.15], [.984, 1.282]], .338, 0, black);
    panel(bike, [[1.057, 1.441], [1.213, 1.362], [1.295, 1.204], [1.131, 1.271]], .371, 0, white, .014);
    const fender = part(bike, new T.TorusGeometry(.459, .137, 40, 96, 1.39), scarlet, 1.18, .53, 0);
    fender.rotation.z = 1.017;
    fender.scale.z = 1.18;
    panel(bike, [[-1.043, .727], [-.487, .438], [-.234, .389], [-.508, .305], [-1.121, .557]], .151, .287, guide);
    beam(bike, [-1.119, .539, .289], [-1.025, .72, .289], .046, black, .188);
    disc(bike, .092, .029, silver, .114, 1.659, 0);
    // Full side fairings, swept nose, split headlights, and smoked screen.
    panel(bike, [[-.54, .404], [.222, .334], [.622, .722], [.581, 1.194], [.315, 1.299], [-.094, 1.078], [.051, .787]], .56, 0, 0x1c222a, .036);
    panel(bike, [[-.459, .391], [.213, .361], [.398, .525], [-.101, .476]], .64, 0, scarlet, .011);
    panel(bike, [[-.159, 1.055], [.881, 1.508], [1.234, 1.292], [.59, 1.094], [.47, .741], [.27, .612], [.348, 1.056]], .601, 0, black, .029);
    panel(bike, [[.089, 1.079], [.522, 1.255], [.462, 1.167], [.257, 1.041]], .667, 0, scarlet, .009);
    panel(bike, [[.018, .943], [.251, 1.008], [.145, .862], [-.124, .716]], .633, 0, gray, .013);
    const screen = part(bike, new T.CylinderGeometry(.225, .337, .586, 76, 12, true, -1.097, 2.194), 0x303b48, .715, 1.591, 0);
    screen.rotation.order = "ZYX";
    screen.rotation.z = .66;
    screen.rotation.y = Math.PI / 2;
    screen.material.side = T.DoubleSide;
    screen.material.roughness = .21;
    panel(bike, [[.537, 1.428], [.865, 1.605], [1.338, 1.353], [1.162, 1.138], [.724, 1.27]], .58, 0, black, .038);
    panel(bike, [[.707, 1.407], [.994, 1.394], [1.283, 1.295], [.98, 1.356]], .667, 0, scarlet, .009);
    for (const sign of sides) {
        const lamp = sphere(bike, .125, white, 1.258, 1.316, sign * .163);
        lamp.scale.set(.78, .316, 1.133);
        lamp.rotation.z = -.42;
        lamp.rotation.x = -.21 * sign;
    }
    bike.rotation.y = -.53;
    const bridge = group(scene), international = 0xbc4b33;
    for (const s of sides) {
        const tower = group(bridge, s * 2.07, 0, 0);
        for (const k of sides) {
            for (let j = 0; j < 4; j++)
                box(tower, .16 - j * .016, .84, .159 - j * .014, international, 0, .42 + j * .826, k * .394, .008);
            box(tower, .185, .29, .164, international, 0, .943, k * .394);
        }
        for (const y of [.76, 1.496, 2.02, 2.514, 2.96, 3.237])
            box(tower, .111, .103, .788, international, 0, y);
        shadow(tower, 1.45, 2, .58);
        box(tower, .441, .31, 1.236, 0x999a92, 0, .153, 0, .03);
        box(tower, .28, .167, 1.02, 0xbdbbb1, 0, .317);
    }
    box(bridge, 8.74, .138, .84, international, 0, .878);
    box(bridge, 8.76, .042, .79, gray, 0, .955);
    for (const s of sides) {
        for (let section = -1; section <= 1; section++) {
            const n = section === 0 ? 28 : 14;
            const points = [];
            for (let i = 0; i <= n; i++) {
                const x = section === 0 ? -2.07 + 4.14 * i / n : section * (2.07 + i * 2.25 / n);
                const y = section === 0 ? 1.31 + 1.98 * (x / 2.07) ** 2 : 1.06 + 2.23 * (1 - i / n) ** 1.6;
                points.push([x, y, s * .397]);
                if (i && i < n)
                    box(bridge, .012, y - .94, .012, international, x, (y + .94) / 2, s * .397);
            }
            tube(bridge, points, .032, international);
        }
    }
    bridge.rotation.y = .55;
return {bike,bridge}})();

    function update(time){
    const touring=true;
        shimmer.uniforms.clock.value=time;
        fire.position.set(1.86*Math.cos(time*.55),2.55+Math.sin(time*.67),1.85*Math.sin(time*.55)).multiplyScalar(.6);
        const t = time;
        one.position.y = .073 * Math.sin(t);
        two.position.y = .084 * Math.sin(t + .83);
        one.rotation.set(.224, -.13 * Math.cos(t * .47), -.236);
        two.rotation.set(.34, .143 * Math.sin(t * .43), .247);
        const cycle=(reduced.matches && paused)?3:t%7.6;
        const gap=(start)=>1-smooth((cycle-start)/.62)+smooth((cycle-6.28)/.8);
        const left=gap(.62),right=gap(1.02),end=gap(1.37);
        const spread=touring?.286:.142;
        controller.position.x=.418;
        speaker.position.x=-.836-left*spread;
        lamp.position.x=speaker.position.x-.836-end*spread;
        sonar.position.x=1.672+right*spread;
        const joined=left===0 && right===0 && end===0;
        const glow=joined?smooth((cycle-1.99)/.25)*(1-smooth((cycle-6.04)/.24)):0;
        face.visible=notes.visible=joined;
        eyes.forEach(eye=>eye.scale.y=1-.9*Math.exp(-(((cycle-4.16)/.09)**2)));
        waves.forEach(arc=>arc.visible=joined);
        lens.material.emissiveIntensity = .54 * glow;
        lens.material.color.setHex(0xa7b7ac).lerp(new T.Color(0xffebaf), glow);
        lampGlow.intensity = .185 * glow;
        pool.material.opacity = glow * .32;
        notes.position.set(-.041 + .064 * Math.sin(t * 3), .965 + .08 * Math.sin(3 * t), 0);
        notes.rotation.z = .17 * Math.cos(t * 3);
        waves.forEach((arc, j) => arc.material.opacity = .24 + .76 * smooth(.5 + Math.cos(t * 4 - j * 1.3)));
        const u = t % 7.6;
        const drive = .754 * (smooth((u - .38) / 1.25) - smooth((u - 5.49) / 1.91));
        robot.position.z = -.444 + drive;
        if (field.visible)
            swivel(u);
        for (const { s, body, shade, path, feed } of balls) {
            const phase = u - 2.56 - (s === 1 ? .864 : 0);
            const flight = phase - 1.34;
            const pos = body.position;
            const wrap = .32;
            body.rotation.set(0, 0, 0);
            if (u < 1.63)
                pos.set(s * .274, .223, 2.198);
            else if (phase < 0) {
                pos.copy(path.getPointAt(smooth((u - 1.63) / .881))).z += .31;
                pos.y = Math.max(ballR, pos.y);
            }
            else if (flight < -wrap)
                pos.copy(feed.getPointAt(phase / (1.34 - wrap))).z += .31;
            else {
                const k = clamp(1 + flight / wrap), f = Math.max(0, flight);
                // Increase speed through the nip. The ballistic segment inherits
                // both the final point and its tangent speed, including turret yaw.
                const fraction = .65 * k + .35 * k ** 17;
                const a = sweep * fraction, speed = track * sweep * (.65 + .35 * 17) / wrap;
                const orientation = aim(Math.min(u, s === 1 ? 4.764 : 3.9));
                pos.copy(orbit(a));
                pos.y += speed * Math.sin(pitch) * f - 3.26 * f * f;
                pos.z -= speed * Math.cos(pitch) * f;
                pos.applyAxisAngle(up, orientation).add(turret.position);
                pos.z += .31;
                body.rotation.set((track * a + speed * f) / ballR, orientation, 0, 'YXZ');
            }
            const reset = smooth((u - 6.53) / .687);
            if (u > 6.53)
                pos.set(s * .274, .223, 2.198);
            body.scale.setScalar(u > 6.53 ? reset : 1 - smooth((flight - .718) / .05));
            shade.position.set(pos.x, .002, pos.z);
            shade.material.opacity = body.scale.x * .79 * (1 - smooth((pos.y - .223) / .51));
        }

    }
    return {mark,field,cleaner,crate,shell,fire,one:one.parent,two:two.parent,cubes,bike,bridge,travel,update}
}
const builds={}
;
// Makebox camp kit. Front is +Z, shoulder axis is Z.
builds['02']=T=>{
 const {mat,box,ball,cyl}=kit(T),root=new T.Group(),pi=Math.PI
 const shell=mat(0x27292e,.13,.41),edge=mat(0x41454b,.19,.39),black=mat(0x101114),steel=mat(0xbfc3c6,.8,.3),blue=mat(0x30599a,.18,.38)
 const group=(p,x=0,y=0,z=0)=>{let g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
 const mesh=(p,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);p.add(o);o.position.set(x,y,z);return o}
 function oval(p,x,y,z,w,h,d,m=shell){const o=ball(p,1,m,x,y,z);o.scale.set(w,h,d);return o}
 function disc(p,x,y,z,r,h,m){return cyl(p,r,h,m,x,y,z,'z',48)}
 function screw(p,x,y,z,r){
  oval(p,x,y,z,r,r,r*.6,steel)
  for(const a of [0,pi/2])box(p,r*1.15,r*.23,r*.16,black,x,y,z+.54*r).rotation.z=a+.22
 }
 function bar(p,x,y,z,w,h,d,m){
  const o=box(p,w,h,d,m,x,y,z,Math.min(h,d)*.32)
  return o
 }
 const legs=group(root),front=group(root),back=group(root),head=group(root)
 cyl(legs,.96,.056,shell,0,.03,0,'y',96).scale.z=.60
 for(const s of [-1,1]){
  box(legs,.39,.102,.47,shell,s*.4,.109,0,.046)
  oval(legs,s*.4,.173,0,.188,.178,.225)
  cyl(legs,.096,.83,shell,s*.4,.647,0)
 }
 // Tapered shell. The front is a removable visualization section.
 const face=shell.clone()
 const W=.834,Y=1.71,Hull=.96,D=.514,taper=.085
 // Backing ribs follow the interior rather than extending past the hull.
 const internals=group(back);internals.name='Enclosed hardware'
 function support(p,w,h,frontZ,x,y){
  const rib=box(p,w,h,.2,shell,x,y,frontZ-.1,.014)
  rib.geometry=rib.geometry.clone()
  const positions=rib.geometry.attributes.position
  rib.updateWorldMatrix(true,false)
  for(let i=0;i<positions.count;i++){
   const pt=new T.Vector3().fromBufferAttribute(positions,i).applyMatrix4(rib.matrixWorld)
   const v=(pt.y-Y)/Hull,u=pt.x/(W*(1+taper*v))
   const rear=-D*Math.sqrt(Math.max(0,1-u*u-v*v))+.012
   const depth=(.1-positions.getZ(i))/.2
   positions.setZ(i,.1-depth*(pt.z+depth*.2-rear))
  }
  rib.geometry.computeVertexNormals()
 }
 function half(p,phi,m){
  const geo=new T.SphereGeometry(1,32,24,phi,pi)
  const a=geo.attributes.position
  for(let i=0;i<a.count;i++){
   const y=a.getY(i)
   a.setXYZ(i,W*a.getX(i)*(1+taper*y),Hull*y,D*a.getZ(i))
  }
  geo.computeVertexNormals();m.side=T.DoubleSide
  mesh(p,geo,m,0,Y,0)
 }
 half(back,pi,shell.clone());half(front,0,face)
 let rim=[]
 for(let i=0;i<112;i++){
  const a=2*pi*i/112
  rim.push(new T.Vector3((W-.015)*Math.cos(a)*(1+taper*Math.sin(a)),Y+(Hull-.015)*Math.sin(a),0))
 }
 mesh(back,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),150,.022,16,true),edge)
 support(internals,1.08,.086,.025,0,1.162)
 cyl(head,.224,.204,shell,0,2.548,0)
 // Flatten the cap and underside of the sensor enclosure.
 const dome=new T.SphereGeometry(1,40,26),v=dome.attributes.position
 for(let i=0;i<v.count;i++){
  const y=v.getY(i),scale=Math.sqrt(1+.55*y*y)*(1-.055*y)
  v.setXYZ(i,.677*v.getX(i)*scale,.471*y,.465*v.getZ(i)*scale)
 }
 dome.computeVertexNormals();mesh(head,dome,shell,0,2.925,0)
 for(const s of [-1,1]){
  let x=s*.221,y=2.948
  disc(head,x,y,.414,.146,.127,black)
  disc(head,x,y,.473,.124,.04,steel)
  disc(head,x,y,.494,.103,.009,black)
  mesh(head,new T.TorusGeometry(.114,.012,14,64),steel,x,y,.495)
  for(let i=-4;i<=4;i++){
   const l=2*Math.sqrt(.096**2-(i*.02)**2)
   box(head,l,.004,.003,edge,x,y+.02*i,.468)
  }
 }
 const led=mat(0xd91219,.05,.26)
 led.emissive.set(0xff0612)
 disc(front,0,1.973,.493,.076,.036,black.clone())
 oval(front,0,1.973,.522,.056,.056,.068,led)
 const glow=new T.PointLight(0xff0a12,0,.39,1.4)
 glow.position.set(0,1.973,.594);front.add(glow)
 // Sloped board shelf, USB port to viewer's left.
 const shelf=group(internals,-.13,2.065,-.069);shelf.rotation.z=-.247
 support(shelf,.83,.337,0,0,0)
 box(shelf,.764,.275,.033,mat(0x14565a),0,0,.018,.008)
 box(shelf,.148,.127,.086,steel,-.329,0,.073,.01)
 box(shelf,.091,.09,.067,black,-.36,0,.073)
 box(shelf,.136,.136,.029,black,-.094,0,.051,.004).rotation.z=.785
 for(const s of [-1,1])for(let i=0;i<15;i++){
  const x=-.343+i*.049
  disc(shelf,x,.115*s,.037,.016,.008,steel)
  disc(shelf,x,.115*s,.042,.01,.006,black)
 }
 for(let i=-1;i<=1;i++){
  box(shelf,.052,.02,.014,steel,.149,.055*i,.048)
  for(let x of [.277,.322])box(shelf,.036,.036,.052,black,x,i*.047,.063)
 }
 box(shelf,.059,.062,.024,steel,.055,0,.051)
 // Two separated seats leave the space below the servo clear.
 const motor=group(internals,.12,1.468,-.109)
 for(let x of [-.301,.145]){
  support(internals,x<0?.184:.154,.267,-.10,.12+x,1.448)
  box(internals,.151,.035,.147,edge,.12+x,1.33,-.084,.008)
 }
 box(motor,.353,.193,.224,blue,-.079,0,.027,.014)
 box(motor,.38,.198,.058,blue,-.079,0,.148,.009)
 box(motor,.105,.17,.026,blue,-.19,0,.183,.007)
 for(let x of [-.301,.145])box(motor,.093,.172,.041,blue,x,0,.031,.007)
 const screws=group(motor)
 for(let x of [-.301,.145])screw(screws,x,0,.061,.031)
 disc(motor,0,0,.184,.09,.066,blue)
 const horn=group(motor,0,0,.225)
 bar(horn,.114,0,0,.253,.058,.035,steel)
 disc(horn,0,0,0,.055,.042,steel)
 screw(horn,0,0,.021,.034)
 for(let i=1;i<=5;i++)disc(horn,.046+i*.031,0,.019,.009,.007,black)
 const coupler=group(internals),arm=group(root,.823,2.06,0)
 const L=.465,H=.23
 bar(coupler,L/2,0,0,L,.079,.047,edge)
 for(const x of [0,L]){disc(coupler,x,0,0,.045,.049,edge);screw(coupler,x,0,.028,.028)}
 const lever=group(arm,0,0,.105)
 bar(lever,-.134,-.13,0,.39,.098,.052,shell).rotation.z=.77
 for(const s of [-1,1]){
  const side=s>0?arm:group(root,-.823,2.06,0)
  disc(root,s*.823,2.06,0,.134,.295,shell)
  disc(side,0,0,.159,.11,.085,edge)
  screw(side,0,0,.204,.064)
  const curve=new T.CubicBezierCurve3(new T.Vector3(),new T.Vector3(.268*s,.09*s,0),new T.Vector3(.461*s,.43*s,0),new T.Vector3(.525*s,.716*s,0))
  mesh(side,new T.TubeGeometry(curve,56,.072,24),shell)
  // Flared palm follows the tangent of the bent arm.
  const hand=group(side,s*.525,s*.716,0);hand.rotation.z=-.218
  if(s<0)hand.rotation.x=pi
  const profile=[[.072,-.059],[.073,0],[.081,.045],[.112,.097],[.153,.126],[.162,.149],[.153,.176],[.113,.2],[.065,.209],[0,.211]]
  mesh(hand,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),64),shell).scale.z=.78
 }
 // Two-circle solution holds both link lengths constant as the shoulder moves.
 function pose(a){
  arm.rotation.z=a
  const x=.823-.268*Math.cos(a)+.26*Math.sin(a),y=2.06-.268*Math.sin(a)-.26*Math.cos(a)
  const dx=x-.12,dy=y-1.468,d=Math.hypot(dx,dy)
  const b=Math.atan2(dy,dx)-Math.acos((H*H+d*d-L*L)/(2*H*d))
  horn.rotation.z=b
  const px=.12+H*Math.cos(b),py=1.468+H*Math.sin(b)
  coupler.position.set(px,py,.162)
  coupler.rotation.z=Math.atan2(y-py,x-px)
 }
 let mode=0
 const model={root,duration:7,startTimes:[0,1.4],modes:['Kit','Cutaway'],
  view:[.38,.29,1],tight:1.12,
  select(i){mode=i},
  setTime(t){
   const ramp=(a,b)=>T.MathUtils.smootherstep(t,a,b)
   const open=mode===1?ramp(.2,1.35)*(1-ramp(5.9,7)):0
   const active=ramp(1.38,1.82)*(1-ramp(5.41,5.87))
   front.position.z=.29*open;front.visible=open<.999
   front.traverse(o=>{if(o.isMesh){o.material.transparent=open>0;o.material.opacity=1-open;o.material.depthWrite=!open}})
   led.emissiveIntensity=.38+active*1.18;glow.intensity=(1-open)*(.01+.105*active)
   pose(-active*(.25-.25*Math.cos(4.55*(t-1.4))))
  }}
 model.select(0);model.setTime(0);return model
}
;
// Competition configuration. X across, Y up, +Z toward intake.
builds['07']=function(T){
 const {mat,box,cyl,rod}=kit(T),root=new T.Group(),base=new T.Group(),lift=new T.Group(),intake=new T.Group()
 root.add(base,lift);lift.add(intake)
 const aluminum=mat(0xbec4cb,.74,.29), steel=mat(0x75787f,.74,.31),rubber=mat(0x19191c,.05,.61),red=mat(0xb4111d),blue=mat(0x1729a0,.02,.77),milk=mat(0xedece7)
 function beam(p,a,b,w=.096){
   const v=new T.Vector3(...b).sub(new T.Vector3(...a))
   const m=box(p,w,v.length(),w,aluminum,...a,.008)
   m.position.addScaledVector(v,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 }
 function wire(p,points,r,m){
   const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
   p.add(new T.Mesh(new T.TubeGeometry(curve,60,r,14),m))
 }
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256
 const ctx=canvas.getContext('2d');ctx.textAlign='center';ctx.fillStyle='white';ctx.font='900 265px Arial';ctx.fillText('840',256,222)
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 const number=new T.MeshStandardMaterial({map:texture,transparent:true,depthWrite:false})
 function decal(x,z,yaw,w){
   const m=new T.Mesh(new T.PlaneGeometry(w,.35),number);m.position.set(x,.354,z);m.rotation.y=yaw;base.add(m)
 }
 box(base,2.38,.13,2.42,steel,0,.242,0,.022)
 for(let s of [-1,1]){
   for(let z of [-.89,0,.89]){
     cyl(base,.198,.128,rubber,s*1.133,.198,z,'x')
     cyl(base,.136,.132,aluminum,s*1.133,.198,z,'x')
   }
   box(base,.202,.381,2.77,blue,s*1.323,.354,0,.045)
   box(base,.812,.381,.248,blue,s*.827,.354,1.294,.046)
   decal(s*1.426,0,s*Math.PI/2,.74);decal(s*.827,1.422,0,.667)
   box(base,.118,.17,2.394,aluminum,s*1.118,.34,0,.011)
   beam(base,[s*.514,.393,-1.14],[s*.514,3.2,.24],.088)
   box(base,.141,2.94,.144,aluminum,s*.516,1.812,.22,.009)
   box(base,.071,2.85,.077,steel,s*.421,1.81,.31,.007)
   for(let i=0;i<21;i++)cyl(base,.017,.01,rubber,s*.526,.595+i*.124,.295,'z',20)
   box(lift,.066,2.706,.09,aluminum,s*.342,1.713,.365,.004)
   cyl(lift,.048,2.642,rubber,s*.414,1.705,.381)
   beam(intake,[s*.227,.36,1.147],[s*.227,1.5,.712],.087)
   beam(intake,[s*.23,.378,1.135],[s*.33,.4,.352])
   beam(intake,[s*.23,1.27,.787],[s*.33,1.27,.352])
   box(base,.089,.932,.751,red,s*.796,.788,-.395,.016)
   cyl(base,.089,.741,rubber,s*.919,1.014,-.317)
   cyl(base,.026,1.23,aluminum,s*.919,.943,-.317)
   wire(base,[[s*.916,1.37,-.317],[s*.916,1.47,-.627],[s*.843,.47,-.85]],.012,milk)
   for(let i=0;i<3;i++)wire(base,[[s*(.08+i*.09),.36,.237],[s*(.098+i*.064),.926+i*.187,.118],[s*.447,.422,-.516]],.013,i%2?red:rubber)
 }
 box(base,2.53,.381,.21,blue,0,.354,-1.285,.04);decal(0,-1.394,Math.PI,.77)
 box(base,1.228,.104,.216,aluminum,0,3.239,.231,.008)
 box(base,2.23,.129,.109,aluminum,0,.301,1.204,.012)
 cyl(base,.025,2.64,rubber,0,1.862,.354)
 box(base,.201,.169,.131,0xef6200,0,2.846,.362,.01)
 // Front annulus is a distinct observed assembly. Its construction is approximate.
 const annulus=new T.Group();intake.add(annulus);annulus.position.set(0,1.49,1.014);annulus.rotation.x=.209
 function ring(r1,r2,d,z,m){
   const shape=new T.Shape();shape.absarc(0,0,r2,0,2*Math.PI,false)
   const hole=new T.Path();hole.absarc(0,0,r1,0,2*Math.PI,true);shape.holes.push(hole)
   const ring=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:d,curveSegments:60,bevelThickness:.004,bevelSize:.004,bevelSegments:3}),m)
   ring.position.z=z;annulus.add(ring)
 }
 ring(.39,.424,.424,-.257,aluminum);ring(.424,.691,.041,.117,0xeebf31)
 for(let j=0;j<14;j++){
   const a=j*Math.PI/7
   box(annulus,.218,.248,.016,j%2?milk:aluminum,.551*Math.sin(a),.551*Math.cos(a),.171,.005).rotation.z=-a
 }
 box(annulus,1.403,.084,.053,rubber,0,.071,.21,.01)
 cyl(annulus,.392,.038,0x436fa0,0,0,-.236,'z')
 beam(base,[.51,3.136,.2],[.978,2.231,.411],.103)
 cyl(base,.241,.26,milk,1.001,2.212,.416,'z')
 cyl(base,.103,.326,steel,1.001,2.212,.416,'z')
 wire(base,[[1,2.21,.58],[1,2.151,.83],[1,.984,.62],[.817,1.011,.797],[.632,1.30,1.017]],.061,rubber)
 return {root,dispose(){texture.dispose()},duration:5,view:[3.6,1.64,5.42],setTime(t){root.rotation.y=-.28*Math.sin(Math.PI*t/5)**2}}
}
;
// Four independently steered rolling groups. +Z is the silver electronics end.
builds['08']=function(T){
 const {mat,box,cyl}=kit(T), root=new T.Group(),frame=new T.Group()
 root.add(frame)
 const alu=mat(0xb7bfc9,.72,.32),dark=mat(0x232730,.41,.36),rubber=mat(0x151619,.01,.67),red=mat(0xc42128,.1,.41)
 const pivots=[],R=3.5,r=.215
 function cable(path,m,rad=.02){
  let curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)))
  frame.add(new T.Mesh(new T.TubeGeometry(curve,35,rad,8),m))
 }
 for(let s of [-1,1]){
   box(frame,4,.235,.122,alu,0,.293,s*1.933,.012)
   box(frame,.122,.235,3.73,alu,1.933*s,.293,0,.012)
   box(frame,.105,.225,3.73,alu,.855*s,.289,0,.009)
   for(let i=-11;i<=11;i++){
     cyl(frame,.024,.008,dark,i*.156,.412,s*1.933,'y',18)
     cyl(frame,.024,.008,dark,s*1.933,.412,i*.156,'y',18)
   }
   for(let e of [-1,1]){
     const x=s*1.403,z=e*1.372,p=new T.Group(),w=new T.Group()
     frame.add(p);p.add(w);p.position.set(x,r,z)
     pivots.push({p,w,angle:Math.atan2(z,R-x),distance:Math.hypot(z,R-x)})
     cyl(w,r,.138,rubber,0,0,0,'x')
     cyl(w,.188,.151,alu,0,0,0,'x')
     cyl(w,.109,.17,dark,0,0,0,'x')
     for(let j of [-1,1])box(p,.051,.271,.143,dark,j*.128,.126,0,.009)
     cyl(p,.039,.344,alu,0,0,0,'x')
     box(frame,1.06,.072,1.06,dark,x,.562,z,.039)
     cyl(frame,.424,.105,dark,x,.493,z)
     cyl(frame,.346,.027,alu,x,.611,z)
     cyl(frame,.32,.057,rubber,x,.651,z)
     box(frame,.96,.075,.971,dark,x,.751,z,.031)
     for(let dx of [-.411,.411])for(let dz of [-.42,.42]){
       cyl(frame,.039,.257,alu,x+dx,.679,z+dz)
       cyl(frame,.052,.023,alu,x+dx,.805,z+dz,'y',6)
     }
     const mx=x+s*.108,mz=z-e*.097
     cyl(frame,.192,.398,dark,mx,.996,mz)
     cyl(frame,.196,.084,alu,mx,1.199,mz)
     cyl(frame,.128,.025,e<0?0x245baa:dark,mx,1.253,mz)
     cyl(frame,.191,.196,rubber,x-s*.201,.893,z+e*.192)
     for(let j=0;j<6;j++)cyl(frame,.035,.009,alu,x-s*.201+.119*Math.sin(j*1.047),.995,z+e*.192+.119*Math.cos(j*1.047),'y',20)
     for(let j=0;j<3;j++){
       const d=(j-1)*.039
       cable([[mx+d,1.242,mz],[x-s*.207+d,1.303,z],[x-s*.38+d,.857,z-e*.308],[s*.777+d,.758,e*.606],[s*.508+d,.653,-.408]],mat([0xecc736,0x37975e,0x242529][j]),.013)
     }
   }
 }
 box(frame,1.69,.057,3.71,dark,0,.226,0,.009)
 box(frame,1.377,.255,1.056,alu,0,.42,1.287,.047)
 for(let j=-3;j<=3;j++)box(frame,.028,.01,.374,dark,j*.081,.548,1.331)
 box(frame,1.25,.21,.813,rubber,0,.396,-.923,.036)
 box(frame,.726,.277,.73,0x832429,0,.43,.022,.031)
 for(let s of [-1,1]){
  for(let i=0;i<7;i++){
   box(frame,.108,.101,.168,dark,s*(.071+i*.082),.539,-.633)
   cyl(frame,.029,.02,alu,s*(.071+i*.082),.596,-.633)
  }
  for(let i=0;i<4;i++)cable([[s*(.212+.093*i),.587,-.615],[s*(.306+.136*i),.85,-.219],[s*(.51+.058*i),.807,.411],[s*(.231+.065*i),.46,.859]],i===0?rubber:i===3?mat(0xf57d22):red,.021)
 }
 const smooth=t=>{const q=Math.min(1,Math.max(0,t));return q*q*(3-2*q)}
 function setTime(t){
   const a=.234*(smooth((t-.94)/1.95)-.5)
   frame.position.set(R*(1-Math.cos(a)),0,R*Math.sin(a))
   frame.rotation.y=a
   for(const {p,w,angle,distance} of pivots){
     p.rotation.y=angle*smooth((t-.18)/.48)
     w.rotation.x=distance*a/r
   }
 }
 setTime(0)
 return {root,duration:3.6,setTime,view:[-2.6,3.84,5]}
}
;
// Tactile prototype • local +Z faces the five round openings.
builds['09'] = function (T) {
  const {mat,box,cyl,ball}=kit(T), root=new T.Group(), pins=[]
  root.name='Tactile display'
  const shell=mat(0x292e34,.12,.39), cap=mat(0xeeeae2,.04,.34),
        steel=mat(0x929ba2,.73,.29), rim=mat(0x464d56,.28,.38),
        black=mat(0x0e1114,.12,.53), slot=mat(0x181b20,.22,.36)

  function rect(x,z,w,d,r){
    const p=new T.Shape(), a=x-w/2,b=-z-d/2,c=a+w,e=b+d
    p.moveTo(a+r,b); p.lineTo(c-r,b); p.absarc(c-r,b+r,r,-Math.PI/2,0)
    p.lineTo(c,e-r); p.absarc(c-r,e-r,r,0,Math.PI/2)
    p.lineTo(a+r,e); p.absarc(a+r,e-r,r,Math.PI/2,Math.PI)
    p.lineTo(a,b+r); p.absarc(a+r,b+r,r,Math.PI,Math.PI*1.5)
    return p
  }
  function hole(p,x,z,r){
    const h=new T.Path(); h.absarc(x,-z,r,0,2*Math.PI,true); p.holes.push(h)
  }
  function plate(p,y,d,m,b=.012){
    const g=new T.ExtrudeGeometry(p,{depth:d-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:18})
    g.rotateX(-Math.PI/2)
    const mesh=new T.Mesh(g,m); mesh.position.y=y+b; root.add(mesh)
    return mesh
  }
  plate(rect(0,0,3.98,2.71,.282),0,.655,shell,.025).name='Lower housing'
  plate(rect(0,0,3.95,2.68,.276),.65,.041,black)
  const top=rect(0,0,4,2.73,.29)
  top.holes.push(rect(0,.13,1.54,1.54,.063))
  for(const s of [-1,1]){
    top.holes.push(rect(1.346*s,0,.83,1.58,.125))
    box(root,.85,.44,1.61,slot,s*1.346,.89,0,.042)
    for(let i=0;i<5;i++){
      const x=(1.34+.16*(i%2?1:-1))*s,z=(i-2)*.285
      cyl(root,.21,.34,black,x,1.257,z)
      cyl(root,.183,.035,steel,x,1.433,z)
      cyl(root,.162,.007,rim,x,1.452,z)
    }
    for(const side of [-1,1]){
      const x=1.71*s,z=1.086*side
      hole(top,x,z,.204)
      cyl(root,.19,.76,black,x,1.064,z)
      cyl(root,.162,.049,steel,x,1.46,z)
      cyl(root,.081,.006,black,x,1.486,z,'y',6)
    }
    hole(top,s*.82,-1.12,.086)
    cyl(root,.074,.824,black,s*.82,1.09,-1.12)
    box(root,.116,.624,2.57,shell,s*1.922,.997,0,.023)
    box(root,.021,.458,1.657,black,s*1.988,.989,0,.009)
    for(let i=-2;i<=2;i++){
      box(root,.025,.42,.17,rim,s*2,.99,i*.302,.01)
      box(root,.03,.218,.098,steel,s*2.014,.971,i*.302,.009)
    }
    box(root,.47,.624,2.73,shell,s*.99,.997,0,.02)
    for(const z of [-1,1])box(root,.65,.624,.324,shell,s*1.55,.997,z*1.19,.025)
  }
  box(root,2,.626,2.73,shell,0,1,0,.018)
  plate(top,1.296,.292,shell).name='Recessed lid'
  const plate5=rect(0,.13,1.475,1.475,.047)
  box(root,1.51,.11,1.51,black,0,1.37,.13)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const x=.275*i,z=.13+.275*j
    hole(plate5,x,z,.11)
    const pin=new T.Group()
    pin.name='Lifter '+(i+3)+' / '+(j+3); root.add(pin)
    pin.position.set(x,1.585,z)
    cyl(pin,.075,.485,steel,0,-.208,0)
    cyl(pin,.096,.094,cap,0,.035,0)
    ball(pin,.096,cap,0,.082,0).scale.y=.69
    pins.push({pin,i,j})
  }
  plate(plate5,1.427,.132,rim,.004)
  box(root,1.28,.313,.08,black,0,1.214,1.394,.037)
  for(let i=-2;i<=2;i++){
    cyl(root,.094,.019,rim,i*.237,1.218,1.436,'z')
    cyl(root,.072,.012,steel,i*.237,1.218,1.446,'z')
  }
  function ramp(t){let a=Math.min(1,Math.max(0,t)); return a*a*(3-2*a)}
  function setTime(t){
    for (const {pin,i,j} of pins) {
      const height=j===0||Math.abs(j)===2-i&&i>=0?.229:0
      pin.position.y=1.585+height*ramp((t-.62-.13*(i+2))/.65)*(1-ramp((t-3.4-.1*i)/.81))
    }
  }
  return {root,setTime,duration:5.2,view:[3,4.6,6]}
}
;
// Research kayak, matched to the single side-mount revision. Bow at -X.
builds['10']=function(T){
  const {box,mat,rod,cyl}=kit(T), root=new T.Group(), hull=new T.Group()
  root.add(hull); hull.name='Open hull'
  const graphite=mat(0x41494e,.13,.43), surround=mat(0x24292e,.12,.47),
        inside=mat(0x626b6f,.09,.47), steel=mat(0xacb4bc,.78,.28),
        rubber=mat(0x171c21,.12,.48), blue=mat(0x304959,.44,.34)
  // x, half breadth, sheer, draft
  const stations=[[-4,.011,.45,.01],[-3.75,.255,.348,.105],[-3.36,.484,.277,.23],
    [-2.72,.692,.226,.332],[-2,.794,.192,.388],[-1,.822,.17,.404],[0,.834,.16,.406],
    [.89,.839,.164,.405],[1.81,.84,.168,.396],[2.46,.823,.177,.357],
    [3.25,.735,.187,.287],[3.78,.605,.207,.234],[4,.52,.217,.201]]
  // Cubic subdivision of the section scale, then loft the chine and rolled lip.
  let rings=stations
  for(let n=0;n<3;n++){
    let next=[rings[0]]
    for (let i=1;i<rings.length;i++)for(let f of [.25,.75])
      next.push(rings[i].map((p,j)=>p*f+rings[i-1][j]*(1-f)))
    next.push(rings.at(-1));rings=next
  }
  const contour=[[0,0],[.52,.025],[.75,.104],[.86,.235],[.918,.44],[.975,.75],[.996,.91],[1,.97],[.99,1],[.962,1.013],[.937,1],[.931,.957],[.892,.743],[.82,.571],[.735,.479],[.617,.443],[0,.443]]
  function v([x,w,y,d],i,s){
    const [u,r]=contour[i];return new T.Vector3(x,(y+d)*r-d,w*u*s)
  }
  for(const s of [-1,1]){
    let pts=[],indices=[],g=new T.BufferGeometry(),N=contour.length
    for(const row of rings)for(let k=0;k<N;k++)pts.push(...v(row,k,s).toArray())
    for(let i=1;i<rings.length;i++)for(let k=0;k<N-1;k++){
      const a=(i-1)*N+k,b=a+N
      g.addGroup(indices.length,6,k<6?0:k<11?1:2)
      indices.push(...(s===1?[a,b,b+1,b+1,a+1,a]:[a,a+1,b+1,b+1,b,a]))
    }
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(indices)
    g.computeVertexNormals()
    // Three compact draw ranges for the hull finish, rub rail and deck.
    const all=g.index.array, groups=g.groups;g.clearGroups();const sorted=[]
    for(let m=0;m<3;m++){
      const begin=sorted.length
      for(const {start,materialIndex} of groups)if(materialIndex===m)sorted.push(...all.slice(start,start+6))
      g.addGroup(begin,sorted.length-begin,m)
    }
    g.setIndex(sorted)
    hull.add(new T.Mesh(g,[graphite,surround,inside]))
    const edge=new T.CatmullRomCurve3(rings.map(row=>v(row,8,s)))
    hull.add(new T.Mesh(new T.TubeGeometry(edge,100,.013,10,false),surround))
  }
  for(const row of [rings[0],rings.at(-1)]){
    const path=new T.Shape()
    for(let i=0;i<=8;i++){const p=v(row,i,1);path.lineTo(-p.z,p.y)}
    for(let i=8;i>=0;i--){const p=v(row,i,-1);path.lineTo(-p.z,p.y)}
    const geo=new T.ShapeGeometry(path);geo.rotateY(Math.PI/2)
    const m=new T.Mesh(geo,graphite.clone());m.material.side=T.DoubleSide;m.position.x=row[0];hull.add(m)
  }
  box(hull,.104,.271,1.46,inside,2.63,.012,0,.035)
  box(hull,.104,.215,1.43,inside,3.91,.066,0,.035)
  box(hull,1.26,.07,1.23,inside,3.28,.119,0,.035)
  const mount=new T.Group(); mount.name='Starboard clamp and shrouded drive';root.add(mount);mount.position.x=1.45
  box(mount,.115,.103,2.197,steel,0,.251,.118,.009)
  for (const s of [-1,1]){
    box(mount,.18,.034,.19,surround,0,.192,.81*s,.011)
    box(mount,.174,.065,.125,steel,0,.258,.921*s,.009)
    for(let x of [-.053,.053]){
      cyl(mount,.016,.19,rubber,x,.283,.921*s)
      cyl(mount,.031,.032,steel,x,.338,.921*s,'y',6)
    }
  }
  box(mount,.148,1.086,.135,steel,0,-.236,1.135,.009)
  box(mount,.109,1.031,.024,blue,0,-.238,1.202,.005)
  for(let y of [-.711,.206])box(mount,.193,.086,.18,surround,0,y,1.135,.016)
  const duct=new T.Group();mount.add(duct);duct.position.set(0,-.92,1.135);duct.name='Duct'
  const profile=[[.206,-.18],[.216,-.192],[.234,-.185],[.235,-.156],[.227,.073],[.244,.163],[.24,.19],[.222,.191],[.205,.158],[.203,.063],[.199,-.118],[.206,-.18]]
  const lathe=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),80)
  lathe.rotateZ(-Math.PI/2)
  duct.add(new T.Mesh(lathe,rubber))
  cyl(duct,.088,.533,surround,0,0,0,'x')
  for(let i=0;i<4;i++){
    const y=Math.cos(i*Math.PI/2),z=Math.sin(i*Math.PI/2)
    rod(duct,[.117,.072*y,.072*z],[.117,.208*y,.208*z],.015,graphite)
  }
  for(let i=0;i<3;i++){
    const blade=box(duct,.04,.112,.075,blue,-.087,.137*Math.cos(i*2*Math.PI/3),.137*Math.sin(i*2*Math.PI/3),.019)
    blade.rotation.order='XYZ';blade.rotation.x=i*2*Math.PI/3;blade.rotation.y=.53
  }
  const ramp=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
  return {root,view:[4,4.7,8],duration:6,setTime(t){root.rotation.y=.36*(ramp((t-.6)/1.8)-ramp((t-3.6)/1.8))}}
}
;
// Exhibit-scale tabletop configuration. +Z faces the open frame.
builds['11']=function(T){
  const {mat,box,cyl,rod}=kit(T), root=new T.Group()
  const alu=mat(0xc6c9cc,.67,.33),bright=mat(0xbac0c5,.84,.26),
        black=mat(0x212328,.13,.45),ink=mat(0x101216,.21,.49),
        dark=mat(0x666a71,.67,.35),ivory=mat(0xfff6dc,.13,.63),blue=mat(0x154999,.14,.42)
  const frame=new T.Group(), jig=new T.Group()
  root.add(frame,jig)
  frame.name='Exhibit enclosure';jig.name='External fixture'
  frame.position.x=.84
  const w=1.48,h=2.91,d=.788,r=.149
  for(const s of [-1,1]){
    for(const y of [r/2,h-r/2]){
      box(frame,2*w+r,r,r,alu,0,y,s*d,.01)
      box(frame,r,r,d*2-r,alu,s*w,y,0,.009)
      cyl(frame,.035,.012,dark,s*w,y,d+.076,'z')
      cyl(frame,.016,.015,black,s*w,y,d+.077,'z',6)
    }
    for(const k of [-1,1]){
      box(frame,r,h-2*r,r,alu,s*w,h/2,k*d,.009)
      box(frame,.005,h-2*r,.018,dark,s*(w-.074),h/2,k*d)
    }
  }
  box(frame,2.817,.042,1.435,black,0,h-.023,0)
  box(frame,2.81,h-2*r,.06,black,0,h/2,-.744)
  box(frame,2.81,.061,1.44,alu,0,r*.75,0)
  box(frame,2.37,.009,1.12,dark,0,r-.004,0)
  // Abstract exterior lines and fitting rhythm. No process connectivity.
  const z=-.575
  for(const [y,left,right] of [[2.39,-1.03,.62],[1.796,-.21,.62],[1.216,-.821,.963],[.639,-.868,1.042]]){
    rod(frame,[left,y,z],[right,y,z],.018,bright)
    for(let x of [-.564,.16,.595])if(x>left){
      box(frame,.136,.143,.12,alu,x,y,z,.012)
      cyl(frame,.071,.098,dark,x,y,z-.096,'z')
      cyl(frame,.049,.074,bright,x,y,z+.078,'z',8)
      for(const k of [-1,1])cyl(frame,.043,.07,bright,x+.117*k,y,z,'x',6)
    }
  }
  for(const [x,y1,y2] of [[-1.03,1.531,2.39],[-.21,1.216,2.39],[.963,.39,1.216]]){
    rod(frame,[x,y1,z],[x,y2,z],.018,bright)
    cyl(frame,.051,.085,bright,x,y1+.106,z,'y',6)
  }
  for(const y of [2.12,.99])box(frame,.348,.146,.012,ivory,y>2?-.573:.793,y,-.71,.005)
  function hose(p,data,r,m){
    const path=new T.CatmullRomCurve3(data.map(v=>new T.Vector3(...v)))
    p.add(new T.Mesh(new T.TubeGeometry(path,60,r,12,false),m))
  }
  hose(frame,[[.73,.19,.36],[.98,.34,.248],[.794,.517,-.16],[.321,.274,-.24],[.52,.173,.162],[.946,.193,.48],[1.255,.207,.32],[1.28,.642,-.568],[1.042,.639,z]],.019,dark)
  // DAQ on the roof as displayed at the capstone presentation
  box(frame,.47,.142,.41,ivory,1.062,h+.071,.217,.023)
  box(frame,.479,.049,.415,blue,1.062,h+.12,.217,.01)
  box(frame,.34,.072,.018,black,1.062,h+.052,.427,.006)
  box(frame,.229,.006,.069,ivory,1.062,h+.146,.134)
  for(let i=0;i<5;i++)box(frame,.043,.033,.012,dark,.93+i*.065,h+.057,.438)
  // Exterior cylinder and slotted mounting base
  jig.position.set(-1.995,0,.01);jig.rotation.y=.51
  box(jig,2.438,.076,.946,alu,0,.038,0,.014)
  for(let k of [-1,1]){
    box(jig,2.266,.11,.155,alu,0,.128,.287*k,.008)
    box(jig,2.22,.009,.04,dark,0,.187,.287*k)
    box(jig,.178,.48,.486,alu,.536*k,.31,-.112,.019)
    box(jig,.13,.114,.636,bright,.536*k,.221,-.057,.01)
  }
  cyl(jig,.253,1.611,alu,.172,.641,-.113,'x')
  for(const x of [-.619,-.573,.899,.964])cyl(jig,.263,.027,bright,x,.641,-.113,'x')
  cyl(jig,.209,.018,dark,-.64,.641,-.113,'x')
  cyl(jig,.182,.019,bright,-.65,.641,-.113,'x')
  for(let x of [-1.082,.802])box(jig,.081,.251,.176,alu,x,.279,.292,.01)
  cyl(jig,.033,1.914,bright,-.14,.345,.291,'x')
  cyl(jig,.052,.058,0xb89854,.102,.345,.291,'x',6)
  const ramp=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
  return {root,duration:6,view:[-3.25,3.1,8],setTime(t){
    root.rotation.y=.236*(ramp((t-.5)/1.9)-ramp((t-3.71)/1.82))
  }}
}
;
// Axle at local origin. +Z ahead. Wheel hubs spin about X.
builds['12'] = function (T) {
  const {mat,box,cyl,rod}=kit(T), root=new T.Group(), body=new T.Group()
  root.add(body)
  const b=mat(0x0454bc), pcb=mat(0x069664), silver=mat(0xcdd1d1,.78,.31),
    black=mat(0x181b21,.13,.62), gold=mat(0xd59936,.75), white=mat(0xebebdd)
  const wheels=[]
  function cable(points,m,r=.012) {
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    body.add(new T.Mesh(new T.TubeGeometry(path,32,r,9),m))
  }
  const outline=new T.Shape([[-1.56,-.22],[1.56,-.22],[1.56,.16],[1,.16],[.63,.43],[-.63,.43],[-1,.16],[-1.56,.16]].map(([x,y])=>new T.Vector2(x,y)))
  const board=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.022,bevelSize:.006,bevelThickness:.006}),pcb)
  board.rotation.x=Math.PI/2;board.position.y=.218;body.add(board)
  for (const s of [-1,1]){
    const hub=new T.Group();wheels.push(hub);body.add(hub);hub.position.set(1.75*s,.323,0)
    cyl(hub,.323,.183,black,0,0,0,'x')
    cyl(hub,.309,.211,b,0,0,0,'x')
    cyl(hub,.086,.238,b,0,0,0,'x')
    cyl(hub,.026,.245,silver,0,0,0,'x')
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      cyl(hub,.018,.008,black,s*.107,.215*Math.cos(a),.215*Math.sin(a),'x')
    }
    cyl(body,.031,.32,silver,1.55*s,.323,0,'x')
    box(body,.146,.168,.166,gold,1.482*s,.323,0,.012)
    cyl(body,.101,.265,silver,1.28*s,.323,0,'x')
    for(let i of [1.22,1.34]) {
      box(body,.048,.147,.228,white,i*s,.29,0,.014)
      cyl(body,.115,.048,white,i*s,.345,0,'x')
    }
    cyl(body,.034,2.82,black,.94*s,.259,.635,'z')
    for(const z of [-.15,.135,1.92]) {
      box(body,.243,.123,.109,b,.94*s,.268,z,.022)
      for(let dx of [-.078,.078])cyl(body,.023,.022,silver,.94*s+dx,.336,z)
    }
    for(let z of [.44,1.47]) cyl(body,.059,.044,white,.94*s,.274,z,'z')
    const colors=[0xffc032,0xc62324,0x1c2327,0xeeeeea,0x146eb4]
    colors.forEach((color,i)=>{
      const off=(i-2)*.021
      cable([[s*.47+off,.46,.33],[s*.65+off,.639,.37],[s*.94+off,.30,.46],[s*.94+off,.31,1.48],[s*.8+off,.302,1.77],[s*(s>0?1.41:.13)+off,.275,1.955]],mat(color),.011)
    })
    cable([[s*1.158,.318,0],[s*1.06,.499,0],[s*.809,.237,0]],mat(0xffd723))
    box(body,.198,.147,.082,black,.47*s,.375,.33,.01)
    for(let j=0;j<4;j++)box(body,.034,.042,.045,silver,s*(.61+j*.063),.242,-.115)
  }
  box(body,.86,.248,.417,silver,0,.352,.015,.027)
  box(body,.153,.25,.418,black,.356,.352,.015,.018)
  box(body,.83,.143,.097,black,0,.284,.332,.013)
  for(let j=-6;j<=6;j++)cyl(body,.011,.04,gold,j*.058,.329,.393,'z')
  // Asymmetric blue cutaway bridge, blue range board and red line array
  function strut(x,y,X,Y,w=.065){
    box(body,Math.hypot(X-x,Y-y)+.021,w,.101,b,(x+X)/2,(y+Y)/2,1.97,.012).rotation.z=Math.atan2(Y-y,X-x)
  }
  strut(-.97,.199,1.92,.199)
  strut(-.97,.199,-.492,.583)
  strut(-.492,.583,.39,.583)
  strut(.39,.583,1.58,.199)
  strut(.39,.583,.89,.199)
  for(const x of [-.5,.4])strut(x,.21,x,.58)
  box(body,.843,.322,.048,0x163557,-.05,.386,1.99,.012)
  for(const x of [-.279,.179]){
    cyl(body,.14,.134,silver,x,.382,2.078,'z')
    cyl(body,.115,.137,black,x,.382,2.08,'z')
  }
  box(body,.95,.026,.223,0xb31d22,1.453,.129,2,.009)
  for(let x of [1.06,1.84])cyl(body,.021,.142,silver,x,.197,2)
  for(let i=0;i<7;i++) {
    const x=1.08+i*.124
    box(body,.076,.047,.078,black,x,.095,2)
    box(body,.045,.011,.052,silver,x,.149,2.06)
  }
  // Constant curvature path, with short straight leads to the floor marking.
  const R=5.8, length=.95
  function edge(d){
    const a=d/R
    return [R+(1.453-R)*Math.cos(a)+2*Math.sin(a),(R-1.453)*Math.sin(a)+2*Math.cos(a)]
  }
  const pts=[]
  for(let i=0;i<=50;i++){
    let [x,z]=edge(-1.84+i*.067);pts.push(new T.Vector3(x,0,z))
  }
  const strip=new T.Shape([...pts,...pts.slice().reverse().map(p=>p.clone().add(new T.Vector3(.255,0,0)))].map(p=>new T.Vector2(p.x,p.z)))
  const tape=new T.Mesh(new T.ShapeGeometry(strip),mat(0x343539));tape.rotation.x=Math.PI/2;tape.material.side=T.DoubleSide;root.add(tape)
  function setTime(t){
    const u=Math.min(1,Math.max(0,(t-.5)/2.1)),d=length*(u*u*(3-2*u)-.5),a=d/R
    body.rotation.y=a;body.position.set(R*(1-Math.cos(a)),.003,R*Math.sin(a))
    wheels.forEach(w=>w.rotation.x=(d-w.position.x*a)/.323)
  }
  setTime(0)
  return {root,duration:3.6,setTime,view:[-2.7,3.7,3.2]}
}
;
// EME 50 · inches, Y up, the spindle axis goes through the origin of rotor.
builds['13']=function createModel(T){
  const {mat,box,cyl}=kit(T),root=new T.Group(),pi=Math.PI
  function group(p,name,x=0,y=0,z=0){
    const g=new T.Group(); g.name=name;g.position.set(x,y,z);p.add(g);return g
  }
  const alu=mat(0xc9cdd1,.78,.32),steel=mat(0x95989c,.88,.27),gold=mat(0xc09450,.80,.31)
  function mesh(g,geo,m){let o=new T.Mesh(geo,m);g.add(o);return o}
  function turn(g,points,m){
    if(points[1][1]>points[points.length-2][1])points.reverse()
    // Symmetric rim starts on its top cap.
    if(points[0][1]===.264)points.reverse()
    const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),128)
    if(points.length>12){
      const normals=geo.attributes.normal
      for(let i=0;i<normals.count;i++){
        const theta=2*pi*geo.attributes.uv.getX(i)
        const n=new T.Vector3().fromBufferAttribute(normals,i)
        n.y+=.021*Math.sin(3*theta)+.011*Math.cos(7*theta)
        n.normalize();normals.setXYZ(i,n.x,n.y,n.z)
      }
    }
    return mesh(g,geo,m)
  }
  function mill(g,s,d,r=.009){
    return mesh(g,new T.ExtrudeGeometry(s,{depth:d-2*r,curveSegments:42,bevelSegments:4,bevelSize:r,bevelThickness:r}),alu)
  }
  const gyro=group(root,'Gyroscope',0,2,0),rotor=group(gyro,'Steel spindle and rotor')
  // Open spindle windows continue to the large central rim clearance.
  for(const sign of [1,-1]){
    const frame=group(gyro,'Bearing carrier');frame.rotation.z=sign>0?0:pi
    let s=new T.Shape()
    s.moveTo(-1.94,.01);s.lineTo(-.174,1.733);s.lineTo(.174,1.733);s.lineTo(1.94,.01)
    s.lineTo(1.69,.01);s.quadraticCurveTo(1.68,.293,1.45,.293)
    s.lineTo(.242,.293);s.lineTo(.242,1.255);s.absarc(0,1.255,.242,0,pi,false)
    s.lineTo(-.242,.293);s.lineTo(-1.45,.293);s.quadraticCurveTo(-1.68,.293,-1.69,.01)
    s.closePath()
    for(const side of [-1,1])for(const [x,y] of [[.485,1.088],[.759,.82],[1.037,.55],[.485,.55]]){
      const path=new T.Path();path.absarc(side*x,y,.163,0,pi*2);s.holes.push(path)
    }
    mill(frame,s,.191).position.z=-.0865
    cyl(frame,.066,.60,gold,0,1.70,0)
    cyl(frame,.17,.115,gold,0,1.80,0,'y',6)
    cyl(frame,.089,.046,gold,0,1.43,0)
    cyl(frame,.051,.045,steel,0,1.392,0)
  }
  mesh(gyro,new T.TorusGeometry(1.88,.069,28,160),steel).rotation.x=pi/2
  const half=[[0,.264],[.21,.264],[.25,.253],[.462,.071],[.49,.062],[1.076,.062],[1.1,.078],[1.18,.193],[1.214,.202],[1.412,.202],[1.453,.163]]
  turn(rotor,half.concat(half.slice().reverse().map(([r,y])=>[r,-y])),steel)
  turn(rotor,[[0,-1.39],[.05,-1.39],[.081,-1.334],[.081,1.334],[.05,1.39],[0,1.39]],steel)
  // Fine directional turning marks on rim.
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const mark=mesh(rotor,new T.TorusGeometry(1.23+i*.049,.0022,6,128),steel)
    mark.rotation.x=pi/2;mark.position.y=.202*side
  }

  const totem=group(root,'Totem machined by Aryan',-2.44,0,.91)
  box(totem,.298,.2,1.465,alu,0,.1,0,.006)
  turn(totem,[[0,1.75],[.742,1.75],[.75,1.742],[.75,1.65],[.69,1.65],[.69,1.52],[.75,1.52],[.75,.21],[.741,.2],[0,.2]],alu)
  function step(s,base,h){
    let mesh=mill(totem,s,h,.003);mesh.rotation.x=-pi/2;mesh.position.y=base+.003;return mesh
  }
  // Three quadrants of the turned crown above the opposing keyways.
  for(let i=1;i<4;i++){
    for (const [r,ri,y,h] of [[.75,0,1.75,.05],[.75,.50,1.8,.10],[.65,.50,1.9,.10]]){
      let a=Math.asin(.128/r),s=new T.Shape()
      s.absarc(0,0,r,a,pi/2-a)
      if(ri){let b=Math.asin(.128/ri);s.absarc(0,0,ri,pi/2-b,b,true)}
      else s.lineTo(.128,.128)
      s.closePath();step(s,y,h).rotateZ(i*pi/2)
    }
  }
  for(const sign of [-1,1]){
    let s=new T.Shape(),a=Math.asin(.128/.75),b=pi/4-Math.asin(.153/.75)
    s.absarc(0,0,.75,a,b);s.lineTo(.128+.153*Math.SQRT2,.128);s.closePath()
    const m=step(s,1.75,.05);if(sign===-1){m.scale.y=-1;m.rotateZ(pi/2)}
  }
  // EME50-F22-A03-09, rev. 3. The other student made this part
  // from Aryan's drawing. Keep the turned shoulders and blind bores sharp.
  const rook=group(root,'Rook designed by Aryan',2.44,0,.91)
  const turned=mat(0xbbc4c9,.82,.28)
  const profile=[[0,.25],[.19,.25],[.19,0],[.745,0],[.75,.005],
    [.75,1.22],[.72,1.25],[.565,1.25],[.565,1.5],[.66,1.5],
    [.69,1.53],[.69,1.81],[.125,1.81],[.125,1.75],[0,1.75]]
  for(let i=1;i<profile.length;i++){
    const points=[profile[i-1],profile[i]].map(([r,y])=>new T.Vector2(r,y))
    mesh(rook,new T.LatheGeometry(points,96),turned)
  }
  // The six 0.30-inch radial slots leave straight, parallel walls.
  const sector=new T.Shape(),outer=.69,inner=.5
  const a=Math.asin(.15/outer),b=Math.asin(.15/inner)
  sector.absarc(0,0,outer,a,pi/3-a)
  sector.absarc(0,0,inner,pi/3-b,b,true)
  sector.closePath()
  const tooth=mill(rook,sector,.19,.002)
  tooth.rotation.x=-pi/2
  tooth.position.y=1.812
  for(let i=1;i<6;i++)rook.add(tooth.clone().rotateZ(i*pi/3))
  const ease=x=>.5-.5*Math.cos(pi*Math.max(0,Math.min(1,x)))
  function setTime(t){
    const f=Math.min(1,Math.max(0,(t-.35)/3.1))
    rotor.rotation.y=pi*10*(1-(1-f)**2)
    rook.rotation.y=.24-.96*(ease((t-3.1)/1.5)-ease((t-5.25)/1.7))
    totem.rotation.y=-.43+1.16*(ease((t-3.1)/1.5)-ease((t-5.25)/1.7))
  }
  setTime(0)
  function dispose(){
    const resources=new Set()
    root.traverse(o=>{if(o.isMesh){
      resources.add(o.geometry)
      for(const m of [o.material].flat())resources.add(m)
    }})
    resources.forEach(r=>r.dispose())
  }
  return {root,dispose,rest:0,title:"Gyroscope and totem",note:"The two totems turn beside the spinning gyroscope.",duration:7.5,setTime,view:[.09,.59,1]}
}
;
// Distances relative to the short edge of the detachable panel
builds['14']=T=>{
 const {box,cyl,mat}=kit(T),root=new T.Group(),panel=new T.Group(),pack=new T.Group()
 root.add(panel,pack);panel.position.x=-.54;pack.position.x=.43;pack.rotation.y=-.08
 const black=mat(0x202024,.18,.45),steel=mat(0xbcc0c1,.87,.26),cell=mat(0x141826,.43,.26),wire=mat(0x151619)
 box(panel,1,.033,1.31,black,0,.02,0,.015)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  box(panel,.28,.004,.359,cell,i*.283,.038,j*.363,.001)
  for(let k=-7;k<=7;k++)box(panel,.279,.0004,.0014,0x333341,i*.283,.0402,j*.363+k*.022)
 }
 for(let s of [-1,1]){
  box(panel,.007,.002,1.08,steel,s*.227,.041,0)
  for(let z of [-.605,.605]){
   cyl(panel,.04,.01,steel,s*.45,.041,z);cyl(panel,.023,.011,black,s*.45,.042,z)
  }
 }
 box(pack,.755,.033,.98,black,0,.018,0,.015)
 for(let s of [-1,1]){
  box(pack,.028,.16,.98,black,.364*s,.083,0,.008)
  box(pack,.71,.16,.024,black,0,.083,.475*s,.006)
 }
 box(pack,.752,.038,.41,black,0,.164,.283,.012)
 box(pack,.12,.055,.024,steel,.218,.094,.49,.005)
 box(pack,.099,.035,.026,wire,.218,.094,.492,.004)
 box(pack,.105,.065,.15,0xf4f2e9,.218,.094,.57,.01)
 const cable=(p,points,m,r=.011)=>{
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  p.add(new T.Mesh(new T.TubeGeometry(curve,points.length*5,r,12),m))
 }
 cable(pack,[[.218,.094,.64],[.21,.028,.78],[.428,.013,.855],[.62,.013,.65],[.65,.015,.27],[.6,.013,.2]],mat(0xe6e5dd),.012)
 const coil=[[.14,.085,.14]]
 for(let k=0;k<=112;k++){
  let a=k*Math.PI/14
  coil.push([.281*Math.cos(a),.056+k*.00087,-.18+.218*Math.sin(a)])
 }
 coil.push([.13,.17,-.41],[0,.185,-.49],[-.37,.118,-.5],[-.52,.065,-.22],[-.464,.065,-.09],[-.4,.09,-.09])
 cable(pack,coil,wire)
 return {root,view:[.25,1.52,1],duration:5,setTime(t){root.rotation.y=.22*Math.sin(Math.PI*t/5)**2}}
}
;
// Dimensions expressed in inches, 1/4 inch polycarbonate stock.
builds['17']=function createModel(T){
  const {mat,cyl,box}=kit(T),root=new T.Group(),pi=Math.PI
  const dark=mat(0x1d2125,.32,.49),black=mat(0x0d1013,.16,.42),blade=mat(0x404448,.17,.35)
  const metal=mat(0xafb5bb,.85,.24),acrylic=mat(0xe2edf3,.11,.24,.18),rim=mat(0xd2e3ec,.3,.24,.72)
  function extrude(p,s,d,m,x,y,z,r=.028){
    const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:4,curveSegments:32})
    const o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z+r);return o
  }
  function polygon(verts){const s=new T.Shape(verts.map(a=>new T.Vector2(...a)));s.closePath();return s}
  box(root,17.35,17.35,.47,dark,0,8.75,-2.65,.15)
  box(root,10.2,10.5,.28,black,-2.95,11.69,-2.32,.1)
  function fan(x,y,r,z){
    let g=new T.Group();g.name='Fan silhouette';root.add(g);g.position.set(x,y,z);g.scale.setScalar(r)
    cyl(g,1,.11,black,0,0,0,'z')
    const hoop=new T.Mesh(new T.TorusGeometry(.988,.04,12,88),dark)
    g.add(hoop);hoop.position.z=.104
    for(let i=0;i<9;i++){
      const s=new T.Shape()
      s.moveTo(.167,0);s.bezierCurveTo(.32,.08,.58,.085,.88,-.31)
      s.bezierCurveTo(.813,-.55,.51,-.51,.185,-.125)
      s.closePath()
      extrude(g,s,.06,blade,0,0,.09,.007).rotation.z=2*pi*i/9
    }
    cyl(g,.322,.153,metal,0,0,.106,'z')
    cyl(g,.296,.14,black,0,0,.122,'z')
  }
  for(let i=0;i<2;i++)fan(5.2,14.38-5.07*i,2.39,-2.09)
  box(root,12.1,4.42,.65,dark,-1.64,7.44,-1.65,.19)
  for(let i=0;i<3;i++)fan(-5.64+4*i,7.44,1.86,-1.27)
  box(root,7.7,3.18,1.52,black,-3.88,2.25,-1.68,.12)
  for(let i=0;i<2;i++)box(root,.37,4.61,.47,blade,-1.9+i*.88,13.2,-1.89,.061)
  cyl(root,1.636,.88,dark,-5.17,13.3,-1.74,'z')
  cyl(root,1.374,.06,black,-5.17,13.3,-1.267,'z')
  for(const x of [-8.15,8.15])for(const y of [.85,16.9]){
    cyl(root,.272,2.47,metal,x,y,-1.23,'z')
    cyl(root,.373,.14,metal,x,y,.33,'z')
    cyl(root,.312,.056,dark,x,y,.417,'z')
  }
  // Letter edges are represented as a relief since the depth is uncertain.
  const panel=polygon([[-8.93,0],[8.93,0],[8.93,17.77],[-8.93,17.77]])
  extrude(root,panel,.25,[acrylic,rim],0,0,0,.035).renderOrder=1
  const A=polygon([[-4.42,5.38],[-3.04,9.11],[-2.29,9.11],[-.78,5.38],[-1.52,5.38],[-2.65,8.23],[-3.75,5.38]])
  const bar=polygon([[-3.06,6.29],[-2.26,6.29],[-2.44,6.77],[-2.88,6.77]])
  const M=polygon([[.17,5.38],[.17,9.11],[1,9.11],[2.18,6.91],[3.47,9.11],[4.31,9.11],[4.31,5.38],[3.61,5.38],[3.61,7.98],[2.49,6.02],[1.89,6.02],[.87,7.98],[.87,5.38]])
  for(const letter of [A,bar,M]){
    extrude(root,letter,.119,[black,metal],0,0,.25,.054)
  }
  function setTime(t){root.rotation.y=.275*(1-Math.cos(2*pi*t/7))}
  function dispose(){
    const resources=new Set()
    root.traverse(o=>{if(o.isMesh){
      resources.add(o.geometry)
      for(const m of [o.material].flat())resources.add(m)
    }})
    resources.forEach(r=>r.dispose())
  }
  return {root,dispose,duration:7,setTime,view:[-.29,.207,1],rest:0,title:'Custom desktop cover',note:'Quarter-inch panel. Lettering shown as a surface study.'}
}
;
// Local X follows the tube from rear cap to driver.
builds['15']=T=>{
 const {mat,cyl,ball,box}=kit(T),root=new T.Group(),pair=new T.Group(),desktop=new T.Group()
 root.add(pair,desktop)
 const ivory=mat(0xe8e3d6,.07,.39),black=mat(0x191b21,.07,.42),metal=mat(0x939699,.69,.29)
 const cones=[]
 function cable(p,coords,r=.023){
  let path=new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)))
  p.add(new T.Mesh(new T.TubeGeometry(path,72,r,12),black))
 }
 const pc=builds['17'](T).root
 desktop.add(pc);pc.scale.setScalar(.222);pc.position.set(0,.01,-2.67)
 for(let s of [-1,1]){
  let speaker=new T.Group();pair.add(speaker)
  speaker.rotation.y=-Math.PI/2-s*.34
  speaker.position.set(s*2.05,.474,.37)
  function rim(x,r,t,m){
   let o=new T.Mesh(new T.TorusGeometry(r,t,8,42),m)
   speaker.add(o);o.position.x=x;o.rotation.y=Math.PI/2
  }
  const diffuser=mat(0xe0e1db,.03,.64,.92)
  diffuser.emissive.set(0x5345ff)
  let shell=cyl(speaker,.452,3.28,diffuser,0,0,0,'x',96)
  shell.castShadow=false
  cones.push(diffuser)
  for(let end of [-1]){
   cyl(speaker,.474,.45,ivory,end*1.83,0,0,'x',96)
   rim(end*1.61,.458,.014,ivory)
   rim(end*2.02,.466,.009,metal)
  }
  for(let i=0;i<2;i++)cable(speaker,[[-1.64,.08*i,0],[-.95,.14*i-.13,.12],[.1,.09-.3*i,-.11],[1.65,0,0]],.013)
  // Press-fit sleeve and the printed transition to an inclined driver face.
  cyl(speaker,.421,.19,ivory,1.54,0,0,'x',96)
  rim(1.64,.452,.017,ivory)
  const tilt=.36,driver=new T.Group()
  driver.rotation.z=tilt
  driver.position.set(2.11-2.05*Math.cos(tilt),.056-2.05*Math.sin(tilt),0)
  speaker.add(driver)
  const verts=[],indices=[]
  for(let k=0;k<=24;k++){
   const u=k/24, a=tilt*u, r=.467+.036*u
   for(let n=0;n<96;n++){
    const b=n*Math.PI/48, y=r*Math.cos(b)
    verts.push(1.634+.48*u-y*Math.sin(a),.056*u*u+y*Math.cos(a),r*Math.sin(b))
    if(k){
     const l=96*k+n,h=k*96+(n+1)%96
     indices.push(l-96,h-96,l,l,h-96,h)
    }
   }
  }
  const collar=new T.BufferGeometry()
  collar.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  collar.setIndex(indices);collar.computeVertexNormals()
  speaker.add(new T.Mesh(collar,ivory))
  cyl(driver,.508,.12,black,2.103,0,0,'x',96)
  rim(2.163,.45,.052,black)
  const shape=[[.01,2.074],[.14,2.061],[.38,2.17],[.406,2.17]].map(([r,x])=>new T.Vector2(r,x))
  const cone=new T.Mesh(new T.LatheGeometry(shape,96),mat(0x43434b,.28,.4))
  cone.material.side=T.DoubleSide;cone.rotation.z=-Math.PI/2;driver.add(cone)
  ball(driver,.147,black,2.054,0,0);rim(2.17,.402,.012,metal)
  cyl(speaker,.059,.18,black,-2.115,0,0,'x')
  const start=speaker.localToWorld(new T.Vector3(-2.194,0,0))
  cable(desktop,[start.toArray(),[s*2.89,.27,-2.1],[s*2.72,.03,-2.53],[s*2.25,.07,-3.15],[s*1.84,.42,-3.33],[s*1.45,.55,-3.29]])
  cyl(desktop,.065,.19,black,s*1.45,.55,-3.31,'z')
 }
 const model={root,subject:pair,duration:6,modes:['Stereo pair','AM desktop'],
  select(i){
   desktop.visible=!!i;model.subject=i?root:pair
   model.view=i?[.32,.47,1]:[.37,.77,1]
   model.tight=i?1:1.19
  },
  setTime(t){
   cones.forEach((m,i)=>{
    let p=.14+.7*Math.sin(Math.PI*t/6)**2*(.68+.32*Math.cos(4.8*t-.34*i))
    m.emissiveIntensity=p
    m.color.set(0xdadbd8).lerp(new T.Color(0x6765da),p*.91)
   })
  }}
 model.select(0);return model
}
;
// Self-watering mechanism · inspection only
builds['16']=function createModel(T){
  const {mat,cyl,box}=kit(T),root=new T.Group(),pi=Math.PI
  const printed=mat(0xe5b994,.015,.61),gold=mat(0xffcb12,.05,.36),gear=mat(0xffd6a6,.02,.52),steel=mat(0xb1b3b4,.8,.25),black=mat(0x242328),clear=mat(0xd3ecf1,.09,.22,.29)
  function part(p,g,m,x,y,z){let o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
  function wire(points,r,m){
    return part(root,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),75,r,10,false),m,0,0,0)
  }
  function plate(p,s,h,m,x,y,z,b=.015){
    let o=part(p,new T.ExtrudeGeometry(s,{depth:h-2*b,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:30}),m,x,y+b,z)
    o.rotation.x=-pi/2;return o
  }
  function cap(x,y,z){
    cyl(root,.107,.032,steel,x,y,z)
    const head=part(root,new T.SphereGeometry(.105,32,14,0,2*pi,0,pi/2),steel,x,y+.013,z)
    head.scale.y=.5
    cyl(root,.04,.009,black,x,y+.065,z,'y',6)
  }
  const body=new T.Shape()
  for(let i=0;i<240;i++){
    let a=i*pi/120, b=(a+pi/8)%(pi/4)-pi/8
    const r=1.31+.195*Math.exp(-Math.pow(b/.119,2))
    body[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
  }
  body.closePath()
  const group=(p=root)=>{let g=new T.Group();p.add(g);return g}
  const cover=group(),chamber=group(),drive=group(),rim=group(),lines=group()
  plate(cover,body,.105,printed,0,0,0)
  const wall=body.clone(),hole=new T.Path()
  hole.absarc(0,0,1.126,0,2*pi,true);wall.holes.push(hole)
  const fullWall=plate(rim,wall,.952,printed,0,.098,0,.012)
  // Open the port end of the section to keep the hose visible to the fittings.
  const cut=new T.Shape(),start=-pi/2+.42,end=1.5*pi-.42
  for(let i=0;i<=220;i++){
   const a=start+(end-start)*i/220,b=(a+pi/8)%(pi/4)-pi/8
   const r=1.31+.195*Math.exp(-Math.pow(b/.119,2))
   cut[i?'lineTo':'moveTo'](r*Math.cos(a),-r*Math.sin(a))
  }
  for(let i=220;i>=0;i--){
   const a=start+(end-start)*i/220
   cut.lineTo(1.126*Math.cos(a),-1.126*Math.sin(a))
  }
  cut.closePath()
  const slicedWall=plate(rim,cut,.952,printed,0,.098,0,.012)
  const carrier=group(chamber),deep=mat(0x38414a,.24,.32),accent=mat(0xc04a33,.05,.41)
  const star=new T.Shape()
  for(let i=0;i<180;i++){
   const a=i*pi/90,r=.737+.135*Math.cos(3*(a-pi/2))
   star[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
  }
  star.closePath()
  plate(carrier,star,.103,deep,0,.527,0)
  const count=3, phase=pi/2
  carrier.name="Three-bearing rotor"
  for(let i=0;i<count;i++){
   const a=2*pi*i/count+phase,x=.769*Math.cos(a),z=-.769*Math.sin(a)
   for(const [r,h,y,m] of [[.219,.31,.37,steel],[.17,.024,.212,black],[.142,.036,.208,steel],[.067,.055,.205,deep],[.048,.067,.205,steel]])
    cyl(carrier,r,h,m,x,y,z)
   cyl(carrier,.064,.24,steel,x,.54,z)
  }
  cyl(carrier,.34,.31,steel,0,.37,0)
  cyl(carrier,.24,.055,deep,0,.21,0)
  cyl(carrier,.115,.071,steel,0,.21,0,'y',6)
  // Flexible tube between the rollers and the fixed circular wall.
  // Both fittings point along -X under the middle motor. Author the
  // symmetrical throat in local -Z and rotate its entire fixed path together.
  const throat=group(chamber)
  throat.rotation.y=lines.rotation.y=rim.rotation.y=pi/2
  const path=[[-.205,.37,-1.54],[-.205,.37,-1.26],[-.246,.37,-1.137],[-.354,.37,-1.01]]
  for(let i=0;i<=100;i++){
   const a=-1.09+i*(pi+2.18)/100
   path.push([-1.025*Math.cos(a),.37,1.025*Math.sin(a)])
  }
  path.push([.354,.37,-1.01],[.246,.37,-1.137],[.205,.37,-1.26],[.205,.37,-1.54])
  const tube=part(throat,new T.TubeGeometry(new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v))),160,.094,20),accent,0,0,0)
  const original=tube.geometry.attributes.position.array.slice()
  function pinch(angle){
   const pos=tube.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const x=original[3*i],z=original[3*i+2],r=Math.hypot(x,z)
    const a=Math.atan2(-z,x)+throat.rotation.y-angle-phase
    // Fold onto the nearest real bearing, then intersect its circular rim.
    const delta=a-Math.round(a*count/(2*pi))*2*pi/count
    const across=.769*Math.sin(delta)
    const contact=.769*Math.cos(delta)+Math.sqrt(Math.max(0,.219**2-across**2))
    const squeeze=Math.max(0,contact-.931)/(.988-.931)
    const k=Math.max(contact+.0005,r+squeeze*Math.max(0,1.119-r)*.31)/r
    pos.setXYZ(i,x*k,original[3*i+1],z*k)
   }
   pos.needsUpdate=true
   tube.geometry.computeVertexNormals()
  }
  function cog(p,n,r,x,z){
   const g=group(p);g.position.set(x,0,z)
   let shape=new T.Shape()
   for(let i=0;i<n;i++)for(const [k,d] of [[0,-.028],[.2,-.028],[.36,.024],[.66,.024],[.8,-.028]]){
    const a=(i+k)*2*pi/n
    shape[i||k?'lineTo':'moveTo']((r+d)*Math.cos(a),(r+d)*Math.sin(a))
   }
   shape.closePath();plate(g,shape,.19,n===20?steel:gear,0,.702,0,.003)
   cyl(g,.097,.04,steel,0,.694,0,'y',6)
   return g
  }
  const backing=group()
  plate(backing,body,.12,printed,0,.914,0)
  const large=cog(drive,80,.904,0,0),small=cog(drive,20,.226,-.799,-.799)
  for(let i=0;i<3;i++){
   const a=2*pi*i/3
   cyl(large,.091,.025,steel,.681*Math.sin(a),.69,-.681*Math.cos(a))
   cyl(large,.044,.032,black,.681*Math.sin(a),.689,-.681*Math.cos(a),'y',6)
  }
  cyl(drive,.18,.19,steel,0,.635,0)
  // Local -Z runs toward the motor end (-X in the assembly).
  // The cut follows the passage axes, leaving the fitting seats in view.
  const holder=group(lines),uncut=group(lines),external=group(lines),collars=group(lines)
  holder.name='Port block'; external.name='Removable tubing'
  function slab(parent,s,start,end,m){
    const geo=new T.ExtrudeGeometry(s,{depth:end-start,bevelEnabled:false,curveSegments:32})
    return part(parent,geo,m,0,0,-end)
  }
  function tunnels(start,end,r){
    const face=new T.Shape()
    face.moveTo(-.69,0)
    for(const x of [-.205,.205]){
      face.lineTo(x-r,0)
      face.absarc(x,0,r,pi,0,true)
    }
    face.lineTo(.69,0);face.lineTo(.69,.23)
    face.quadraticCurveTo(.69,.29,.63,.29);face.lineTo(-.63,.29)
    face.quadraticCurveTo(-.69,.29,-.69,.23);face.closePath()
    const upper=slab(holder,face,start,end,printed)
    upper.position.y=.37
    const lower=upper.clone();lower.rotation.z=pi;uncut.add(lower)
  }
  // Recess for each shoulder, followed by a transverse slot for the keeper.
  tunnels(1.31,1.85,.106)
  tunnels(1.85,2.19,.155)
  tunnels(2.19,2.31,.184)
  tunnels(2.31,2.39,.121)
  tunnels(2.39,2.54,.155)
  tunnels(2.54,2.74,.161)
  const clip=new T.Shape()
  clip.moveTo(-.485,.454)
  for(const x of [-.205,.205]){
    clip.lineTo(x-.119,.454);clip.lineTo(x-.119,.37)
    clip.absarc(x,.37,.119,pi,2*pi,false);clip.lineTo(x+.119,.454)
  }
  clip.lineTo(.485,.454);clip.lineTo(.485,.092)
  clip.quadraticCurveTo(.485,.054,.445,.054);clip.lineTo(-.445,.054)
  clip.quadraticCurveTo(-.485,.054,-.485,.092);clip.closePath()
  slab(lines,clip,2.321,2.379,deep).name='Retaining clip'
  // Complete the block around the transverse slot.
  for(let s of [-1,1])box(lines,.20,.58,.08,printed,s*.59,.37,-2.35)
  box(holder,.98,.2,.08,printed,0,.56,-2.35)
  const hoseMat=mat(0x9bafb1,.08,.33,.76)
  for(const x of [-.205,.205]){
    cyl(lines,.094,.39,accent,x,.37,-1.69,'z')
    // Revolved annular sections keep a real opening when the tube is out.
    function sleeve(p,a,b,r,m){
      const profile=[[.08,a],[r-.008,a],[r,a+.008],[r,b-.008],[r-.008,b],[.08,b],[.08,a]]
      const g=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),64)
      part(p,g,m,x,.37,0).rotation.x=-pi/2
    }
    sleeve(lines,1.86,2.19,.15,steel)
    sleeve(lines,2.19,2.31,.18,steel)
    sleeve(lines,2.31,2.39,.109,steel)
    sleeve(lines,2.39,2.68,.149,steel)
    sleeve(lines,2.68,2.76,.154,black)
    sleeve(collars,2.76,2.85,.121,steel)
    sleeve(collars,2.85,2.9,.154,deep)
    cyl(external,.075,.95,hoseMat,x,.37,-3.09,'z')
  }
  lines.name="Middle motor ports"
  external.name="Removable tubing"
  function line(coords){
   part(external,new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v))),52,.075,16),hoseMat,0,0,0)
  }
  line([[-.205,.37,-3.56],[-.28,.37,-3.69],[-.68,.37,-3.88],[-1.66,.37,-3.8]])
  const valve=group(external);valve.position.set(.205,.37,-3.76)
  cyl(valve,.137,.398,whitePlastic(),0,0,0,'z')
  for(let s of [-1,1])cyl(valve,.112,.067,steel,0,0,s*.18,'z')
  cyl(valve,.141,.052,deep,0,0,.04,'z')
  line([[.205,.37,-3.96],[.35,.37,-4.23],[.77,.37,-4.35],[1.16,.37,-4.35]])
  cyl(external,.11,.25,deep,1.28,.37,-4.35,'x')
  cyl(external,.069,.136,steel,1.46,.37,-4.35,'x')
  function whitePlastic(){return mat(0xe7e5d9)}
  cyl(root,1.075,.012,gear,0,1.04,0)
  const lid=plate(root,body,.125,clear,0,1.052,0)
  lid.renderOrder=1
  for(let i=0;i<8;i++){
    let x=1.361*Math.cos(i*pi/4),z=1.361*Math.sin(i*pi/4)
    cyl(root,.051,.17,steel,x,1.109,z);cap(x,1.184,z)
  }
  cyl(root,.428,.15,clear,0,1.203,0)
  cyl(root,.379,.088,steel,0,1.256,0)
  cyl(root,.338,.04,printed,0,1.286,0)
  cyl(root,.185,.008,mat(0x966649),0,1.307,0,'y',6)
  // Open motor cradle
  let s=new T.Shape()
  s.moveTo(-.94,1.05);s.lineTo(-1.87,1.78);s.lineTo(-2.78,1.62);s.lineTo(-2.72,-1.62);s.lineTo(-1.87,-1.78);s.lineTo(-.94,-1.05);s.closePath()
  const cradle=group()
  plate(cradle,s,.27,printed,0,.655,0,.045)

  function spur(x,z,i){
    const shaft=new T.Group();shaft.name='Shaft '+(i+1);shaft.position.set(x,0,z);root.add(shaft)
    const s=new T.Shape()
    for(let tooth=0;tooth<32;tooth++)for(let [offset,r] of [[0,.616],[.19,.616],[.36,.702],[.72,.702],[.89,.616]]){
      let a=(tooth+offset+(i===1?0:(i===0?.21:.79)))*pi/16
      s[tooth||offset?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))
    }
    s.closePath();plate(shaft,s,.205,gear,0,1.602,0,.005)
    cyl(shaft,.077,.43,clear,0,1.63,0)
    cyl(shaft,.038,.02,steel,0,1.832,0)
    const motor=new T.Group();shaft.add(motor)
    motor.rotation.y=(i-1)*.64
    box(motor,1.07,.582,.556,gold,-.272,1.224,0,.067)
    box(motor,.55,.52,.49,steel,-1.072,1.224,0,.114)
    box(motor,.133,.47,.46,black,-1.353,1.224,0,.083)
    cyl(motor,.11,.14,steel,0,1.54,0)
    const u=Math.cos(motor.rotation.y),v=Math.sin(motor.rotation.y)
    for(const d of [-1,1]){
      const X=x-u*1.406,Z=z+v*1.406
      wire([[X,1.23+d*.113,Z],[X-.31,1.15+d*.155,Z],[X-.70,1.08+d*.25,Z*.82],[X-.82,.79,Z*.67+d*.18],[X-.67,.48,Z*.60+d*.18]],.022,d===1?mat(0xdf2221):black)
    }
  }
  spur(-2.16,-1.19,0);spur(-1.565,0,1);spur(-2.16,1.19,2)
  for(let d of [-1,1])cap(-1.62,.948,d*1.38)
  const originalChildren=root.children.slice()
  let mode=0
  function setTime(t){
    const u=Math.max(0,Math.min(1,(t-.65)/5.5))
    const angle=2*pi*(u-Math.sin(2*pi*u)/(2*pi))
    carrier.rotation.y=large.rotation.y=angle
    small.rotation.y=-4*angle+pi/20
    pinch(angle)
    root.rotation.x=mode?pi:0
    const ease=x=>.5-.5*Math.cos(pi*Math.min(1,Math.max(0,x)))
    const stroke=(a,b,c,d)=>ease((t-a)/(b-a))-ease((t-c)/(d-c))
    collars.position.z=mode===3?.063*stroke(.45,1,2.5,3.2):0
    external.position.z=mode===3?-.91*stroke(1.1,2.45,4.4,6.1):0
  }
  function dispose(){
    const resources=new Set()
    root.traverse(o=>{if(o.isMesh){
      resources.add(o.geometry)
      for(const m of [o.material].flat())resources.add(m)
    }})
    resources.forEach(r=>r.dispose())
  }
  const model={root,dispose,duration:7,setTime,modes:['Assembly','Rollers','Gear drive','Fittings'],
   select(i){
    for(const o of originalChildren)o.visible=true
    mode=i;fullWall.visible=!i;slicedWall.visible=i===1;backing.visible=i===2;cradle.visible=i!==2
    cover.visible=!i;chamber.visible=i!==2;rim.visible=i!==2
    lines.visible=i!==2
    uncut.visible=i===0
    if(i===3)for(const o of originalChildren)o.visible=o===lines
    model.subject=i===3?lines:root
    model.view=i===3?[-.38,1,.79]:i?[0,1,.21]:[-1.08,.72,1]
    model.tight=i===3?1.08:i?1.22:1.14
   }}
  model.select(0)
  return model
}
;
// X is travel, +Z is the cable side. Dimensions are visual estimates.
builds['19']=T=>{
 const {box,cyl,mat}=kit(T),root=new T.Group()
 function group(p,x=0,y=0,z=0){
  const g=new T.Group();p.add(g);g.position.set(x,y,z);return g
 }
 const alu=mat(0xb4bdc4,.78,.31),steel=mat(0xdce2e6,.84,.22),ink=mat(0x27292d,.1,.42)
 const slot=mat(0x30353c,.45,.36),printed=mat(0x536574,.14,.43),brass=mat(0xb38643,.68,.32)
 function shaft(p,r,len,m,x,y,z=0){return cyl(p,r,len,m,x,y,z,'x')}
 // Paired slotted aluminum profiles
 for(const z of [-.23,.23]){
  box(root,8.6,.46,.45,alu,.25,.23,z,.022)
  box(root,8.61,.078,.46,slot,.25,.23,z,.005)
  box(root,8.61,.47,.081,slot,.25,.23,z,.004)
  for(const x of [-4.06,4.56])shaft(root,.069,.016,ink,x,.23,z)
 }
 for(const x of [-3.04,3.36]){
  box(root,.55,.105,.94,printed,x,.51,0,.034)
  box(root,.224,1.17,.83,printed,x,1.09,0,.082)
  for(let y of [.827,1.368]){
   shaft(root,.184,.258,slot,x,y)
   shaft(root,.144,.274,alu,x,y)
  }
  for(let z of [-.295,.295])cyl(root,.049,.023,steel,x,1.675,z)
 }
 const motor=group(root,-3.58,.827)
 box(motor,.755,.788,.788,ink,0,0,0,.077)
 for(const x of [-.38,.38])box(motor,.1,.803,.803,alu,x,0,0,.045)
 for(let y of [-.302,.302])for(let z of [-.302,.302]){
  shaft(motor,.042,.024,slot,-.438,y,z)
  shaft(motor,.019,.028,ink,-.439,y,z)
 }
 shaft(motor,.108,.027,slot,-.44,0)
 shaft(root,.132,6.75,steel,.16,1.368)
 const screw=group(root,0,.827)
 shaft(screw,.073,6.12,slot,.39,0)
 shaft(screw,.146,.51,alu,-2.679,0)
 for(let i=0;i<6;i++)shaft(screw,.148,.015,slot,-2.82+.053*i,0)
 const pitch=.135,points=[]
 for(let i=0;i<=1024;i++){
  const a=i*Math.PI/12
  points.push(new T.Vector3(-2.42+pitch*i/24,.079*Math.cos(a),.079*Math.sin(a)))
 }
 screw.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),1024,.018,8),steel))
 const carriage=group(root)
 box(carriage,1.28,1.11,.778,printed,0,1.129,0,.084)
 for(let side of [-1,1]){
  shaft(carriage,.197,.055,ink,.642*side,1.368)
  shaft(carriage,.217,.06,brass,.644*side,.827)
  for(let z of [-.153,.153])shaft(carriage,.034,.07,steel,.645*side,.827,z)
 }
 box(carriage,.71,.18,.654,printed,.086,1.598,.644,.055)
 box(carriage,.68,.104,.68,printed,-.145,1.731,-.04,.04)
 for(let x of [-.41,.12])for(let z of [-.3,.22])cyl(carriage,.042,.029,steel,x,1.8,z)
 cyl(carriage,.293,.64,printed,-.145,2.094,-.04)
 cyl(carriage,.302,.046,slot,-.145,2.402,-.04)
 cyl(carriage,.275,.039,printed,-.145,2.437,-.04)
 cyl(carriage,.104,.012,ink,-.145,2.459,-.04)
 const cable=new T.CatmullRomCurve3([[0,1.16,.37],[0,1.09,.64],[-.09,1.23,.787],[-.09,1.404,.787]].map(v=>new T.Vector3(...v)))
 carriage.add(new T.Mesh(new T.TubeGeometry(cable,32,.045,16),mat(0xa2271b)))
 const fixed=-3.75,r=.585,low=.23,high=low+2*r,turn=2.16
 for(const [p,x,y] of [[root,fixed,low],[carriage,0,high]]){
  box(p,.4,.2,.34,alu,x,y,.784,.022)
  box(p,.163,.21,.35,slot,x-.079,y,.784,.02)
 }
 box(root,.25,.14,.36,alu,fixed,low,.55,.022)
 // S-shaped travel profile. Equal arc-length samples keep the link count fixed.
 const length=2*turn-fixed+Math.PI*r,count=37,step=length/count
 const links=Array.from({length:count},()=>{
  const link=group(root)
  box(link,step*.95,.19,.28,ink,0,0,0,.018)
  for(let z of [-.149,.149]){
   box(link,step*.94,.21,.038,ink,0,0,z,.016)
   cyl(link,.094,.044,ink,step*.39,0,z,'z',24)
   cyl(link,.053,.05,slot,step*.39,0,z,'z',24)
  }
  return link
 })
 const laser=mat(0xed233d)
 laser.emissive.set(0xff1228);laser.emissiveIntensity=2
 cyl(carriage,.092,.016,laser,-.145,2.47,-.04)
 function move({carriage,screw,links},x){
  carriage.position.x=x;screw.rotation.x=-2*Math.PI*x/pitch
  const bend=turn+x/2
  links.forEach((link,i)=>{
   const d=(i+.5)*step-(bend-fixed),a=Math.min(Math.PI,Math.max(0,d/r))
   link.position.set(bend+r*Math.sin(a)+Math.min(0,d)-Math.max(0,d-Math.PI*r),low+r*(1-Math.cos(a)),.784)
   link.rotation.z=a
  })
 }
 // Instance the same rail assembly in four orientations. The fan plane
 // follows the aperture, and its endpoints meet the adjacent projections.
 const sceneRoot=new T.Group(),rig=group(sceneRoot)
 sceneRoot.add(root)
 const bed=mat(0x657379,.06,.63)
 box(rig,18,.18,16,bed,0,-.09,0,.08)
 const units=[]
 const height=10.4,offset=5.81
 for(let i=0;i<4;i++){
  const station=group(rig);station.rotation.y=i*Math.PI/2
  const unit=root.clone()
  station.add(unit);unit.rotation.x=Math.PI;unit.position.set(offset,height,-.04)
  const copy=o=>unit.children[root.children.indexOf(o)]
  const beam=group(station)
  const projected=new T.MeshBasicMaterial({color:0xff2637,toneMapped:false})
  const core=box(beam,.074,.009,2,projected,0,.019,0)
  const aura=[]
  for(let k=1;k<=4;k++){
   const m=new T.MeshBasicMaterial({color:0xff1729,transparent:true,opacity:.22/k,depthWrite:false,toneMapped:false})
   aura.push(box(beam,.083+k*k*.03,.005,2,m,0,.012,0))
  }
  const fan=new T.BufferGeometry()
  fan.setAttribute('position',new T.Float32BufferAttribute([0,height-2.478,0,0,.022,-1,0,.022,1],3))
  const sheet=new T.Mesh(fan,new T.MeshBasicMaterial({side:T.DoubleSide,color:0xff3445,transparent:true,opacity:.096,depthWrite:false,toneMapped:false}))
  beam.add(sheet)
  const chain=links.map(copy)
  const drive=copy(screw),head=copy(carriage)
  // Share repeated links across the moving chain in the wide view.
  const pieces=chain[0].children.map((part,j)=>{
   const geometry=[0,1,4].includes(j)?new T.BoxGeometry(...['width','height','depth'].map(k=>part.geometry.parameters[k])):part.geometry
   const batch=new T.InstancedMesh(geometry,part.material,chain.length)
   batch.frustumCulled=false;unit.add(batch);part.updateMatrix()
   return {batch,local:part.matrix.clone()}
  })
  for(const link of chain)unit.remove(link)
  units.push({carriage:head,screw:drive,links:chain,beam,pieces})
 }
 let single=false
 function setTime(t){
  const ease=x=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,x)))
  if(single){
   move({carriage,screw,links},-.98+2.08*(ease((t-.5)/3)-ease((t-4.45)/3)))
   return
  }
  const u=ease((t-.6)/2.5)-ease((t-5)/2.5)
  const half=[6.32-1.75*u,4.37+1.1*u]
  units.forEach((unit,i)=>{
   const reach=half[i%2]
   move(unit,reach-offset+.145)
   const matrix=new T.Matrix4()
   unit.links.forEach((link,j)=>{
    link.updateMatrix()
    for(const {batch,local} of unit.pieces)batch.setMatrixAt(j,matrix.multiplyMatrices(link.matrix,local))
   })
   for(const {batch} of unit.pieces)batch.instanceMatrix.needsUpdate=true
   unit.beam.position.x=reach
   unit.beam.scale.z=half[1-i%2]
  })
 }
 const model={root:sceneRoot,setTime,duration:8,modes:['Glue guide','Single module'],
  select(i){
   single=!!i;root.visible=single;rig.visible=!single
   model.subject=single?root:rig
   model.view=single?[-.84,.67,1]:[-.53,.91,1]
   model.tight=single?1.52:1.07
  }}
 model.select(0);setTime(0)
 return model
}
