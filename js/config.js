/**
 * 全局配置文件
 * Global Configuration
 * 
 * @description 统一管理项目中的常量和配置项
 * @author Building Sunlight Simulator Team
 * @version 4.0.0
 */

const CONFIG = (function() {
    'use strict';

    return {
        // 应用信息
        APP: {
            NAME: 'Building Sunlight Simulator',
            VERSION: '4.0.0',
            AUTHOR: 'seanwong17'
        },

        // 默认值
        DEFAULTS: {
            LATITUDE: 36.65,           // 默认纬度（济南）
            CITY: '济南',              // 默认城市
            FLOORS: 18,                // 默认层数
            FLOOR_HEIGHT: 3,           // 默认层高（米）
            UNITS_PER_FLOOR: 2,        // 默认每层户数
            IS_THIS_COMMUNITY: true,   // 默认标记为本小区
            SCALE_DISTANCE: 50,        // 默认比例尺距离（米）
            TIME_HOUR: 10,             // 默认时间（小时）
            SEASON: -23.44,            // 默认季节（冬至）
            WEATHER: 'sunny'           // 默认天气
        },

        // 太阳赤纬角
        SOLAR_DECLINATION: {
            WINTER_SOLSTICE: -23.44,   // 冬至
            SPRING_EQUINOX: 0,         // 春分
            SUMMER_SOLSTICE: 23.44,    // 夏至
            AUTUMN_EQUINOX: 0          // 秋分
        },

        // 节气日期（近似值，用于显示）
        SOLAR_TERMS_DATES: {
            WINTER_SOLSTICE: '12-22',  // 冬至
            SPRING_EQUINOX: '03-20',   // 春分
            AUTUMN_EQUINOX: '09-23',   // 秋分
            SUMMER_SOLSTICE: '06-21'   // 夏至
        },

        // 时间范围
        TIME: {
            MIN_HOUR: 6,               // 最小时间（6:00）
            MAX_HOUR: 18,              // 最大时间（18:00）
            STEP: 0.05                 // 时间滑块步长
        },

        // 日照分析
        SUNLIGHT_ANALYSIS: {
            TIME_INTERVAL: 0.1,        // 固定6分钟间隔
            WINDOW_HEIGHT_OFFSET: 1.2, // 窗户高度偏移（米）
            FLOOR_HEIGHT_RATIO: 0.4,   // 楼层高度比例
            MAX_HOURS: 8,              // 热力图最大显示时长（小时）- 行业标准
            STANDARD_HOURS: 2          // 日照标准时长（小时）
        },

        // 3D 场景配置
        SCENE: {
            BACKGROUND_COLOR: 0xd8e8f5,    // 优化后的背景色（更柔和的蓝灰色）
            FOG_COLOR: 0xd8e8f5,
            FOG_NEAR: 120,
            FOG_FAR: 1500,
            CAMERA_FOV: 45,
            CAMERA_NEAR: 1,
            CAMERA_FAR: 5000,
            CAMERA_POSITION: { x: 200, y: 260, z: 320 }
        },

        // 光照配置
        LIGHTING: {
            SUN_INTENSITY: 0.9,
            AMBIENT_INTENSITY: 0.42,
            AMBIENT_COLOR: 0x9fb3c8,
            SHADOW_MAP_SIZE: 4096,
            SHADOW_BIAS: -0.0001,
            // 动态光照调整参数
            MIN_SUN_INTENSITY: 0.75,     // 最小太阳光强度（提高冬季亮度）
            MAX_SUN_INTENSITY: 0.85,     // 最大太阳光强度
            MIN_AMBIENT_INTENSITY: 0.35, // 最小环境光强度（提高冬季亮度）
            MAX_AMBIENT_INTENSITY: 0.45  // 最大环境光强度
        },

        // 材质配置
        MATERIALS: {
            GROUND_COLOR: 0xc8ddf0,        // 地面颜色调暗（从 0xe6f3ff 改为更深的蓝灰色）
            ROOF_COLOR: 0xe8eaed,          // 楼顶颜色也稍微调暗
            BUILDING_COLOR: 0x9fb0c4,
            BUILDING_ROUGHNESS: 0.6,       // 降低粗糙度，增加反射
            NEIGHBOR_COLOR: 0xb7c2cf,
            NEIGHBOR_OPACITY: 0.92
        },

        // 编辑器配置
        EDITOR: {
            CLOSE_EPSILON: 8,          // 闭合多边形的像素阈值
            SANITIZE_EPSILON: 0.75,    // 多边形净化的像素阈值
            MIN_POLYGON_POINTS: 3,     // 最小多边形点数
            ZOOM_SPEED: 0.1,           // 缩放速度
            MIN_ZOOM: 0.1,             // 最小缩放比例
            MAX_ZOOM: 10,              // 最大缩放比例
            CANVAS_PADDING: 40         // 画布边距
        },

        // 验证范围
        VALIDATION: {
            LATITUDE: { MIN: -90, MAX: 90 },
            FLOORS: { MIN: 1, MAX: 300 },
            FLOOR_HEIGHT: { MIN: 1, MAX: 20 },
            UNITS: { MIN: 1, MAX: 50 }
        },

        // 本地存储键名
        STORAGE_KEYS: {
            LANGUAGE: 'buildingSunlight_lang'
        },

        // ========== 楼间距测量配置 ==========
        MEASUREMENT: {
            LINE_COLOR: 0x00ff88,
            LINE_WIDTH: 3,
            LABEL_HEIGHT: 8,
            HIGHLIGHT_COLOR: 0xff6b6b,
            HIGHLIGHT_OPACITY: 0.3,
            MIN_COMPLIANCE_RATIO: 1.0
        },

        // ========== 四季分屏配置 ==========
        SEASONS_VIEW: {
            LAYOUT: 'quad',
            GAP: 10,
            SEASONS: [
                { name: 'winter', declination: -23.44, label: '冬至' },
                { name: 'spring', declination: 0, label: '春分' },
                { name: 'summer', declination: 23.44, label: '夏至' },
                { name: 'autumn', declination: 0, label: '秋分' }
            ],
            ANIMATION_SPEED: 0.02
        },

        // ========== 天气系统配置 ==========
        WEATHER: {
            TYPES: {
                sunny: {
                    name: '晴天',
                    sunIntensity: 0.9,
                    ambientIntensity: 0.42,
                    ambientColor: 0x9fb3c8,
                    fogDensity: 0,
                    fogColor: 0xd8e8f5,
                    particles: null,
                    skyColor: 0xd8e8f5
                },
                cloudy: {
                    name: '多云',
                    sunIntensity: 0.6,
                    ambientIntensity: 0.55,
                    ambientColor: 0xb8c5d4,
                    fogDensity: 0.0008,
                    fogColor: 0xc8d4e0,
                    particles: null,
                    skyColor: 0xc8d4e0
                },
                overcast: {
                    name: '阴天',
                    sunIntensity: 0.3,
                    ambientIntensity: 0.65,
                    ambientColor: 0x9aa5b0,
                    fogDensity: 0.0012,
                    fogColor: 0xa8b5c2,
                    particles: null,
                    skyColor: 0xa8b5c2
                },
                rainy: {
                    name: '雨天',
                    sunIntensity: 0.2,
                    ambientIntensity: 0.5,
                    ambientColor: 0x7a8a9a,
                    fogDensity: 0.002,
                    fogColor: 0x8899aa,
                    particles: { type: 'rain', count: 5000, speed: 15 },
                    skyColor: 0x8899aa
                },
                snowy: {
                    name: '雪天',
                    sunIntensity: 0.5,
                    ambientIntensity: 0.7,
                    ambientColor: 0xd0d8e0,
                    fogDensity: 0.001,
                    fogColor: 0xe0e8f0,
                    particles: { type: 'snow', count: 3000, speed: 2 },
                    skyColor: 0xe0e8f0
                }
            },
            PARTICLES: {
                RAIN_SIZE: 0.5,
                SNOW_SIZE: 1.0,
                PARTICLE_AREA: 800
            }
        }
    };
})();

// 兼容 CommonJS 模块系统
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}
