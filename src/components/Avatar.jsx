import React, { useEffect, useState, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from '@pixiv/three-vrm';

const Avatar = ({ speaking, emotion }) => {
    const groupRef = useRef();
    const [vrm, setVrm] = useState(null);

    useEffect(() => {
        const loader = new GLTFLoader();
        loader.register((parser) => new VRMLoaderPlugin(parser));

        loader.load(
            '/models/pihu.vrm',
            (gltf) => {
                const vrmInstance = gltf.userData.vrm;

                // Optimize and fix frustum culling
                VRMUtils.removeUnnecessaryVertices(gltf.scene);
                VRMUtils.removeUnnecessaryJoints(gltf.scene);
                vrmInstance.scene.traverse((obj) => {
                    obj.frustumCulled = false;
                });

                // Face the camera (VRMs typically face +Z, we need them to face -Z)
                // Face the camera (VRMs typically face +Z, we need them to face -Z)
                vrmInstance.scene.rotation.y = Math.PI;

                // Fix T-pose: Create a natural idle standing pose (arms down)
                if (vrmInstance.humanoid) {
                    const leftArm = vrmInstance.humanoid.getNormalizedBoneNode('leftUpperArm');
                    const rightArm = vrmInstance.humanoid.getNormalizedBoneNode('rightUpperArm');

                    if (leftArm) {
                        // Left arm is on the +X side. Negative Z rotation brings +X down towards -Y.
                        leftArm.rotation.z = -1.35; // Rotate arm down
                        leftArm.rotation.x = 0.05;  // Slight forward bend to avoid clipping hips
                    }
                    if (rightArm) {
                        // Right arm is on the -X side. Positive Z rotation brings -X down towards -Y.
                        rightArm.rotation.z = 1.35; // Rotate arm down
                        rightArm.rotation.x = 0.05; // Slight forward bend to avoid clipping hips
                    }
                }

                setVrm(vrmInstance);
            },
            (progress) => {
                // console.log('Loading VRM...', 100.0 * (progress.loaded / progress.total), '%');
            },
            (error) => {
                console.error('Error loading VRM', error);
            }
        );
    }, []);

    useFrame((state, delta) => {
        if (!vrm) return;

        // Gentle idle slight rotation (no vertical floating)
        if (groupRef.current) {
            // Removed hardcoded base Y to allow the group's position prop to take effect
            groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
        }

        // Handle lip sync & expressions
        if (vrm.expressionManager) {
            // Reset all emotions first
            ['happy', 'angry', 'sad', 'relaxed', 'surprised', 'neutral'].forEach(exp => {
                vrm.expressionManager.setValue(exp, 0);
            });

            // Set current emotion
            if (emotion && emotion !== 'neutral') {
                const emotionMap = {
                    happy: 'happy',
                    sad: 'sad',
                    angry: 'angry',
                    surprised: 'surprised',
                };
                if (emotionMap[emotion]) {
                    vrm.expressionManager.setValue(emotionMap[emotion], 1);
                }
            } else {
                vrm.expressionManager.setValue('neutral', 1);
            }

            // Mouth open / close while speaking
            const mouthValue = speaking
                ? 0.5 + Math.sin(state.clock.elapsedTime * 15) * 0.5
                : 0;
            vrm.expressionManager.setValue('aa', mouthValue);

            // Blinking logic (blink every 4 seconds)
            const blinkPhase = state.clock.elapsedTime % 4;
            let blinkValue = 0;
            if (blinkPhase > 3.8) {
                const p = (blinkPhase - 3.8) / 0.2; // 0 to 1
                blinkValue = Math.sin(p * Math.PI); // 0 -> 1 -> 0
            }
            vrm.expressionManager.setValue('blink', blinkValue);
        }

        // Update VRM
        vrm.update(delta);
    });

    if (!vrm) {
        return null;
    }

    return (
        <group ref={groupRef} position={[0, -6.5, 0]} scale={5.0}>
            <primitive object={vrm.scene} />
        </group>
    );
};

export default Avatar;
