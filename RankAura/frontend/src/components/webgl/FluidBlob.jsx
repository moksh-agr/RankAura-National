import { useRef, useMemo, forwardRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uExplode;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  
  // Random function for shattering
  float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898,78.233))) * 43758.5453123);
  }

  // 3D Simplex noise
  vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
  vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}

  float snoise(vec3 v){ 
    const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy) );
    vec3 x0 = v - i + dot(i, C.xxx) ;
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min( g.xyz, l.zxy );
    vec3 i2 = max( g.xyz, l.zxy );
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod(i, 289.0 ); 
    vec4 p = permute( permute( permute( 
              i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
            + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
    float n_ = 0.142857142857;
    vec3  ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_ );
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4( x.xy, y.xy );
    vec4 b1 = vec4( x.zw, y.zw );
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
    vec3 p0 = vec3(a0.xy,h.x);
    vec3 p1 = vec3(a0.zw,h.y);
    vec3 p2 = vec3(a1.xy,h.z);
    vec3 p3 = vec3(a1.zw,h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
  }

  void main() {
    vUv = uv;
    vNormal = normal;
    
    // Displacement logic based on noise and mouse
    float noise = snoise(vec3(position.x * 2.0 + uTime * 0.2, position.y * 2.0, position.z * 2.0 + uTime * 0.2));
    
    // Mouse interaction intensity
    float mouseDistance = distance(uv, vec2(uMouse.x * 0.5 + 0.5, uMouse.y * 0.5 + 0.5));
    float interaction = smoothstep(0.5, 0.0, mouseDistance) * 0.5;

    vec3 newPosition = position + normal * (noise * 0.3 + interaction);

    // Shatter explosion logic!
    // We use a pseudo-random value based on the normal to push faces outward and rotate them
    float randVal = random(normal.xy);
    vec3 explodeDir = normalize(normal + vec3(randVal - 0.5, random(normal.yz) - 0.5, random(normal.zx) - 0.5));
    
    // As uExplode increases, push vertices along explodeDir
    newPosition += explodeDir * (uExplode * (randVal * 0.5 + 0.5));
    
    vPosition = (modelViewMatrix * vec4(newPosition, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(newPosition, 1.0);
  }
`

const fragmentShader = `
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vec3 viewDir = normalize(-vPosition);
    float fresnel = pow(1.0 - max(dot(viewDir, normalize(vNormal)), 0.0), 2.5);
    
    vec3 coreColor = vec3(0.01, 0.01, 0.02); // Deep dark
    vec3 rimColor = vec3(0.48, 0.18, 0.75); // Lusion purple/RankAura Violet
    vec3 highlight = vec3(1.0, 0.7, 0.28); // Gold

    vec3 finalColor = mix(coreColor, rimColor, fresnel);
    finalColor += highlight * pow(fresnel, 4.0);
    
    gl_FragColor = vec4(finalColor, uOpacity);
  }
`

const FluidBlob = forwardRef((props, ref) => {
  const meshRef = useRef()
  const mouse = useRef(new THREE.Vector2(0, 0))

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(0, 0) },
    uOpacity: { value: 1.0 },
    uExplode: { value: 0.0 }
  }), [])

  useFrame(({ clock, pointer }) => {
    uniforms.uTime.value = clock.getElapsedTime()
    
    // Smooth lerp for mouse
    mouse.current.lerp(pointer, 0.1)
    uniforms.uMouse.value.copy(mouse.current)

    if (meshRef.current) {
      meshRef.current.rotation.y = clock.getElapsedTime() * 0.1
      meshRef.current.rotation.z = mouse.current.x * 0.5
      meshRef.current.rotation.x = -mouse.current.y * 0.5
    }
  })

  // Combine forwarded ref and internal ref
  const setRefs = (element) => {
    meshRef.current = element
    if (typeof ref === 'function') ref(element)
    else if (ref) ref.current = element
  }

  // Create non-indexed geometry so faces separate when shattered
  const geometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(2, 8)
    return geo.toNonIndexed()
  }, [])

  return (
    <mesh ref={setRefs} {...props} geometry={geometry}>
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        wireframe={false}
        transparent={true}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
})

export default FluidBlob
