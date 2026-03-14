/**
 * 扩展功能模块
 * Extended Features Module
 * 
 * @description 包含：楼间距测量、四季分屏、天气系统
 * @author Building Sunlight Simulator Team
 * @version 4.0.0
 */

var MeasurementTool, SeasonsView, WeatherSystem;

(function() {
    'use strict';

    // ========== 楼间距测量工具 ==========
    MeasurementTool = {
        enabled: false,
        selectedBuildings: [],
        measurementGroup: null,
        highlightMeshes: [],
        scene: null,
        buildingsGroup: null,
        camera: null,
        renderer: null,
        raycaster: null,
        mouse: null,
        
        init: function(scene, buildingsGroup, camera, renderer) {
            this.scene = scene;
            this.buildingsGroup = buildingsGroup;
            this.camera = camera;
            this.renderer = renderer;
            this.raycaster = new THREE.Raycaster();
            this.mouse = new THREE.Vector2();
            this.measurementGroup = new THREE.Group();
            this.measurementGroup.name = 'measurementGroup';
            scene.add(this.measurementGroup);
        },
        
        enable: function() {
            this.enabled = true;
            this.selectedBuildings = [];
            this.clearMeasurement();
            this.renderer.domElement.style.cursor = 'crosshair';
        },
        
        disable: function() {
            this.enabled = false;
            this.selectedBuildings = [];
            this.clearMeasurement();
            this.renderer.domElement.style.cursor = 'grab';
        },
        
        clearMeasurement: function() {
            while (this.measurementGroup.children.length > 0) {
                const child = this.measurementGroup.children[0];
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
                this.measurementGroup.remove(child);
            }
            this.highlightMeshes.forEach(mesh => {
                if (mesh.parent) mesh.parent.remove(mesh);
            });
            this.highlightMeshes = [];
            
            this.buildingsGroup.traverse(child => {
                if (child.isMesh && child.userData && child.userData.originalMaterial) {
                    child.material.dispose();
                    child.material = child.userData.originalMaterial;
                    delete child.userData.originalMaterial;
                }
            });
        },
        
        handleClick: function(event) {
            if (!this.enabled) return false;
            
            var rect = this.renderer.domElement.getBoundingClientRect();
            this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
            
            this.raycaster.setFromCamera(this.mouse, this.camera);
            var intersects = this.raycaster.intersectObjects(this.buildingsGroup.children, true);
            
            if (intersects.length > 0) {
                var hitObject = intersects[0].object;
                var buildingIndex = null;
                
                if (hitObject.userData && hitObject.userData.buildingIndex !== undefined) {
                    buildingIndex = hitObject.userData.buildingIndex;
                } else {
                    var parent = hitObject.parent;
                    while (parent) {
                        if (parent.userData && parent.userData.buildingIndex !== undefined) {
                            buildingIndex = parent.userData.buildingIndex;
                            break;
                        }
                        parent = parent.parent;
                    }
                }
                
                if (buildingIndex !== null && !this.selectedBuildings.includes(buildingIndex)) {
                    this.selectedBuildings.push(buildingIndex);
                    
                    var node = hitObject;
                    while (node.parent && node.parent !== this.buildingsGroup) {
                        node = node.parent;
                    }
                    this.highlightBuilding(node);
                    
                    if (this.selectedBuildings.length === 2) {
                        this.calculateDistance();
                    }
                    return true;
                }
            }
            return false;
        },
        
        highlightBuilding: function(mesh) {
            mesh.traverse(child => {
                if (child.isMesh && child.material) {
                    const originalMaterial = child.material.clone();
                    child.userData.originalMaterial = originalMaterial;
                    child.material = child.material.clone();
                    child.material.emissive = new THREE.Color(CONFIG.MEASUREMENT.HIGHLIGHT_COLOR);
                    child.material.emissiveIntensity = 0.3;
                }
            });
        },
        
        calculateDistance: function() {
            if (this.selectedBuildings.length !== 2) return;
            
            let data = window.currentData;
            if (!data || !data.buildings) {
                const buildings = [];
                this.buildingsGroup.children.forEach(function(node) {
                    if (node.userData && node.userData.buildingIndex !== undefined) {
                        buildings.push({
                            name: node.userData.name || '建筑' + (node.userData.buildingIndex + 1),
                            buildingIndex: node.userData.buildingIndex
                        });
                    }
                });
                if (buildings.length < 2) return;
            }
            
            const b1 = data.buildings[this.selectedBuildings[0]];
            const b2 = data.buildings[this.selectedBuildings[1]];
            
            if (!b1 || !b2 || !b1.shape || !b2.shape) {
                console.error('无法获取建筑数据');
                return;
            }
            
            const center1 = this.getBuildingCenter(b1.shape);
            const center2 = this.getBuildingCenter(b2.shape);
            
            const distance = Math.hypot(center2.x - center1.x, center2.y - center1.y);
            
            const height1 = (b1.floors || 1) * (b1.floorHeight || 3);
            const height2 = (b2.floors || 1) * (b2.floorHeight || 3);
            const heightDiff = Math.abs(height1 - height2);
            
            const latitudeEl = document.getElementById('latitudeInput');
            const latitude = latitudeEl ? parseFloat(latitudeEl.value) : 36.65;
            const coefficient = this.calculateSpacingCoefficient(latitude);
            const requiredDistance = Math.max(height1, height2) * coefficient;
            
            const isCompliant = distance >= requiredDistance;
            
            this.drawMeasurementLine(center1, center2, distance, height1, height2);
            this.showMeasurementResult(distance, heightDiff, requiredDistance, isCompliant, coefficient, 
                height1 > height2 ? b1.name : b2.name, 
                height1 > height2 ? b2.name : b1.name);
            this.drawShadowRange(center1, center2, height1, height2, latitude);
        },
        
        getBuildingCenter: function(shape) {
            let x = 0, y = 0;
            shape.forEach(p => { x += p.x; y += p.y; });
            return { x: x / shape.length, y: y / shape.length };
        },
        
        calculateSpacingCoefficient: function(latitude) {
            const lat = Math.abs(latitude);
            if (lat <= 25) return 1.0;
            if (lat <= 30) return 1.2;
            if (lat <= 35) return 1.3;
            if (lat <= 40) return 1.4;
            if (lat <= 45) return 1.5;
            return 1.6;
        },
        
        drawMeasurementLine: function(c1, c2, distance, h1, h2) {
            const avgHeight = (h1 + h2) / 2;
            
            const points = [
                new THREE.Vector3(c1.x, avgHeight + 5, c1.y),
                new THREE.Vector3(c2.x, avgHeight + 5, c2.y)
            ];
            
            const geometry = new THREE.BufferGeometry().setFromPoints(points);
            const material = new THREE.LineBasicMaterial({
                color: CONFIG.MEASUREMENT.LINE_COLOR,
                linewidth: CONFIG.MEASUREMENT.LINE_WIDTH
            });
            const line = new THREE.Line(geometry, material);
            this.measurementGroup.add(line);
            
            const sphereGeo = new THREE.SphereGeometry(1.5, 16, 16);
            const sphereMat = new THREE.MeshBasicMaterial({ color: CONFIG.MEASUREMENT.LINE_COLOR });
            const sphere1 = new THREE.Mesh(sphereGeo, sphereMat);
            sphere1.position.copy(points[0]);
            const sphere2 = new THREE.Mesh(sphereGeo, sphereMat);
            sphere2.position.copy(points[1]);
            this.measurementGroup.add(sphere1, sphere2);
            
            const midX = (c1.x + c2.x) / 2;
            const midY = avgHeight + 10;
            const midZ = (c1.y + c2.y) / 2;
            
            const label = this.createTextSprite(distance.toFixed(1) + 'm', CONFIG.MEASUREMENT.LINE_COLOR);
            label.position.set(midX, midY, midZ);
            label.scale.set(20, 10, 1);
            this.measurementGroup.add(label);
        },
        
        createTextSprite: function(text, color) {
            const canvas = document.createElement('canvas');
            canvas.width = 256;
            canvas.height = 128;
            const ctx = canvas.getContext('2d');
            
            ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            ctx.beginPath();
            ctx.roundRect(10, 10, 236, 108, 15);
            ctx.fill();
            
            ctx.font = 'bold 48px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
            ctx.fillText(text, 128, 64);
            
            const texture = new THREE.CanvasTexture(canvas);
            const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
            return new THREE.Sprite(material);
        },
        
        showMeasurementResult: function(distance, heightDiff, required, isCompliant, coefficient, tallerName, shorterName) {
            if (typeof window.showMeasurementResult === 'function') {
                window.showMeasurementResult(distance, heightDiff, required, isCompliant, coefficient, tallerName, shorterName);
                return;
            }
            
            var panel = document.getElementById('measurementResult');
            if (panel) {
                var statusClass = isCompliant ? 'compliant' : 'non-compliant';
                var statusText = isCompliant ? '✅ 符合标准' : '⚠️ 不符合标准';
                
                panel.innerHTML = `
                    <div class="measurement-row">
                        <span class="label">较高楼栋:</span>
                        <span class="value">${tallerName}</span>
                    </div>
                    <div class="measurement-row">
                        <span class="label">较低楼栋:</span>
                        <span class="value">${shorterName}</span>
                    </div>
                    <div class="measurement-row">
                        <span class="label">楼间距:</span>
                        <span class="value">${distance.toFixed(1)} m</span>
                    </div>
                    <div class="measurement-row">
                        <span class="label">高度差:</span>
                        <span class="value">${heightDiff.toFixed(1)} m</span>
                    </div>
                    <div class="measurement-row">
                        <span class="label">日照间距系数:</span>
                        <span class="value">${coefficient.toFixed(2)}</span>
                    </div>
                    <div class="measurement-row">
                        <span class="label">要求最小间距:</span>
                        <span class="value">${required.toFixed(1)} m</span>
                    </div>
                    <div class="measurement-status ${statusClass}">
                        ${statusText}
                    </div>
                `;
                panel.style.display = 'block';
            }
            
            var clearBtn = document.getElementById('clearMeasurementBtn');
            if (clearBtn) {
                clearBtn.style.display = 'block';
            }
        },
        
        drawShadowRange: function(c1, c2, h1, h2, latitude) {
            const maxShadowLength = Math.max(h1, h2) / Math.tan(Math.PI / 6);
            
            const direction = { x: c2.x - c1.x, y: c2.y - c1.y };
            const len = Math.hypot(direction.x, direction.y);
            if (len === 0) return;
            
            const normalX = -direction.y / len;
            const normalY = direction.x / len;
            
            const shadowPoints = [
                new THREE.Vector3(c1.x, 0.5, c1.y),
                new THREE.Vector3(c1.x + normalX * maxShadowLength, 0.5, c1.y + normalY * maxShadowLength),
                new THREE.Vector3(c2.x + normalX * maxShadowLength, 0.5, c2.y + normalY * maxShadowLength),
                new THREE.Vector3(c2.x, 0.5, c2.y)
            ];
            
            const shadowShape = new THREE.Shape();
            shadowShape.moveTo(shadowPoints[0].x, shadowPoints[0].z);
            shadowPoints.forEach((p, i) => {
                if (i > 0) shadowShape.lineTo(p.x, p.z);
            });
            shadowShape.closePath();
            
            const shadowGeo = new THREE.ShapeGeometry(shadowShape);
            const shadowMat = new THREE.MeshBasicMaterial({
                color: CONFIG.MEASUREMENT.HIGHLIGHT_COLOR,
                transparent: true,
                opacity: CONFIG.MEASUREMENT.HIGHLIGHT_OPACITY,
                side: THREE.DoubleSide
            });
            const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
            shadowMesh.rotation.x = -Math.PI / 2;
            this.measurementGroup.add(shadowMesh);
        }
    };

    // ========== 四季日照对比分屏 ==========
    SeasonsView = {
        enabled: false,
        views: [],
        animationId: null,
        isPlaying: false,
        currentTime: 10,
        originalScene: null,
        originalCamera: null,
        originalRenderer: null,
        buildingsGroup: null,
        container: null,
        controlsRef: null,
        
        init: function(originalScene, originalCamera, originalRenderer, buildingsGroup, controls) {
            this.originalScene = originalScene;
            this.originalCamera = originalCamera;
            this.originalRenderer = originalRenderer;
            this.buildingsGroup = buildingsGroup;
            this.container = document.getElementById('canvas-container');
            this.controlsRef = controls;
        },
        
        enable: function() {
            if (this.enabled) return;
            this.enabled = true;
            this.createQuadView();
            this.syncCameras();
        },
        
        disable: function() {
            if (!this.enabled) return;
            this.enabled = false;
            this.stopAnimation();
            this.destroyQuadView();
            this.originalRenderer.setSize(window.innerWidth, window.innerHeight);
        },
        
        createQuadView: function() {
            this.originalRenderer.domElement.style.display = 'none';
            
            const quadContainer = document.createElement('div');
            quadContainer.id = 'quad-view-container';
            quadContainer.style.cssText = `
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                display: grid;
                grid-template-columns: 1fr 1fr;
                grid-template-rows: 1fr 1fr;
                gap: 2px;
                background: #333;
                z-index: 5;
            `;
            this.container.appendChild(quadContainer);
            
            this.views = [];
            const self = this;
            
            CONFIG.SEASONS_VIEW.SEASONS.forEach(function(season, index) {
                const viewDiv = document.createElement('div');
                viewDiv.className = 'season-view';
                viewDiv.style.cssText = `
                    position: relative;
                    overflow: hidden;
                    background: #1a1a2e;
                `;
                
                const label = document.createElement('div');
                label.className = 'season-label';
                label.textContent = season.label;
                label.style.cssText = `
                    position: absolute;
                    top: 10px;
                    left: 10px;
                    background: rgba(0,0,0,0.7);
                    color: white;
                    padding: 5px 12px;
                    border-radius: 4px;
                    font-size: 14px;
                    font-weight: bold;
                    z-index: 10;
                `;
                viewDiv.appendChild(label);
                
                quadContainer.appendChild(viewDiv);
                
                const renderer = new THREE.WebGLRenderer({ antialias: true });
                renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
                renderer.shadowMap.enabled = true;
                renderer.shadowMap.type = THREE.PCFSoftShadowMap;
                viewDiv.appendChild(renderer.domElement);
                
                const camera = new THREE.PerspectiveCamera(
                    self.originalCamera.fov,
                    1,
                    self.originalCamera.near,
                    self.originalCamera.far
                );
                camera.position.copy(self.originalCamera.position);
                camera.lookAt(0, 0, 0);
                
                const scene = self.createSeasonScene(season.declination);
                
                self.views.push({
                    renderer: renderer,
                    camera: camera,
                    scene: scene,
                    declination: season.declination,
                    container: viewDiv
                });
            });
            
            this.updateViewSizes();
            
            window.addEventListener('resize', this.handleResize.bind(this));
        },
        
        handleResize: function() {
            this.updateViewSizes();
        },
        
        createSeasonScene: function(declination) {
            const scene = new THREE.Scene();
            scene.background = new THREE.Color(CONFIG.SCENE.BACKGROUND_COLOR);
            scene.fog = new THREE.Fog(CONFIG.SCENE.FOG_COLOR, CONFIG.SCENE.FOG_NEAR, CONFIG.SCENE.FOG_FAR);
            
            const ambient = new THREE.AmbientLight(
                CONFIG.LIGHTING.AMBIENT_COLOR,
                CONFIG.LIGHTING.AMBIENT_INTENSITY
            );
            scene.add(ambient);
            
            const sunLight = new THREE.DirectionalLight(0xffffff, CONFIG.LIGHTING.SUN_INTENSITY);
            sunLight.castShadow = true;
            sunLight.shadow.mapSize.width = 2048;
            sunLight.shadow.mapSize.height = 2048;
            sunLight.shadow.camera.near = 1;
            sunLight.shadow.camera.far = 1500;
            sunLight.shadow.camera.left = -500;
            sunLight.shadow.camera.right = 500;
            sunLight.shadow.camera.top = 500;
            sunLight.shadow.camera.bottom = -500;
            sunLight.shadow.bias = CONFIG.LIGHTING.SHADOW_BIAS;
            scene.add(sunLight);
            
            const planeGeo = new THREE.PlaneGeometry(4000, 4000);
            const planeMat = new THREE.MeshStandardMaterial({
                color: CONFIG.MATERIALS.GROUND_COLOR,
                roughness: 0.95,
                metalness: 0.0
            });
            const plane = new THREE.Mesh(planeGeo, planeMat);
            plane.rotation.x = -Math.PI / 2;
            plane.receiveShadow = true;
            scene.add(plane);
            
            const gridHelper = new THREE.GridHelper(2000, 100, 0xcfd8e3, 0xe9eff5);
            scene.add(gridHelper);
            
            const buildingsClone = this.buildingsGroup.clone();
            buildingsClone.traverse(function(child) {
                if (child.isMesh) {
                    child.castShadow = true;
                    child.receiveShadow = true;
                }
            });
            scene.add(buildingsClone);
            
            scene.userData.sunLight = sunLight;
            scene.userData.ambient = ambient;
            scene.userData.declination = declination;
            
            return scene;
        },
        
        updateViewSizes: function() {
            this.views.forEach(function(view) {
                const rect = view.container.getBoundingClientRect();
                view.renderer.setSize(rect.width, rect.height);
                view.camera.aspect = rect.width / rect.height;
                view.camera.updateProjectionMatrix();
            });
        },
        
        syncCameras: function() {
            const self = this;
            
            function syncAllCameras() {
                if (!self.enabled) return;
                self.views.forEach(function(view) {
                    view.camera.position.copy(self.originalCamera.position);
                    view.camera.quaternion.copy(self.originalCamera.quaternion);
                    view.camera.fov = self.originalCamera.fov;
                    view.camera.near = self.originalCamera.near;
                    view.camera.far = self.originalCamera.far;
                    view.camera.updateProjectionMatrix();
                });
            }
            
            syncAllCameras();
            
            if (this.controlsRef) {
                this.controlsRef.addEventListener('change', syncAllCameras);
            }
            
            this._syncCamerasHandler = syncAllCameras;
        },
        
        updateSunPosition: function(hour) {
            const self = this;
            const latitudeEl = document.getElementById('latitudeInput');
            const latitude = latitudeEl ? parseFloat(latitudeEl.value) : 36.65;
            
            this.views.forEach(function(view) {
                const sunLight = view.scene.userData.sunLight;
                const declination = view.scene.userData.declination;
                
                const sunPos = self.calculateSunPosition(hour, latitude, declination);
                if (sunPos) {
                    sunLight.position.set(sunPos.x * 500, sunPos.y * 500, sunPos.z * 500);
                    sunLight.target.position.set(0, 0, 0);
                }
            });
        },
        
        calculateSunPosition: function(hour, latitude, declination) {
            const rad = Math.PI / 180;
            const hAngle = (hour - 12) * 15 * rad;
            const lat = latitude * rad;
            const dec = declination * rad;
            
            const sinAlt = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hAngle);
            const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
            
            if (alt <= 0) return null;
            
            const cosAz = (sinAlt * Math.sin(lat) - Math.sin(dec)) / (Math.cos(alt) * Math.cos(lat));
            let az = Math.acos(Math.min(1, Math.max(-1, cosAz)));
            if (hour >= 12) az = -az;
            
            const y = Math.sin(alt);
            const r = Math.cos(alt);
            const x = r * Math.sin(az);
            const z = r * Math.cos(az);
            
            return new THREE.Vector3(x, y, z);
        },
        
        startAnimation: function() {
            if (this.isPlaying) return;
            this.isPlaying = true;
            this.currentTime = 6;
            this.animate();
        },
        
        stopAnimation: function() {
            this.isPlaying = false;
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
        },
        
        animate: function() {
            const self = this;
            if (!this.isPlaying || !this.enabled) return;
            
            this.currentTime += CONFIG.SEASONS_VIEW.ANIMATION_SPEED;
            if (this.currentTime > 18) this.currentTime = 6;
            
            this.updateSunPosition(this.currentTime);
            this.render();
            
            const timeText = document.getElementById('seasonsTimeText');
            if (timeText) {
                const h = Math.floor(this.currentTime);
                const m = Math.floor((this.currentTime - h) * 60);
                timeText.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
            }
            
            this.animationId = requestAnimationFrame(function() { self.animate(); });
        },
        
        render: function() {
            this.views.forEach(function(view) {
                view.renderer.render(view.scene, view.camera);
            });
        },
        
        destroyQuadView: function() {
            const quadContainer = document.getElementById('quad-view-container');
            if (quadContainer) {
                quadContainer.remove();
            }
            
            this.views.forEach(function(view) {
                view.renderer.dispose();
            });
            this.views = [];
            
            this.originalRenderer.domElement.style.display = 'block';
            window.removeEventListener('resize', this.handleResize.bind(this));
        }
    };

    // ========== 天气系统 ==========
    WeatherSystem = {
        currentWeather: 'sunny',
        particleSystem: null,
        particles: null,
        velocities: null,
        scene: null,
        sunLight: null,
        ambientLight: null,
        originalSunIntensity: null,
        originalAmbientIntensity: null,
        originalAmbientColor: null,
        originalBgColor: null,
        
        init: function(scene, sunLight, ambientLight) {
            this.scene = scene;
            this.sunLight = sunLight;
            this.ambientLight = ambientLight;
            this.originalSunIntensity = sunLight.intensity;
            this.originalAmbientIntensity = ambientLight.intensity;
            this.originalAmbientColor = ambientLight.color.getHex();
            this.originalBgColor = scene.background.getHex();
        },
        
        setWeather: function(weatherType) {
            if (!CONFIG.WEATHER.TYPES[weatherType]) return;
            
            this.currentWeather = weatherType;
            const config = CONFIG.WEATHER.TYPES[weatherType];
            
            this.sunLight.intensity = config.sunIntensity;
            this.ambientLight.intensity = config.ambientIntensity;
            this.ambientLight.color.setHex(config.ambientColor);
            this.scene.background.setHex(config.skyColor);
            
            if (config.fogDensity > 0) {
                if (!this.scene.fog || !(this.scene.fog instanceof THREE.FogExp2)) {
                    this.scene.fog = new THREE.FogExp2(config.fogColor, config.fogDensity);
                } else {
                    this.scene.fog.color.setHex(config.fogColor);
                    this.scene.fog.density = config.fogDensity;
                }
            } else {
                this.scene.fog = new THREE.Fog(CONFIG.SCENE.FOG_COLOR, CONFIG.SCENE.FOG_NEAR, CONFIG.SCENE.FOG_FAR);
            }
            
            this.updateParticles(config.particles);
            
            const weatherIndicator = document.getElementById('weatherIndicator');
            if (weatherIndicator) {
                weatherIndicator.textContent = config.name;
                weatherIndicator.className = 'weather-indicator weather-' + weatherType;
            }
        },
        
        updateParticles: function(particleConfig) {
            const self = this;
            
            if (this.particleSystem) {
                this.scene.remove(this.particleSystem);
                this.particleSystem.geometry.dispose();
                this.particleSystem.material.dispose();
                this.particleSystem = null;
                this.particles = null;
                this.velocities = null;
            }
            
            if (!particleConfig) return;
            
            const count = particleConfig.count;
            const geometry = new THREE.BufferGeometry();
            this.particles = new Float32Array(count * 3);
            this.velocities = new Float32Array(count);
            
            const area = CONFIG.WEATHER.PARTICLES.PARTICLE_AREA;
            
            for (let i = 0; i < count; i++) {
                this.particles[i * 3] = (Math.random() - 0.5) * area;
                this.particles[i * 3 + 1] = Math.random() * 300;
                this.particles[i * 3 + 2] = (Math.random() - 0.5) * area;
                this.velocities[i] = particleConfig.speed * (0.8 + Math.random() * 0.4);
            }
            
            geometry.setAttribute('position', new THREE.BufferAttribute(this.particles, 3));
            
            let material;
            if (particleConfig.type === 'rain') {
                material = new THREE.PointsMaterial({
                    color: 0xaaaacc,
                    size: CONFIG.WEATHER.PARTICLES.RAIN_SIZE,
                    transparent: true,
                    opacity: 0.6,
                    blending: THREE.AdditiveBlending
                });
            } else {
                material = new THREE.PointsMaterial({
                    color: 0xffffff,
                    size: CONFIG.WEATHER.PARTICLES.SNOW_SIZE,
                    transparent: true,
                    opacity: 0.8,
                    map: this.createSnowflakeTexture(),
                    blending: THREE.AdditiveBlending,
                    depthWrite: false
                });
            }
            
            this.particleSystem = new THREE.Points(geometry, material);
            this.particleSystem.userData.type = particleConfig.type;
            this.scene.add(this.particleSystem);
        },
        
        createSnowflakeTexture: function() {
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            
            const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
            gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
            gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
            
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, 32, 32);
            
            return new THREE.CanvasTexture(canvas);
        },
        
        update: function() {
            if (!this.particleSystem || !this.particles) return;
            
            var positions = this.particleSystem.geometry.attributes.position.array;
            var type = this.particleSystem.userData.type;
            var area = CONFIG.WEATHER.PARTICLES.PARTICLE_AREA;
            var time = Date.now();
            var count = this.velocities.length;
            
            for (var i = 0; i < count; i++) {
                positions[i * 3 + 1] -= this.velocities[i];
                
                if (type === 'snow') {
                    positions[i * 3] += Math.sin(time * 0.001 + i) * 0.2;
                    positions[i * 3 + 2] += Math.cos(time * 0.001 + i) * 0.2;
                } else if (type === 'rain') {
                    positions[i * 3] += Math.sin(time * 0.002 + i) * 0.05;
                }
                
                if (positions[i * 3 + 1] < 0) {
                    positions[i * 3 + 1] = 300;
                    positions[i * 3] = (Math.random() - 0.5) * area;
                    positions[i * 3 + 2] = (Math.random() - 0.5) * area;
                }
            }
            
            this.particleSystem.geometry.attributes.position.needsUpdate = true;
        },
        
        reset: function() {
            this.setWeather('sunny');
        }
    };

})();

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MeasurementTool: MeasurementTool, SeasonsView: SeasonsView, WeatherSystem: WeatherSystem };
}
