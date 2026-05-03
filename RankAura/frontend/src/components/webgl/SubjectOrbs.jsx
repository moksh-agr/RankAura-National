import { useRef, forwardRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'

const subjects = [
  { name: 'DSA', color: '#00D4FF', radius: 2.8, speed: 0.4 },
  { name: 'AI/ML', color: '#7B2FBE', radius: 3.2, speed: 0.3 },
  { name: 'Full Stack', color: '#FFB347', radius: 2.5, speed: 0.5 },
  { name: 'System Design', color: '#FF6B6B', radius: 3.5, speed: 0.25 },
  { name: 'CompProg', color: '#00FF88', radius: 3.0, speed: 0.35 },
]

const SubjectOrbs = forwardRef((props, ref) => {
  return (
    <group ref={ref}>
      {subjects.map((subject, index) => (
        <Orb key={subject.name} subject={subject} index={index} />
      ))}
    </group>
  )
})

function Orb({ subject, index }) {
  const meshRef = useRef()
  const offset = (index / subjects.length) * Math.PI * 2

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const time = clock.getElapsedTime()
    meshRef.current.position.x = Math.cos(time * subject.speed + offset) * subject.radius
    meshRef.current.position.z = Math.sin(time * subject.speed + offset) * subject.radius
    meshRef.current.position.y = Math.sin(time * subject.speed * 0.5 + offset) * 0.3
  })

  return (
    <group ref={meshRef}>
      <mesh>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshStandardMaterial
          color={subject.color}
          emissive={subject.color}
          emissiveIntensity={2}
        />
      </mesh>
      <pointLight color={subject.color} intensity={0.8} distance={1.5} />
      <Text
        position={[0, -0.2, 0]}
        fontSize={0.18}
        color={subject.color}
        anchorX="center"
        anchorY="top"
        billboard
      >
        {subject.name}
      </Text>
    </group>
  )
}

export default SubjectOrbs
