import { useRef, useMemo, forwardRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const FlowerPetals = forwardRef((props, ref) => {
  const count = 3000 // 10x more dense for a massive big bang effect
  const meshRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])

  // Advanced Instanced petal data - Fibonacci Spiral Galaxy Formation
  const particles = useMemo(() => {
    const temp = []
    const goldenRatio = (1 + Math.sqrt(5)) / 2
    
    for (let i = 0; i < count; i++) {
      // Fibonacci spiral distribution
      const theta = 2 * Math.PI * i / goldenRatio
      const phi = Math.acos(1 - 2 * (i + 0.5) / count)
      const r = Math.random() * 0.5 + 0.1 // Ultra dense core
      
      const x = r * Math.sin(phi) * Math.cos(theta)
      const y = r * Math.sin(phi) * Math.sin(theta)
      const z = r * Math.cos(phi)
      
      // Calculate a tangential velocity vector for the swirling vortex effect
      const posVector = new THREE.Vector3(x, y, z)
      const upVector = new THREE.Vector3(0, 1, 0)
      const tangent = new THREE.Vector3().crossVectors(posVector, upVector).normalize()

      temp.push({
        position: posVector,
        tangent: tangent,
        rotation: new THREE.Vector3(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI),
        speed: Math.random() * 0.1 + 0.05, // Much faster chaotic spin
        scale: Math.random() * 0.4 + 0.1,
        burstMultiplier: Math.random() * 30 + 10 // How far this specific petal shoots
      })
    }
    return temp
  }, [count])

  // Custom shader for intense glowing, color-shifting energy petals
  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uSplash: { value: 0.0 }, // Controlled by GSAP
    uOpacity: { value: 0.0 }
  }), [])

  useFrame((state) => {
    uniforms.uTime.value = state.clock.getElapsedTime()
    
    if (meshRef.current) {
      particles.forEach((particle, i) => {
        // uSplash drives the big bang
        const explosionForce = uniforms.uSplash.value
        
        // 1. Expand outward linearly
        const outwardVector = particle.position.clone().normalize().multiplyScalar(explosionForce * particle.burstMultiplier)
        
        // 2. Add the swirling vortex force
        const swirlForce = particle.tangent.clone().multiplyScalar(explosionForce * particle.burstMultiplier * 0.5)
        
        dummy.position.copy(particle.position).add(outwardVector).add(swirlForce)
        
        // Insane chaotic rotation
        dummy.rotation.set(
          particle.rotation.x + state.clock.getElapsedTime() * particle.speed * 5,
          particle.rotation.y + state.clock.getElapsedTime() * particle.speed * 8,
          particle.rotation.z
        )
        
        // Dynamic scaling: they grow massively as they explode, then shrink to nothing
        const dynamicScale = particle.scale * (1.0 + explosionForce * 3.0) * (1.0 - explosionForce)
        dummy.scale.set(dynamicScale, dynamicScale, dynamicScale)
        
        dummy.updateMatrix()
        meshRef.current.setMatrixAt(i, dummy.matrix)
      })
      meshRef.current.instanceMatrix.needsUpdate = true
    }
  })

  const setRefs = (element) => {
    meshRef.current = element
    if (typeof ref === 'function') ref(element)
    else if (ref) ref.current = element
  }

  // Elegant, sharp diamond/shard geometry for a more aggressive, high-tech feel
  const petalGeometry = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.2, 1, 4)
    geo.translate(0, 0.5, 0) // Anchor at base
    return geo
  }, [])

  return (
    <instancedMesh ref={setRefs} args={[petalGeometry, null, count]} {...props}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={`
          uniform float uTime;
          uniform float uSplash;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `}
        fragmentShader={`
          uniform float uOpacity;
          uniform float uSplash;
          varying vec2 vUv;
          varying vec3 vWorldPos;
          void main() {
            // Dynamic color shifting based on world position and splash progression
            float dist = length(vWorldPos);
            
            // Core is intensely white/cyan, outer edges shift to deep violet and orange
            vec3 coreColor = vec3(0.0, 0.83, 1.0); // Cyan
            vec3 edgeColor = vec3(0.48, 0.18, 0.75); // Violet
            vec3 burstColor = vec3(1.0, 0.7, 0.28); // Gold
            
            vec3 finalColor = mix(coreColor, edgeColor, smoothstep(0.0, 10.0, dist));
            finalColor = mix(finalColor, burstColor, uSplash);
            
            // Make the shard intensely bright at the base, fading to the tip
            float alpha = smoothstep(1.0, 0.0, vUv.y) * uOpacity;
            
            gl_FragColor = vec4(finalColor * 2.0, alpha); // x2 multiplier for extreme glow
          }
        `}
        transparent={true}
        side={THREE.DoubleSide}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </instancedMesh>
  )
})

export default FlowerPetals
