import { useRef, useLayoutEffect, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Float, Preload, Text, Stars } from '@react-three/drei'
import * as THREE from 'three'
import gsap from 'gsap'
import ScrollTrigger from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// Stylized Astronaut
function StylizedAstronaut(props) {
  const group = useRef()
  const leftArm = useRef()
  const rightArm = useRef()
  const leftLeg = useRef()
  const rightLeg = useRef()

  useFrame((state) => {
    const t = state.clock.getElapsedTime()
    // Subtle zero-G idle animations
    group.current.position.y = Math.sin(t * 2) * 0.1
    leftArm.current.rotation.x = Math.sin(t * 3) * 0.2
    rightArm.current.rotation.x = -Math.sin(t * 3) * 0.2
    leftLeg.current.rotation.x = Math.sin(t * 2) * 0.2
    rightLeg.current.rotation.x = -Math.sin(t * 2) * 0.2
  })
  
  return (
    <group ref={group} {...props} dispose={null}>
      {/* Body */}
      <mesh position={[0, 0, 0]} castShadow>
        <capsuleGeometry args={[0.5, 1, 4, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.2} />
      </mesh>
      {/* Helmet */}
      <mesh position={[0, 1.2, 0]} castShadow>
        <sphereGeometry args={[0.6, 32, 32]} />
        <meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.3} />
      </mesh>
      {/* Visor */}
      <mesh position={[0, 1.2, 0.4]} castShadow>
        <sphereGeometry args={[0.45, 32, 32]} />
        <meshPhysicalMaterial color="#050505" metalness={1} roughness={0} envMapIntensity={3} clearcoat={1} />
      </mesh>
      {/* Backpack */}
      <mesh position={[0, 0.2, -0.6]} castShadow>
        <boxGeometry args={[0.8, 1.2, 0.4]} />
        <meshStandardMaterial color="#dddddd" />
      </mesh>
      {/* Left Arm */}
      <group position={[-0.7, 0.4, 0]} ref={leftArm}>
        <mesh position={[0, -0.4, 0]} rotation={[0, 0, -0.2]} castShadow>
          <capsuleGeometry args={[0.18, 0.8, 4, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
      {/* Right Arm */}
      <group position={[0.7, 0.4, 0]} ref={rightArm}>
        <mesh position={[0, -0.4, 0]} rotation={[0, 0, 0.2]} castShadow>
          <capsuleGeometry args={[0.18, 0.8, 4, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
      {/* Left Leg */}
      <group position={[-0.3, -0.6, 0]} ref={leftLeg}>
        <mesh position={[0, -0.6, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.8, 4, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
      {/* Right Leg */}
      <group position={[0.3, -0.6, 0]} ref={rightLeg}>
        <mesh position={[0, -0.6, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.8, 4, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  )
}

function Astronaut() {
  const astronautRef = useRef()
  
  useLayoutEffect(() => {
    ScrollTrigger.create({
      trigger: "#dashboard-scroll-container",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.5,
      onUpdate: (self) => {
        if (astronautRef.current) {
          const p = self.progress;
          // Smooth rotation and advancing motion
          gsap.to(astronautRef.current.rotation, {
            y: p * Math.PI * 4,
            x: Math.sin(p * Math.PI * 2) * 0.3,
            z: Math.cos(p * Math.PI * 4) * 0.2,
            duration: 0.5,
            ease: "power2.out"
          })
          gsap.to(astronautRef.current.position, {
            y: -p * 5 + 2, // Drift downwards much slower
            z: p * 8, // Move closer, but stay in frame longer
            duration: 0.5,
            ease: "power2.out"
          })
        }
      }
    })
  }, [])

  return (
    <group ref={astronautRef} position={[0, 0, -10]}>
      <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
        <StylizedAstronaut scale={1.5} />
      </Float>
    </group>
  )
}

function SpaceEnvironment() {
  const envRef = useRef()
  
  // Materials for asteroids and shapes
  const rockMat = new THREE.MeshStandardMaterial({ color: '#555555', roughness: 0.8, metalness: 0.2 })
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#00D4FF', transmission: 0.9, opacity: 1, metalness: 0, roughness: 0.1, ior: 1.5 })
  const goldMat = new THREE.MeshStandardMaterial({ color: '#FFB347', emissive: '#FFB347', emissiveIntensity: 0.2 })

  useLayoutEffect(() => {
    ScrollTrigger.create({
      trigger: "#dashboard-scroll-container",
      start: "top top",
      end: "bottom bottom",
      scrub: 2,
      onUpdate: (self) => {
        if (envRef.current) {
          gsap.to(envRef.current.position, {
            y: self.progress * 40, // Environment flies up very fast
            duration: 0.5,
            ease: "power2.out"
          })
        }
      }
    })
  }, [])

  return (
    <group ref={envRef} position={[0, -5, -20]}>
      {/* Floating Asteroids & Shapes */}
      <Float speed={1} rotationIntensity={2} floatIntensity={2}>
        <mesh material={rockMat} position={[-8, 0, 5]} scale={1.5}>
          <dodecahedronGeometry args={[1, 1]} />
        </mesh>
      </Float>
      <Float speed={1.5} rotationIntensity={3} floatIntensity={1}>
        <mesh material={rockMat} position={[10, 5, 2]} scale={2}>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      </Float>
      <Float speed={2} rotationIntensity={1} floatIntensity={3}>
        <mesh material={glassMat} position={[5, -10, 8]} scale={1}>
          <icosahedronGeometry args={[1, 0]} />
        </mesh>
      </Float>
      <Float speed={1.2} rotationIntensity={4} floatIntensity={2}>
        <mesh material={goldMat} position={[-6, -15, 12]} scale={0.8}>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      </Float>
      <Float speed={1.8} rotationIntensity={2} floatIntensity={4}>
        <mesh material={rockMat} position={[8, -25, 4]} scale={1.2}>
          <dodecahedronGeometry args={[1, 1]} />
        </mesh>
      </Float>
      <Float speed={1} rotationIntensity={1.5} floatIntensity={2}>
        <mesh material={glassMat} position={[-4, -35, 10]} scale={1.5}>
          <torusGeometry args={[1, 0.4, 16, 32]} />
        </mesh>
      </Float>
      <Float speed={2} rotationIntensity={3} floatIntensity={1}>
        <mesh material={goldMat} position={[7, -45, 6]} scale={1}>
          <icosahedronGeometry args={[1, 0]} />
        </mesh>
      </Float>
      
      {/* Extra Depth Elements for longer scroll */}
      <Float speed={1} rotationIntensity={2} floatIntensity={2}>
        <mesh material={rockMat} position={[-10, -55, 15]} scale={2.5}>
          <dodecahedronGeometry args={[1, 1]} />
        </mesh>
      </Float>
      <Float speed={1.5} rotationIntensity={3} floatIntensity={3}>
        <mesh material={glassMat} position={[8, -65, 8]} scale={1.5}>
          <octahedronGeometry args={[1, 0]} />
        </mesh>
      </Float>

      {/* Floating 3D Texts */}
      <Float speed={1} rotationIntensity={0.2} floatIntensity={0.5}>
        <Text position={[-6, -5, 5]} fontSize={1.5} color="#00D4FF" anchorX="center" anchorY="middle" rotation={[0, 0.2, 0]}>
          EXPLORE
        </Text>
      </Float>
      <Float speed={1.2} rotationIntensity={0.3} floatIntensity={0.8}>
        <Text position={[6, -18, 2]} fontSize={2} color="#FFB347" anchorX="center" anchorY="middle" rotation={[0, -0.2, 0]}>
          DISCOVER
        </Text>
      </Float>
      <Float speed={0.8} rotationIntensity={0.1} floatIntensity={0.4}>
        <Text position={[-7, -30, 8]} fontSize={1.8} color="#7B2FBE" anchorX="center" anchorY="middle" rotation={[0, 0.4, 0]}>
          DOMINATE
        </Text>
      </Float>
      <Float speed={1.5} rotationIntensity={0.4} floatIntensity={1}>
        <Text position={[5, -45, 4]} fontSize={2.5} color="#ffffff" anchorX="center" anchorY="middle" rotation={[0, -0.3, 0]}>
          CONQUER
        </Text>
      </Float>
      <Float speed={1.1} rotationIntensity={0.2} floatIntensity={1.5}>
        <Text position={[-5, -60, 10]} fontSize={3} color="#FFB347" anchorX="center" anchorY="middle" rotation={[0, 0.1, 0]}>
          EVOLVE
        </Text>
      </Float>
    </group>
  )
}

function CameraRig() {
  useFrame((state) => {
    // Parallax mouse effect
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, (state.mouse.x * 2), 0.05)
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, (state.mouse.y * 2), 0.05)
    state.camera.lookAt(0, 0, 0)
  })
  return null
}

export default function DashboardScene() {
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 0, pointerEvents: 'none' }}>
      <Canvas camera={{ position: [0, 0, 10], fov: 45 }} dpr={[1, 2]}>
        <ambientLight intensity={0.2} />
        <directionalLight position={[10, 10, 10]} intensity={1.5} />
        <spotLight position={[-10, -10, -10]} intensity={2} color="#7B2FBE" />
        <spotLight position={[0, 10, -10]} intensity={2} color="#00D4FF" />
        
        <Suspense fallback={null}>
          <Astronaut />
          <SpaceEnvironment />
          <Environment preset="city" />
          <Stars radius={100} depth={50} count={3000} factor={4} saturation={0} fade speed={1} />
        </Suspense>

        <CameraRig />
        <Preload all />
      </Canvas>
    </div>
  )
}
