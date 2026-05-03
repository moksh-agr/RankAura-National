import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'

export default function StarField() {
  const ref = useRef()

  const positions = useMemo(() => {
    const count = 8000
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 80 * Math.cbrt(Math.random())
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      arr[i * 3 + 2] = r * Math.cos(phi)
    }
    return arr
  }, [])

  const baseRotationY = useRef(0)

  useFrame(({ pointer }) => {
    if (ref.current) {
      baseRotationY.current += 0.0003
      const targetX = -pointer.y * 0.05
      const targetY = pointer.x * 0.05 + baseRotationY.current
      
      ref.current.rotation.x += (targetX - ref.current.rotation.x) * 0.05
      ref.current.rotation.y += (targetY - ref.current.rotation.y) * 0.05
    }
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial size={0.08} color="#ffffff" transparent opacity={0.8} />
    </points>
  )
}
