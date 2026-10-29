import { Canvas } from "@react-three/fiber";
import { Environment, Center } from "@react-three/drei";

import Shirt from "./Shirt";
import Backdrop from "./Backdrop";
import CameraRig from "./CameraRig";

const CanvasModel = () => {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}                     // limita la resolución en celulares de pantalla muy densa
      camera={{ position: [0, 0, 0], fov: 25 }} // fov = field of view
      gl={{ preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      className="w-full max-w-full h-full transition-all ease-in touch-none" // touch-none: el dedo gira/zoom, no desplaza la página
    >
      <ambientLight intensity={0.5} />
      <Environment preset="city" background />

      <CameraRig>
        <Backdrop />
        <Center>
          <Shirt />
        </Center>
      </CameraRig>
    </Canvas>
  );
};

export default CanvasModel;
