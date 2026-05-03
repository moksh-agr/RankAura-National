import { useRef, useMemo, forwardRef } from 'react'
import { useFrame } from '@react-three/fiber'

const vertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  
  void main() {
    vec3 baseColor = mix(
      vec3(0.1, 0.02, 0.2),
      vec3(0.48, 0.18, 0.75),
      vUv.y + sin(vUv.x * 10.0 + uTime * 0.3) * 0.1
    );
    float fresnel = pow(1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
    vec3 rimColor = vec3(1.0, 0.7, 0.28);
    vec3 finalColor = mix(baseColor, rimColor, fresnel);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`

const IndiaGlobe = forwardRef((props, ref) => {
  const uniforms = useMemo(() => ({
    uTime: { value: 0 }
  }), [])

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.getElapsedTime()
    if (ref && ref.current) {
      ref.current.rotation.y += 0.001
      ref.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 0.8) * 0.03)
    }
  })

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[1.8, 64, 64]} />
      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  )
})

export default IndiaGlobe
