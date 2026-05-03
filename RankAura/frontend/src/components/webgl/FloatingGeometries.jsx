import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

export default function FloatingGeometries() {
  const groupRef = useRef()

  // Generate 40 random shapes scattered along the Z-axis (from z = 5 to z = -100)
  const shapes = useMemo(() => {
    const temp = []
    for (let i = 0; i < 40; i++) {
      const type = Math.floor(Math.random() * 3) // 0: Icosahedron, 1: Torus, 2: Octahedron
      const x = (Math.random() - 0.5) * 40
      const y = (Math.random() - 0.5) * 40
      const z = 5 - Math.random() * 120 // Scattered deep into the screen
      const scale = 0.5 + Math.random() * 2
      
      const speedX = (Math.random() - 0.5) * 0.02
      const speedY = (Math.random() - 0.5) * 0.02
      const speedZ = (Math.random() - 0.5) * 0.02

      temp.push({ id: i, type, position: [x, y, z], scale, speedX, speedY, speedZ })
    }
    return temp
  }, [])

  const materials = useMemo(() => [
    new THREE.MeshStandardMaterial({ color: '#FFB347', emissive: '#FFB347', emissiveIntensity: 0.5, wireframe: true }),
    new THREE.MeshPhysicalMaterial({ color: '#7B2FBE', transmission: 0.9, opacity: 1, metalness: 0, roughness: 0, ior: 1.5, thickness: 2 }),
    new THREE.MeshStandardMaterial({ color: '#00D4FF', emissive: '#00D4FF', emissiveIntensity: 0.8, wireframe: true })
  ], [])

  const geometries = useMemo(() => [
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.TorusGeometry(1, 0.3, 16, 32),
    new THREE.OctahedronGeometry(1, 0)
  ], [])

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.children.forEach((mesh, i) => {
        mesh.rotation.x += shapes[i].speedX
        mesh.rotation.y += shapes[i].speedY
        mesh.rotation.z += shapes[i].speedZ
      })
    }
  })

  return (
    <group ref={groupRef}>
      {shapes.map((s) => (
        <mesh 
          key={s.id} 
          position={s.position} 
          scale={s.scale}
          geometry={geometries[s.type]}
          material={materials[s.type % 3]}
        />
      ))}
    </group>
  )
}
