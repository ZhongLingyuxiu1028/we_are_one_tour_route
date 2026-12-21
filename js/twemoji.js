// js/twemoji.js
// 将页面上的 emoji 字符统一渲染为自托管 Twemoji SVG（lib/twemoji/svg/），
// 消除不同系统 emoji 字体（Segoe / Apple / Noto）造成的显示差异。
// 资源子集由 tools/fetch-twemoji.mjs 生成；新增含 emoji 的内容后重跑该脚本补图。
// manifest.js（清单）+ 空闲预热：部署环境首次加载 SVG 有网络延迟，
// 不预热会出现「原生字符 → 替换 img → SVG 到货」的可见闪烁。

(function () {
    'use strict';

    var OPTIONS = {
        base: 'lib/twemoji/',
        folder: 'svg',
        ext: '.svg',
        className: 'twe'
    };

    // 预热：把全部子集 SVG 提前拉进浏览器缓存（约百个文件共 100KB 级），
    // 之后 twemoji.parse 创建的 img 直接命中缓存，切换瞬时完成
    function warmCache() {
        var list = window.TWEMOJI_SVGS || [];
        for (var i = 0; i < list.length; i++) {
            new Image().src = OPTIONS.base + OPTIONS.folder + '/' + list[i];
        }
    }

    // 等 window load（不与地图/字体等关键资源抢带宽）再在空闲时段预热
    function scheduleWarm() {
        if (!window.TWEMOJI_SVGS || !window.TWEMOJI_SVGS.length) return;
        var run = function () {
            if (window.requestIdleCallback) window.requestIdleCallback(warmCache, { timeout: 3000 });
            else setTimeout(warmCache, 800);
        };
        if (document.readyState === 'complete') run();
        else window.addEventListener('load', run);
    }

    function parse(root) {
        if (window.twemoji && root) {
            try { twemoji.parse(root, OPTIONS); } catch (e) { /* 静默降级为原生 emoji */ }
        }
    }

    // 供动态渲染后手动补渲染：window.renderTwemoji(el)
    window.renderTwemoji = parse;

    function init() {
        parse(document.body);
        scheduleWarm();

        // 监听后续 DOM 变化：tab 异步加载内容、i18n 切换、ECharts tooltip、
        // 爱心特效等动态插入的 emoji 一并渲染
        var observer = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var m = mutations[i];
                if (m.type === 'characterData' && m.target.parentNode) {
                    parse(m.target.parentNode);
                } else if (m.type === 'childList' && m.addedNodes.length) {
                    for (var j = 0; j < m.addedNodes.length; j++) {
                        var n = m.addedNodes[j];
                        if (n.nodeType !== 1) { if (n.parentNode) parse(n.parentNode); continue; }
                        // 跳过 twemoji 自身插入的图片，避免无谓重入
                        if (n.tagName === 'IMG' && n.className === 'twe') continue;
                        if (n.isConnected) parse(n);
                    }
                }
            }
        });
        observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
