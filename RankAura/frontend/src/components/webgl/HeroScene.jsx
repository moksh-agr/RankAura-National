import { Canvas, useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, ChromaticAberration, Noise } from '@react-three/postprocessing'
import { BlendFunction } from 'postprocessing'
import { Vector2 } from 'three'
import FluidBlob from './FluidBlob'
import AuraRings from './AuraRings'
import FlowerPetals from './FlowerPetals'
import DataStreams from './DataStreams'

function CameraRig({ cameraRef }) {
  useFrame(({ camera, pointer }) => {
    // Aggressive parallax based on pointer
    camera.position.x += (pointer.x * 2 - camera.position.x) * 0.05
    camera.position.y += (pointer.y * 2 - camera.position.y) * 0.05
    
    // Zoom from scroll, mapping to z depth to fly through the objects
    if (cameraRef && cameraRef.current) {
      camera.position.z += (cameraRef.current.z - camera.position.z) * 0.1
    }
    
    // Slight roll based on mouse X for that cinematic spaceship feel
    camera.rotation.z += (-pointer.x * 0.1 - camera.rotation.z) * 0.05
  })
  return null
}

export default function HeroScene({ blobRef, cameraRef, petalsRef, streamsRef }) {
  return (
    <Canvas
      style={{
        position: 'fixed',
        top: 0, left: 0,
        width: '100vw', height: '100vh',
        zIndex: 0,
        pointerEvents: 'none',
      }}
      camera={{ position: [0, 0, 6], fov: 60 }} // Wider FOV for more speed sensation
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      dpr={[1, 2]}
    >
      {/* Drastically reduced lights to preserve deep cinematic dark theme */}
      <ambientLight intensity={0.02} />
      <directionalLight position={[10, 10, 5]} intensity={0.5} color="#FFB347" />
      <pointLight position={[-10, -10, -5]} intensity={0.8} color="#7B2FBE" />
      
      <CameraRig cameraRef={cameraRef} />
      
      {/* Dynamic 3D Scene */}
      <FluidBlob ref={blobRef} />
      
      {/* Flower Petals that splash out during the cinematic entry */}
      <FlowerPetals ref={petalsRef} />
      
      {/* Lusion-style data streams flying past camera */}
      <DataStreams ref={streamsRef} />
      
      {/* Replaced blurry particles with ultra-crisp neon rings */}
      <AuraRings />
      
      <EffectComposer multisampling={4}>
        <Bloom 
          luminanceThreshold={0.8} // Higher threshold so only ultra-bright objects bloom
          luminanceSmoothing={0.5} 
          intensity={1.5} // Tighter, brighter bloom core
          mipmapBlur
        />
        <ChromaticAberration 
          offset={new Vector2(0.002, 0.002)} 
          blendFunction={BlendFunction.NORMAL}
        />
        <Noise opacity={0.03} blendFunction={BlendFunction.OVERLAY} />
      </EffectComposer>
    </Canvas>
  )
}

