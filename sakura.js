/* ════════════════════════════════════════════════════════════════
   樱花主题动效：背景花瓣飘落 + 鼠标点击处花瓣散开
   ────────────────────────────────────────────────────────────────
   由宿主以 <script defer> 注入。渲染优先用宿主全局加载的 PixiJS v8
   （index.html 已引入 lib/pixi.min.js），不可用时回退 Canvas 2D。

   两层画布（都不拦截鼠标）：
   - sk-bg：内容之下，承载持续的飘落花瓣
   - sk-fx：内容之上，承载点击散开特效
   ════════════════════════════════════════════════════════════════ */
(function () {
    'use strict';
    if (window.sakuraUi) return;

    var REDUCED = !!(window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    // 花瓣色：白 → 浅粉 → 樱粉
    var TINTS = [0xffffff, 0xffe9f0, 0xffd0de, 0xf9b0c6, 0xf28fb2];
    var PETAL_SIZE = 64;

    var petalCanvas = null;
    var bg = null;
    var fx = null;
    var stopped = false;

    /* ── 花瓣贴图（Canvas 绘制，带缺口的樱瓣 + 中脉） ─────────── */
    function makePetalCanvas() {
        var c = document.createElement('canvas');
        c.width = PETAL_SIZE;
        c.height = PETAL_SIZE;
        var g = c.getContext('2d');
        if (!g) return null;

        var grad = g.createLinearGradient(8, 6, 56, 58);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.55, 'rgba(255,216,230,1)');
        grad.addColorStop(1, 'rgba(246,170,196,1)');
        g.fillStyle = grad;

        g.beginPath();
        g.moveTo(32, 60);
        g.bezierCurveTo(8, 44, 6, 18, 22, 8);
        g.bezierCurveTo(28, 13, 30, 17, 32, 22); // 瓣尖缺口
        g.bezierCurveTo(34, 17, 36, 13, 42, 8);
        g.bezierCurveTo(58, 18, 56, 44, 32, 60);
        g.closePath();
        g.fill();

        g.strokeStyle = 'rgba(232,119,158,.32)';
        g.lineWidth = 1.2;
        g.beginPath();
        g.moveTo(32, 24);
        g.lineTo(32, 55);
        g.stroke();

        return c;
    }

    /* ── 图层 ─────────────────────────────────────────────────── */
    function createLayer(zIndex, className) {
        var canvas = document.createElement('canvas');
        canvas.className = 'sk-layer ' + className;
        canvas.style.zIndex = String(zIndex);
        document.body.appendChild(canvas);
        return {
            canvas: canvas,
            w: window.innerWidth,
            h: window.innerHeight,
            particles: [],
            app: null,      // PixiJS Application
            tex: null,      // PixiJS Texture
            sprites: null,  // Map<particle, Sprite>
            ctx: null,      // Canvas 2D 回退
            dpr: Math.min(2, window.devicePixelRatio || 1)
        };
    }

    function resizeLayer(layer) {
        layer.w = window.innerWidth;
        layer.h = window.innerHeight;
        if (layer.app) {
            layer.app.renderer.resize(layer.w, layer.h);
            return;
        }
        layer.canvas.width = Math.round(layer.w * layer.dpr);
        layer.canvas.height = Math.round(layer.h * layer.dpr);
    }

    /* ── 粒子 ─────────────────────────────────────────────────── */
    function ambientCount(layer) {
        return Math.max(26, Math.min(110, Math.round(layer.w * layer.h / 15000)));
    }

    function spawnAmbient(layer, initial) {
        layer.particles.push({
            x: Math.random() * layer.w,
            y: initial ? Math.random() * layer.h : -30 - Math.random() * layer.h * 0.25,
            vx: 0.35 + Math.random() * 0.95,
            vy: 0.55 + Math.random() * 1.15,
            vr: (Math.random() - 0.5) * 0.05,
            rot: Math.random() * Math.PI * 2,
            sway: 16 + Math.random() * 42,
            phase: Math.random() * Math.PI * 2,
            freq: 0.5 + Math.random() * 1.1,
            scale: 0.26 + Math.random() * 0.58,
            alpha: 0.5 + Math.random() * 0.42,
            curAlpha: 0,
            tint: TINTS[(Math.random() * TINTS.length) | 0],
            burst: false,
            life: 0,
            maxLife: 0,
            dead: false
        });
    }

    function step(layer, dt) {
        var k = Math.min(dt, 0.05) * 60; // 归一到 60fps 步长
        var list = layer.particles;

        for (var i = list.length - 1; i >= 0; i--) {
            var p = list[i];
            p.life += dt;

            if (p.burst) {
                p.vy += 0.14 * k;                 // 轻微重力
                p.vx *= Math.pow(0.985, k);
                p.vy *= Math.pow(0.99, k);
                p.x += p.vx * k;
                p.y += p.vy * k;
                p.rot += p.vr * k;

                var left = 1 - p.life / p.maxLife;
                if (left <= 0) {
                    p.dead = true;
                    list.splice(i, 1);
                    continue;
                }
                p.curAlpha = p.alpha * Math.min(1, left * 1.6);
                continue;
            }

            p.phase += p.freq * dt;
            p.x += (p.vx + Math.sin(p.phase) * p.sway * 0.02) * k;
            p.y += p.vy * k;
            p.rot += p.vr * k;
            p.curAlpha = p.alpha;

            if (p.y > layer.h + 40) {
                p.y = -40;
                p.x = Math.random() * layer.w;
            }
            if (p.x > layer.w + 40) p.x = -40;
            if (p.x < -40) p.x = layer.w + 40;
        }
    }

    /* ── PixiJS 渲染 ─────────────────────────────────────────── */
    function initPixi(layer) {
        if (typeof PIXI === 'undefined') return Promise.resolve(false);
        try {
            var app = new PIXI.Application();
            return app.init({
                canvas: layer.canvas,
                width: layer.w,
                height: layer.h,
                backgroundAlpha: 0,
                antialias: true,
                resolution: layer.dpr,
                autoDensity: true
            }).then(function () {
                layer.app = app;
                layer.tex = PIXI.Texture.from(petalCanvas);
                layer.sprites = new Map();
                return true;
            }).catch(function () {
                layer.app = null;
                return false;
            });
        } catch (e) {
            layer.app = null;
            return Promise.resolve(false);
        }
    }

    function syncPixi(layer) {
        var app = layer.app;
        if (!app) return;

        for (var i = 0; i < layer.particles.length; i++) {
            var p = layer.particles[i];
            var s = layer.sprites.get(p);
            if (!s) {
                s = new PIXI.Sprite(layer.tex);
                s.anchor.set(0.5);
                s.tint = p.tint;
                app.stage.addChild(s);
                layer.sprites.set(p, s);
            }
            s.position.set(p.x, p.y);
            s.rotation = p.rot || 0;
            s.alpha = p.curAlpha;
            s.scale.set(p.scale);
        }

        layer.sprites.forEach(function (sprite, p) {
            if (!p.dead) return;
            app.stage.removeChild(sprite);
            sprite.destroy();
            layer.sprites.delete(p);
        });
    }

    /* ── Canvas 2D 回退 ──────────────────────────────────────── */
    function init2d(layer) {
        layer.ctx = layer.canvas.getContext('2d');
        resizeLayer(layer);
    }

    function draw2d(layer) {
        var g = layer.ctx;
        if (!g) return;

        g.setTransform(layer.dpr, 0, 0, layer.dpr, 0, 0);
        g.clearRect(0, 0, layer.w, layer.h);

        for (var i = 0; i < layer.particles.length; i++) {
            var p = layer.particles[i];
            var size = PETAL_SIZE * p.scale;
            g.save();
            g.translate(p.x, p.y);
            g.rotate(p.rot || 0);
            g.globalAlpha = p.curAlpha;
            g.drawImage(petalCanvas, -size / 2, -size / 2, size, size);
            g.restore();
        }
    }

    /* ── 点击散开 ─────────────────────────────────────────────── */
    function burst(x, y) {
        if (!fx || stopped) return;

        var n = 16 + ((Math.random() * 9) | 0);
        for (var i = 0; i < n; i++) {
            var ang = Math.random() * Math.PI * 2;
            var speed = 2 + Math.random() * 5.2;
            fx.particles.push({
                x: x,
                y: y,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed - 1.4,
                vr: (Math.random() - 0.5) * 0.26,
                rot: Math.random() * Math.PI * 2,
                sway: 0,
                phase: 0,
                freq: 0,
                scale: 0.24 + Math.random() * 0.5,
                alpha: 0.92,
                curAlpha: 0.92,
                tint: TINTS[(Math.random() * TINTS.length) | 0],
                burst: true,
                life: 0,
                maxLife: 0.9 + Math.random() * 0.7,
                dead: false
            });
        }
    }

    /* ── 主题激活判定 ─────────────────────────────────────────────
       本插件在宿主「设置 → 界面主题」中注册了 sakura-day / sakura-night，
       由宿主切换并通过 html[data-theme] 告知。只有这两个主题生效时才创建花瓣层，
       切到其他主题立即销毁，避免插件样式/动效污染别的主题。 */
    var ACTIVE_PREFIX = 'sakura-';
    var resizeHandler = null;
    var pointerHandler = null;

    function currentTheme() {
        return (document.documentElement.dataset.theme || '').toLowerCase();
    }

    function isActive() {
        return currentTheme().indexOf(ACTIVE_PREFIX) === 0;
    }

    /* ── 挂载 ─────────────────────────────────────────────────── */
    function startLoop() {
        var last = performance.now();

        function frame(now) {
            if (stopped) return;
            var dt = (now - last) / 1000;
            last = now;

            if (!document.hidden) {
                step(bg, dt);
                step(fx, dt);
                if (bg.app) syncPixi(bg); else draw2d(bg);
                if (fx.app) syncPixi(fx); else draw2d(fx);
            }
            window.requestAnimationFrame(frame);
        }

        window.requestAnimationFrame(frame);
    }

    function fillAmbient() {
        var target = ambientCount(bg);
        while (bg.particles.length < target) spawnAmbient(bg, true);
    }

    function mountLayers() {
        if (!document.body || bg) return;

        petalCanvas = petalCanvas || makePetalCanvas();
        if (!petalCanvas) return;

        stopped = false;
        bg = createLayer(0, 'sk-bg');
        fillAmbient();

        // 减少动态效果：只画一帧静态花瓣，不启动循环、不响应点击散开
        if (REDUCED) {
            for (var i = 0; i < bg.particles.length; i++) bg.particles[i].curAlpha = bg.particles[i].alpha;

            initPixi(bg).then(function () {
                if (!bg) return;
                if (!bg.app) init2d(bg);
                if (bg.app) syncPixi(bg); else draw2d(bg);
            });

            resizeHandler = function () {
                if (!bg) return;
                resizeLayer(bg);
                fillAmbient();
                if (bg.app) syncPixi(bg); else draw2d(bg);
            };
            window.addEventListener('resize', resizeHandler);
            return;
        }

        fx = createLayer(9990, 'sk-fx');

        Promise.all([initPixi(bg), initPixi(fx)]).then(function () {
            if (!bg || !fx) return;
            if (!bg.app) init2d(bg);
            if (!fx.app) init2d(fx);
            startLoop();
        });

        resizeHandler = function () {
            if (!bg || !fx) return;
            resizeLayer(bg);
            resizeLayer(fx);
            fillAmbient();
        };
        window.addEventListener('resize', resizeHandler);

        pointerHandler = function (e) {
            burst(e.clientX, e.clientY);
        };
        window.addEventListener('pointerdown', pointerHandler, true);
    }

    /** 销毁花瓣层（切到非樱花主题时调用），恢复宿主原本的界面。 */
    function unmountLayers() {
        stopped = true;
        if (resizeHandler) {
            window.removeEventListener('resize', resizeHandler);
            resizeHandler = null;
        }
        if (pointerHandler) {
            window.removeEventListener('pointerdown', pointerHandler, true);
            pointerHandler = null;
        }
        [bg, fx].forEach(function (layer) {
            if (!layer) return;
            if (layer.app) {
                try { layer.app.destroy(false); } catch (e) { /* Pixi 上下文可能已失效 */ }
            }
            if (layer.canvas && layer.canvas.parentNode)
                layer.canvas.parentNode.removeChild(layer.canvas);
        });
        bg = null;
        fx = null;
    }

    /** 按当前主题开关花瓣层；主题切换由宿主写 html[data-theme] 触发。 */
    function sync() {
        if (isActive()) mountLayers();
        else unmountLayers();
    }

    window.sakuraUi = {
        ping: function () { return true; },
        burst: burst,
        isActive: isActive,
        getTheme: currentTheme,
        isReducedMotion: function () { return REDUCED; }
    };

    function boot() {
        sync();
        // 主题切换只改 html[data-theme]，用属性观察器同步开关（不依赖宿主回调）
        new MutationObserver(sync).observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['data-theme']
        });
        if (!bg && !document.body) document.addEventListener('DOMContentLoaded', sync);
    }

    if (document.body) boot();
    else document.addEventListener('DOMContentLoaded', boot);
})();
