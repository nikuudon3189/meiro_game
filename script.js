// Three.jsはCDNから読み込まれるため、import文は不要
// ローディング表示を非表示にする関数
function hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = 'none';
    }
}

// Three.jsが読み込まれるまで待つ
function waitForThree() {
    return new Promise((resolve, reject) => {
        if (typeof THREE !== 'undefined') {
            resolve();
        } else {
            let attempts = 0;
            const checkInterval = setInterval(() => {
                attempts++;
                if (typeof THREE !== 'undefined') {
                    clearInterval(checkInterval);
                    resolve();
                } else if (attempts > 50) { // 5秒待つ
                    clearInterval(checkInterval);
                    reject(new Error('Three.jsの読み込みに失敗しました'));
                }
            }, 100);
        }
    });
}

// エラーハンドリング
window.addEventListener('error', (e) => {
    console.error('エラーが発生しました:', e);
    hideLoading();
});

// 初期化関数
async function init() {
    try {
        // Three.jsの読み込みを待つ
        await waitForThree();
        
        // ローディングを非表示
        hideLoading();
        
        // 初期化処理を実行
        initializeScene();
    } catch (error) {
        console.error('初期化エラー:', error);
        hideLoading();
        alert('Three.jsの読み込みに失敗しました。インターネット接続を確認してください。\n\nエラー: ' + error.message);
    }
}

function initializeScene() {
    try {
    // 1. シーンの作成
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    // フォグ（霧）で奥行き感を演出
    scene.fog = new THREE.FogExp2(0x000000, 0.015);

    // 2. カメラの作成
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 0, 0);

    // 3. レンダラーの作成
    const renderer = new THREE.WebGLRenderer({ 
        canvas: document.getElementById('canvas'),
        antialias: true,
        powerPreference: "high-performance"
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    // 4. ライティング（フォトリアルな質感のため）
    const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
    scene.add(ambientLight);

    // メインライト（カメラに追従）
    const mainLight = new THREE.DirectionalLight(0x00ffff, 1.5);
    mainLight.position.set(0, 0, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    scene.add(mainLight);

    // 補助ライト（近未来感のため）
    const fillLight1 = new THREE.PointLight(0xff00ff, 0.8, 100);
    fillLight1.position.set(10, 10, 0);
    scene.add(fillLight1);

    const fillLight2 = new THREE.PointLight(0x00ff00, 0.6, 100);
    fillLight2.position.set(-10, -10, 0);
    scene.add(fillLight2);

    // 5. トンネルパスの作成（より複雑で長いパス）
    function createTunnelPath() {
        const points = [];
        const segments = 50; // セグメント数を増やして滑らかに
        
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const z = -t * 200; // より長いトンネル
            
            // 複雑な曲線パターン
            const x = Math.sin(t * Math.PI * 4) * (10 + Math.cos(t * Math.PI * 2) * 5);
            const y = Math.cos(t * Math.PI * 3) * (8 + Math.sin(t * Math.PI * 2.5) * 4);
            
            points.push(new THREE.Vector3(x, y, z));
        }
        
        return new THREE.CatmullRomCurve3(points);
    }

    const path = createTunnelPath();

    // 6. トンネルメッシュの作成（フォトリアルな質感）
    const tubeGeometry = new THREE.TubeGeometry(path, 200, 3, 32, false);

    // PBRマテリアル（物理ベースレンダリング）
    const tunnelMaterial = new THREE.MeshStandardMaterial({
        color: 0x00ffff,
        metalness: 0.8,
        roughness: 0.2,
        emissive: 0x001122,
        emissiveIntensity: 0.3,
        side: THREE.DoubleSide
    });

    const tunnel = new THREE.Mesh(tubeGeometry, tunnelMaterial);
    tunnel.castShadow = true;
    tunnel.receiveShadow = true;
    scene.add(tunnel);

    // 7. 内部の線（グリッド構造）を追加
    const gridHelper = new THREE.GridHelper(100, 50, 0x00ffff, 0x0088ff);
    gridHelper.material.opacity = 0.3;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    // 8. 追加の装飾的な線（近未来感）
    const decorativeLines = [];
    for (let i = 0; i < 20; i++) {
        const lineGeometry = new THREE.BufferGeometry();
        const positions = [];
        
        for (let j = 0; j < 100; j++) {
            const t = j / 100;
            const point = path.getPointAt(t);
            const offset = new THREE.Vector3(
                Math.sin(i * 0.3) * 2,
                Math.cos(i * 0.3) * 2,
                0
            );
            positions.push(point.x + offset.x, point.y + offset.y, point.z + offset.z);
        }
        
        lineGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        
        const lineMaterial = new THREE.LineBasicMaterial({
            color: new THREE.Color().setHSL((i * 0.1) % 1, 1, 0.5),
            transparent: true,
            opacity: 0.6
        });
        
        const line = new THREE.Line(lineGeometry, lineMaterial);
        decorativeLines.push(line);
        scene.add(line);
    }

    // 9. パーティクルシステム（近未来感の演出）
    const particleCount = 1000;
    const particles = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        const t = Math.random();
        const point = path.getPointAt(t);
        const radius = 2 + Math.random() * 3;
        const angle = Math.random() * Math.PI * 2;
        
        particlePositions[i3] = point.x + Math.cos(angle) * radius;
        particlePositions[i3 + 1] = point.y + Math.sin(angle) * radius;
        particlePositions[i3 + 2] = point.z;
        
        const hue = (t * 0.5 + 0.5) % 1;
        const color = new THREE.Color().setHSL(hue, 1, 0.5);
        particleColors[i3] = color.r;
        particleColors[i3 + 1] = color.g;
        particleColors[i3 + 2] = color.b;
    }

    particles.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particles.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));

    const particleMaterial = new THREE.PointsMaterial({
        size: 0.1,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(particles, particleMaterial);
    scene.add(particleSystem);

    // 10. スクロール制御
    let scrollProgress = 0;
    let targetProgress = 0;
    const scrollSpeed = 0.0001; // スクロール感度

    window.addEventListener('wheel', (e) => {
        e.preventDefault();
        targetProgress += e.deltaY * scrollSpeed;
        // 無限ループ: 0-1の範囲でループ
        if (targetProgress < 0) targetProgress = 1;
        if (targetProgress > 1) targetProgress = 0;
    }, { passive: false });

    // タッチデバイス対応
    let touchStartY = 0;
    window.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        e.preventDefault();
        const touchY = e.touches[0].clientY;
        const deltaY = touchStartY - touchY;
        targetProgress += deltaY * scrollSpeed * 2;
        if (targetProgress < 0) targetProgress = 1;
        if (targetProgress > 1) targetProgress = 0;
        touchStartY = touchY;
    }, { passive: false });

    // 11. アニメーションループ
    function animate() {
        requestAnimationFrame(animate);
        
        // スクロール進行度をスムーズに補間
        scrollProgress += (targetProgress - scrollProgress) * 0.05;
        
        // 無限ループ処理
        let currentProgress = scrollProgress % 1;
        if (currentProgress < 0) currentProgress += 1;
        
        // カメラ位置の更新
        const point = path.getPointAt(currentProgress);
        const lookAheadProgress = (currentProgress + 0.01) % 1;
        const lookAtPoint = path.getPointAt(lookAheadProgress);
        
        camera.position.copy(point);
        camera.lookAt(lookAtPoint);
        
        // ライトをカメラに追従
        mainLight.position.copy(camera.position);
        mainLight.position.z += 5;
        
        // トンネルの回転（疾走感）
        tunnel.rotation.z -= 0.001;
        
        // 装飾線のアニメーション
        decorativeLines.forEach((line, i) => {
            line.rotation.z += 0.0005 * (i % 2 === 0 ? 1 : -1);
        });
        
        // パーティクルのアニメーション
        const positions = particleSystem.geometry.attributes.position.array;
        for (let i = 0; i < particleCount; i++) {
            const i3 = i * 3;
            const t = (scrollProgress + i / particleCount) % 1;
            const point = path.getPointAt(t);
            const radius = 2 + Math.random() * 3;
            const angle = (Date.now() * 0.0001 + i) % (Math.PI * 2);
            
            positions[i3] = point.x + Math.cos(angle) * radius;
            positions[i3 + 1] = point.y + Math.sin(angle) * radius;
            positions[i3 + 2] = point.z;
        }
        particleSystem.geometry.attributes.position.needsUpdate = true;
        
        renderer.render(scene, camera);
    }

        // アニメーション開始
        animate();

        // 12. ウィンドウサイズ変更時の対応
        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

    } catch (error) {
        console.error('シーン初期化エラー:', error);
        hideLoading();
        alert('シーンの初期化中にエラーが発生しました: ' + error.message);
    }
}

// ページ読み込み完了後に初期化
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

