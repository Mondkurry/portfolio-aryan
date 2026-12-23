// Local inspection view.
function mountScene(T, host, isStatic, autoPlay, tour) {
    const stage = host.querySelector(".stage");
    const surface = host.querySelector(".surface");
    const dialog = host.querySelector("dialog");
    const motion = host.querySelector(".motion");
    const buttons = Array.from(host.querySelectorAll("[data-project]"));
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) {
        stage.hidden = true;
        return () => { stage.hidden = false; };
    }
    const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
    canvas.setAttribute("aria-hidden", "true");
    surface.append(canvas);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(28, 2, .1, 100);
    // Linear radiance map. The white cards are several stops above the
    // background so rough metal reflects a light source, not a grey sky.
    const data = new Uint16Array(512 * 256 * 4);
    for (let y = 0; y < 256; y++)
        for (let x = 0; x < 512; x++) {
            const u = x / 512, v = y / 256;
            const card = (a, b, w, h) => Math.exp(-(((u - a) / w) ** 8 + ((v - b) / h) ** 8));
            const floor = .42 * T.MathUtils.smoothstep(1 - v, .49, .74);
            const keyCard = card(.84, .69, .067, .084) * 6;
            const strip = card(.14, .61, .026, .13) * 5.2;
            const top = card(.55, .83, .23, .068) * 2.4;
            const front = card(.655, .56, .015, .12) * 2.1;
            for (let c = 0; c < 3; c++) {
                const light = .023 + floor + top + front + keyCard * [1, .955, .88][c] + strip * [.78, .87, 1][c];
                data[4 * (y * 512 + x) + c] = T.DataUtils.toHalfFloat(light);
            }
            data[4 * (y * 512 + x) + 3] = T.DataUtils.toHalfFloat(1);
        }
    const room = new T.DataTexture(data, 512, 256, T.RGBAFormat, T.HalfFloatType);
    room.mapping = T.EquirectangularReflectionMapping;
    room.needsUpdate = true;
    const grain = new Uint8Array(512 * 512);
    let seed = 37;
    for (let i = 0; i < grain.length; i++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        grain[i] = seed >>> 24;
    }
    const textureGrain = new T.DataTexture(grain, 512, 512, T.RedFormat);
    textureGrain.wrapS = textureGrain.wrapT = T.RepeatWrapping;
    textureGrain.generateMipmaps = true;
    textureGrain.minFilter = T.LinearMipmapLinearFilter;
    textureGrain.magFilter = T.LinearFilter;
    textureGrain.needsUpdate = true;
    scene.environment = room;
    scene.environmentIntensity = 1.05;
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const keyLight = new T.DirectionalLight(0xfff3e2, 2.65);
    keyLight.position.set(-5, 9, 4);
    keyLight.castShadow = true;
    Object.assign(keyLight.shadow.camera, { left: -7.6, right: 7.6, top: 7.6, bottom: -7.6, near: .1, far: 34 });
    keyLight.shadow.camera.updateProjectionMatrix();
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.normalBias = .005;
    keyLight.shadow.bias = -.00023;
    const rim = new T.DirectionalLight(0xf0f7ff, 1.25);
    rim.position.set(5, 3, -6);
    const fill = new T.DirectionalLight(0xd2e4ff, .58);
    fill.position.set(5, 2, 4);
    scene.add(keyLight, rim, fill);
    const floor = new T.Mesh(new T.PlaneGeometry(64, 64), new T.ShadowMaterial({ opacity: .118, color: 0x38302a, toneMapped: false }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -.006;
    floor.receiveShadow = true;
    // Soften only the floor. Keep the normal shadow filter on small hardware.
    floor.material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace("1.0 - getShadowMask()", "studioShadow()")
            .replace("void main()", `
          float studioShadow(){
            #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
              vec3 p=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
              if(min(p.x,p.y)<0. || max(p.x,p.y)>1. || p.z>1.) return 0.;
              float a=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
              vec2 axis=vec2(cos(a),sin(a));
              float amount=0.;
              for(int i=0;i<20;i++){
                vec2 uv=p.xy+.013*axis*sqrt((float(i)+.5)/20.);
                amount+=1.-texture2DCompare(directionalShadowMap[0],uv,p.z-.0003);
                axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
              }
              return amount/20.;
            #else
              return 0.;
            #endif
          }
          void main()`);
    };
    scene.add(floor);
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
            const steps = r > .075 ? 14 : r > .03 ? 8 : r > .015 ? 5 : 3;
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
            const sections = r > .2 ? 144 : r > .08 ? 80 : 48;
            const points = [new T.Vector2(0, -h * .5)];
            const steps = r > .2 ? 10 : 4;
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
    function sphere(p, r, c, x, y, z) { return part(p, new T.SphereGeometry(r, 88, 56), c, x, y, z); }
    function tube(p, points, r, c) {
        const curve = new T.CatmullRomCurve3(points.map(a => new T.Vector3(a[0], a[1], a[2])));
        return part(p, new T.TubeGeometry(curve, 64, r, 20), c);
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
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let mobile = false, visible = true;
    let paused = !autoPlay || reduced.matches, time = 0, last = 0, frame = 0;
    const clamp = (x) => T.MathUtils.clamp(x, 0, 1);
    const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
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
    box(port,2.84,.082,.105,alloy,0,1.254,-.064)
    box(port,2.84,.104,.106,red,0,-1.232,-.064)
    box(port,2.77,2.065,.076,0xe2e3e0,0,-2.312,-.1)
    box(port,1.89,.654,.054,0x353a42,0,-2.597,-.047)
    box(port,1.89,.063,.083,red,0,-2.938,-.043)
    const goalMaterials=[]
    port.traverse(m=>{
      if(!m.isMesh)return
      m.material=m.material.clone()
      m.castShadow=false
      goalMaterials.push(m.material)
    })
    function showPort(strength){
      port.visible=strength>.001
      for(const mat of goalMaterials){
        mat.opacity=strength
        if(mat.transparent!==(strength<1)){
          mat.transparent=strength<1
          mat.needsUpdate=true
        }
      }
    }
    function pose(t){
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
        renderer.render(scene, camera);
    }
    if(host.hasAttribute('data-editorial')){
      // Two short passages, with the model at rest between them. No orbit UI.
      let elapsed=0,inside=false,timer=0
      function paint(){
        time=elapsed<1.95?.58+elapsed:elapsed<6.95?2.53:Math.min(6.92,2.53+elapsed-6.95)
        if(reduced.matches)time=2.53
        const wide=smooth((time-3.04)/.87)*(1-smooth((time-5.47)/1.45))
        showPort(smooth((wide-.52)/.48))
        field.rotation.y=-.86
        const pickup=1-smooth((time-1.5)/.85)+smooth((time-6.38)/.52)
        const focus=new T.Vector3(.04+.64*wide-.32*pickup,1.02+.96*wide,.24-.72*wide)
        camera.position.set(focus.x,focus.y+3.05,focus.z+7.4)
        camera.lookAt(focus)
        camera.fov=2*Math.atan((2.01+1.36*wide+.12*pickup)/8)*180/Math.PI
        camera.updateProjectionMatrix()
        pose(time)
      }
      function advance(now){
        if(last)elapsed+=Math.min(.08,(now-last)/1000)
        last=now
        paint()
        if(elapsed>=11.34)return
        if(elapsed>=1.95&&elapsed<6.95){
          timer=setTimeout(()=>{elapsed=6.95;last=0;frame=requestAnimationFrame(advance)},5000)
        }else frame=requestAnimationFrame(advance)
      }
      function refresh(){
        cancelAnimationFrame(frame);clearTimeout(timer);last=0
        if(inside&&!document.hidden){
          paint()
          if(!reduced.matches&&elapsed<11.34)timer=setTimeout(()=>{frame=requestAnimationFrame(advance)},900)
        }
      }
      new ResizeObserver(()=>{
        const w=surface.clientWidth,h=surface.clientHeight
        if(!w||!h)return
        renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)))
        renderer.setSize(w,h,false);camera.aspect=w/h;paint()
      }).observe(surface)
      new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;refresh()},{threshold:.15}).observe(surface)
      document.addEventListener('visibilitychange',refresh)
      reduced.onchange=refresh
      return
    }
    const slider=host.querySelector('input')
    let yaw=-.93,tilt=.405,drag=null,inspect=false
    function render(){
      field.rotation.y=yaw
      // Give both shots room to clear the hood before leaving the frame.
      const wide=smooth((time-2.95)/.93)*(1-smooth((time-5.57)/1.35))
      const close=inspect?smooth((time-3.14)/.4)*(1-smooth((time-3.96)/.3)):0
      const reveal=wide*(1-close)
      showPort(smooth((reveal-.63)/.37))
      const y=T.MathUtils.lerp(.97+1.06*wide,1.73,close)
      const cx=-.166*Math.sin(yaw)*close+reveal*(-1.01*Math.sin(yaw)-.14*Math.cos(yaw))
      const cz=T.MathUtils.lerp(.25,-.166*Math.cos(yaw),close)-reveal*(1.01*Math.cos(yaw)-.14*Math.sin(yaw))
      const focus=new T.Vector3(cx,y,cz)
      const distance=8
      camera.position.set(cx,y+distance*Math.sin(tilt),cz+distance*Math.cos(tilt))
      camera.lookAt(focus)
      camera.fov=2*Math.atan(T.MathUtils.lerp(Math.max(1.73+1.54*wide,(2.37+1.52*wide)/camera.aspect),Math.max(.713,.833/camera.aspect),close)/distance)*180/Math.PI
      camera.updateProjectionMatrix()
      slider.value=time
      pose(time)
    }
    function tick(ms){
      const rate=inspect&&time>3.48&&time<4.26?.16:1
      if(last)time=(time+rate*Math.min(.08,(ms-last)/1000))%7.6
      last=ms
      render()
      frame=requestAnimationFrame(tick)
    }
    function play(active){
      paused=!active
      cancelAnimationFrame(frame)
      last=0
      motion.textContent=active?'Pause':'Play'
      if(active)frame=requestAnimationFrame(tick)
    }
    function seek(t){play(false);time=t;render()}
    motion.onclick=()=>play(paused)
    slider.oninput=()=>seek(+slider.value)
    host.querySelectorAll('[data-t]').forEach(el=>el.onclick=()=>{
      inspect=el.dataset.view==='side'
      if(inspect){yaw=-Math.PI/2-.18;tilt=.085}
      else if(el.dataset.view==='front'){yaw=-.93;tilt=.405}
      seek(+el.dataset.t)
    })
    reduced.onchange=()=>play(false)
    document.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
    const photo=host.querySelector('#photo')
    photo.onclick=()=>{play(false);dialog.showModal()}
    canvas.removeAttribute('aria-hidden')
    canvas.tabIndex=0
    canvas.setAttribute('aria-label','FRC 840. Arrow keys rotate, Enter opens the photo.')
    canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,tilt]}
    canvas.onpointermove=e=>{
      if(!drag)return
      yaw=drag[2]+(e.clientX-drag[0])*.009
      tilt=T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*.008,.05,1.27)
      render()
    }
    canvas.onpointerup=e=>{if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5)photo.click();drag=null}
    canvas.onpointercancel=()=>drag=null
    canvas.onkeydown=e=>{
      if(e.key==='Enter')return photo.click()
      if(e.key==='Home'){inspect=false;yaw=-.93;tilt=.405}
      else if(e.key==='ArrowLeft')yaw-=.14
      else if(e.key==='ArrowRight')yaw+=.14
      else if(e.key==='ArrowUp')tilt=Math.min(1.27,tilt+.12)
      else if(e.key==='ArrowDown')tilt=Math.max(.05,tilt-.12)
      else return
      e.preventDefault();render()
    }
    new ResizeObserver(()=>{
      const w=surface.clientWidth,h=surface.clientHeight
      renderer.setPixelRatio(Math.min(2,Math.sqrt(3400000/(w*h))))
      renderer.setSize(w,h,false);camera.aspect=w/h;render()
    }).observe(surface)
    time=reduced.matches?2.53:0
    play(!reduced.matches)
}
if(typeof THREE!=='undefined')mountScene(THREE,document.querySelector('main'),false,false,false)
