// REALOP geometry from the portfolio baseline, adapted to the isolated viewer.
window.buildModel=T=>{
 const root=new T.Group(),{mat,box,cyl:disc}=kit(T),sides=[-1,1]
 function group(parent){const g=new T.Group();parent.add(g);return g}
 const project=()=>root
 const studioMaterial=c=>mat(c,.51,.36)
 function tube(p,points,r,c){
  const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)))
  p.add(new T.Mesh(new T.TubeGeometry(path,36,r,12),mat(c)))
 }
    const black = 0x25292f, gray = 0x505964, silver = 0xc9d1d6, white = 0xf6f5f0, gold = 0xdba04b, blue = 0x416483, guide = 0x87939c, red = 0xd4182b, yellow = 0xffd117;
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
 one.position.set(-.86,.17,.06);two.position.set(.81,0,0)
 return {root,view:[.07,.39,1],duration:8,setTime(t){
  const drift=(delay)=>Math.sin(Math.PI*Math.min(1,Math.max(0,(t-delay)/5.6)))**2
  one.rotation.set(.08,-.47+.68*drift(2),.16)
  two.rotation.set(.09,.53-.85*drift(0),-.17)
 }}
}
