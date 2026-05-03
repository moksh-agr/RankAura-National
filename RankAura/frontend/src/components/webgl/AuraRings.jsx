import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function AuraRings() {
  // Generate 40 razor-thin, ultra-crisp geometric rings forming a tunnel
  const rings = useMemo(() => {
    return Array.from({ length: 40 }).map((_, i) => {
      const z = -i * 3 // Spaced down the Z axis
      const radius = 6 + Math.random() * 4 // Wide enough for the camera to fly through cleanly
      const rotation = Math.random() * Math.PI
      const speed = (Math.random() - 0.5) * 0.005
      return { z, radius, rotation, speed }
    })
  }, [])

  const groupRef = useRef()

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.children.forEach((ring, i) => {
        ring.rotation.z += rings[i].speed
        // Optional subtle breathing effect
        ring.scale.setScalar(1 + Math.sin(Date.now() * 0.001 + i) * 0.05)
      })
    }
  })

  return (
    <group ref={groupRef}>
      {rings.map((r, i) => (
        <group key={i} position={[0, 0, r.z]}>
          <mesh rotation={[0, 0, r.rotation]}>
            {/* Extremely thin tube for a crisp, high-end "laser" look */}
            <torusGeometry args={[r.radius, 0.015, 16, 128]} />
            <meshBasicMaterial 
              color={i % 2 === 0 ? "#FFB347" : "#00D4FF"} 
              toneMapped={false}
              transparent
              opacity={0.8}
            />
          </mesh>
          {/* Add a secondary larger, faint ring for depth without blur */}
          <mesh rotation={[0, 0, -r.rotation]}>
            <torusGeometry args={[r.radius + 1, 0.005, 16, 128]} />
            <meshBasicMaterial 
              color="#7B2FBE" 
              toneMapped={false}
              transparent
              opacity={0.3}
            />
          </mesh>
        </group>
      ))}
    </group>
  )
}
