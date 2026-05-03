import { useRef, useMemo, forwardRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const DataStreams = forwardRef((props, ref) => {
  const count = 300
  const meshRef = useRef()
  const dummy = useMemo(() => new THREE.Object3D(), [])

  // Create stream data
  const streams = useMemo(() => {
    const temp = []
    for (let i = 0; i < count; i++) {
      // Position them in a wide tunnel
      const radius = Math.random() * 20 + 5
      const theta = Math.random() * Math.PI * 2
      const x = Math.cos(theta) * radius
      const y = Math.sin(theta) * radius
      
      // Start them far away, scattered
      const z = -(Math.random() * 500 + 100)
      
      temp.push({
        position: new THREE.Vector3(x, y, z),
        speed: Math.random() * 2 + 1,
        length: Math.random() * 10 + 5,
        baseZ: z
      })
    }
    return temp
  }, [count])

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uSpeed: { value: 0.0 }, // Controlled by GSAP
    uOpacity: { value: 0.0 }
  }), [])

  useFrame((state) => {
    uniforms.uTime.value = state.clock.getElapsedTime()
    
    if (meshRef.current) {
      streams.forEach((stream, i) => {
        // Move them incredibly fast towards the camera based on uSpeed
        const currentSpeed = stream.speed * uniforms.uSpeed.value * 50.0
        stream.position.z += currentSpeed
        
        // Loop back if they pass the camera
        if (stream.position.z > 50) {
          stream.position.z = stream.baseZ - 100
        }
        
        dummy.position.copy(stream.position)
        // Stretch them based on speed to create motion blur trails
        dummy.scale.set(0.05, 0.05, stream.length + (uniforms.uSpeed.value * 20))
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

  return (
    <instancedMesh ref={setRefs} args={[new THREE.CylinderGeometry(1, 1, 1, 8), null, count]} {...props}>
      <meshBasicMaterial 
        color="#00D4FF" 
        transparent={true} 
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </instancedMesh>
  )
})

export default DataStreams
