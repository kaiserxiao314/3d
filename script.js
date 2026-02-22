import * as THREE from 'three';

// Scene setup with Fog
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050505);
scene.fog = new THREE.Fog(0x050505, 1, 50);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
scene.add(ambientLight);

const spotLight = new THREE.SpotLight(0xffffff, 100);
spotLight.position.set(5, 10, 5);
spotLight.castShadow = true;
scene.add(spotLight);

// Reflective Floor
const floorGeom = new THREE.PlaneGeometry(100, 100);
const floorMat = new THREE.MeshStandardMaterial({
    color: 0x111111,
    roughness: 0.1,
    metalness: 0.5
});
const floor = new THREE.Mesh(floorGeom, floorMat);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -4;
floor.receiveShadow = true;
scene.add(floor);

const cubeGroup = new THREE.Group();
scene.add(cubeGroup);

// Create cube fragments
let size = 4;
let fragmentsAcross = 3;
let fragSize = size / fragmentsAcross;
let fragments = [];

function createCube() {
    // Clear existing
    while (cubeGroup.children.length > 0) cubeGroup.remove(cubeGroup.children[0]);
    fragments = [];

    for (let x = 0; x < fragmentsAcross; x++) {
        for (let y = 0; y < fragmentsAcross; y++) {
            for (let z = 0; z < fragmentsAcross; z++) {
                const fragGeom = new THREE.BoxGeometry(fragSize, fragSize, fragSize);
                const fragMat = new THREE.MeshStandardMaterial({
                    color: 0xffffff,
                    metalness: 0.1,
                    roughness: 0.5
                });
                const fragment = new THREE.Mesh(fragGeom, fragMat);
                fragment.position.set(
                    (x - 1) * fragSize,
                    (y - 1) * fragSize,
                    (z - 1) * fragSize
                );
                fragment.castShadow = true;
                cubeGroup.add(fragment);
                fragments.push({
                    mesh: fragment,
                    velocity: new THREE.Vector3(0, 0, 0),
                    rotationSpeed: new THREE.Vector3(0, 0, 0)
                });
            }
        }
    }
}

// The Ball
const ballGeom = new THREE.SphereGeometry(0.5, 32, 32);
const ballMat = new THREE.MeshStandardMaterial({
    color: 0xff3300,
    emissive: 0xff3300,
    emissiveIntensity: 2
});
const ball = new THREE.Mesh(ballGeom, ballMat);
ball.castShadow = true;
scene.add(ball);

const ballLight = new THREE.PointLight(0xff3300, 50, 10);
ball.add(ballLight);

// Fireworks
let fireworkParticles = [];
const particleCount = 200;
const colors = [0xff0044, 0x00ffcc, 0xffcc00, 0x9900ff, 0xffffff];

function createFireworks() {
    for (let i = 0; i < particleCount; i++) {
        const pGeom = new THREE.SphereGeometry(0.05, 8, 8);
        const pMat = new THREE.MeshBasicMaterial({
            color: colors[Math.floor(Math.random() * colors.length)],
            transparent: true,
            opacity: 1
        });
        const particle = new THREE.Mesh(pGeom, pMat);
        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.5,
            (Math.random() - 0.5) * 0.3 + 0.2,
            (Math.random() - 0.5) * 0.5
        );
        scene.add(particle);
        fireworkParticles.push({ mesh: particle, velocity });
    }
}

function resetSimulation() {
    hasCrashed = false;
    ball.position.set(0, 0, 25);
    ball.material.opacity = 1;
    ball.visible = true;

    fireworkParticles.forEach(p => scene.remove(p.mesh));
    fireworkParticles = [];

    createCube();
    cubeGroup.rotation.set(0, 0, 0);
    cubeGroup.position.y = 0;
}

let hasCrashed = false;
let ballVelocity = -0.4;

createCube();
resetSimulation();

function animate() {
    requestAnimationFrame(animate);

    if (!hasCrashed) {
        ball.position.z += ballVelocity;

        camera.position.x = ball.position.x;
        camera.position.y = ball.position.y + 0.8;
        camera.position.z = ball.position.z + 4;
        camera.lookAt(cubeGroup.position);

        if (ball.position.z <= 1) {
            hasCrashed = true;
            createFireworks();
            fragments.forEach(f => {
                const dir = f.mesh.position.clone().normalize();
                f.velocity.copy(dir).multiplyScalar(0.15 + Math.random() * 0.2);
                f.velocity.z -= 0.15;
                f.rotationSpeed.set(Math.random() * 0.1, Math.random() * 0.1, Math.random() * 0.1);
            });

            // Auto-reset after 4 seconds
            setTimeout(resetSimulation, 4000);
        }

        cubeGroup.rotation.x += 0.005;
        cubeGroup.rotation.y += 0.01;
    } else {
        fragments.forEach(f => {
            f.mesh.position.add(f.velocity);
            f.mesh.rotation.x += f.rotationSpeed.x;
            f.mesh.rotation.y += f.rotationSpeed.y;
            f.mesh.rotation.z += f.rotationSpeed.z;
            f.mesh.material.opacity *= 0.98;
        });

        fireworkParticles.forEach(p => {
            p.mesh.position.add(p.velocity);
            p.velocity.y -= 0.005;
            p.mesh.material.opacity *= 0.97;
        });

        ball.position.z += ballVelocity * 0.2;
        ball.material.opacity *= 0.98;
        camera.position.z += ballVelocity * 0.3;
    }

    renderer.render(scene, camera);
}

// Responsive resizing
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
