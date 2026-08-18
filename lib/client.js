// Browser half of dsh-plugin-snake.
//
// Registered by the client module system as a cordis plugin body
// (`window.__ModuleLoader__.load`). It injects a floating button into the
// `shell.overlay` seat and opens a self-contained Snake game panel.
window.__ModuleLoader__.load({
  id: "dsh-plugin-snake",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;

    var React = require("react");

    // --- stylesheet ---------------------------------------------------------
    var css = [
      ".dsh-snake-fab{",
      "position:absolute;bottom:18px;right:18px;z-index:1;",
      "width:46px;height:46px;border-radius:50%;",
      "border:1px solid var(--dsw-alias-border-l1,#2f3540);",
      "background:var(--dsw-alias-bg-base,#1a1d24);",
      "color:var(--dsw-alias-label-primary,#e5e7eb);",
      "font-size:22px;line-height:1;cursor:pointer;",
      "display:flex;align-items:center;justify-content:center;",
      "box-shadow:0 6px 20px rgba(0,0,0,.45);",
      "transition:transform .12s ease, background .15s ease;",
      "}",
      ".dsh-snake-fab:hover{background:var(--dsw-alias-interactive-bg-hover,#22262e);}",
      ".dsh-snake-fab:active{transform:scale(.92);}",
      ".dsh-snake-panel{",
      "position:absolute;bottom:76px;right:18px;z-index:1;",
      "width:392px;max-width:calc(100vw - 36px);",
      "background:var(--dsw-alias-bg-base,#1a1d24);",
      "border:1px solid var(--dsw-alias-border-l1,#2f3540);",
      "border-radius:14px;",
      "box-shadow:0 18px 60px rgba(0,0,0,.55);",
      "padding:14px;",
      "color:var(--dsw-alias-label-primary,#e5e7eb);",
      "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;",
      "user-select:none;-webkit-user-select:none;",
      "}",
      ".dsh-snake-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;}",
      ".dsh-snake-title{font-size:15px;font-weight:700;}",
      ".dsh-snake-stats{display:flex;gap:10px;}",
      ".dsh-snake-stat{",
      "min-width:64px;text-align:center;",
      "background:var(--dsw-alias-bg-base,#22262e);border:1px solid var(--dsw-alias-border-l1,#2f3540);",
      "border-radius:8px;padding:4px 8px;",
      "}",
      ".dsh-snake-stat b{display:block;font-size:15px;color:#38bdf8;font-variant-numeric:tabular-nums;}",
      ".dsh-snake-stat span{font-size:10px;color:#9ca3af;letter-spacing:1px;}",
      ".dsh-snake-stage{position:relative;border-radius:10px;overflow:hidden;}",
      ".dsh-snake-canvas{display:block;width:100%;height:auto;background:#23272f;image-rendering:pixelated;touch-action:none;}",
      ".dsh-snake-veil{",
      "position:absolute;inset:0;background:rgba(15,17,21,.82);",
      "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;padding:16px;",
      "}",
      ".dsh-snake-veil h3{margin:0;font-size:18px;color:#4ade80;}",
      ".dsh-snake-veil p{margin:0;font-size:12px;color:#9ca3af;line-height:1.5;}",
      ".dsh-snake-btn{",
      "background:#38bdf8;color:#04121d;border:none;border-radius:8px;",
      "padding:8px 16px;font-size:13px;font-weight:600;cursor:pointer;margin-top:4px;",
      "}",
      ".dsh-snake-btn:hover{filter:brightness(1.1);}",
      ".dsh-snake-hint{margin-top:10px;font-size:11px;color:#6b7280;text-align:center;}",
      ".dsh-snake-close{",
      "background:none;border:none;color:#9ca3af;cursor:pointer;font-size:18px;line-height:1;padding:2px 4px;",
      "}",
      ".dsh-snake-close:hover{color:#e5e7eb;}",
    ].join("\n");

    var tagId = "dsh-plugin-snake/panel.css";
    if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
      var tag = document.createElement("style");
      tag.dataset.plugin = "dsh-plugin-snake";
      tag.dataset.pluginCss = tagId;
      tag.textContent = css;
      document.head.appendChild(tag);
    }

    // --- game constants -----------------------------------------------------
    var GRID = 20;         // pixels per cell
    var COLS = 18;         // columns
    var ROWS = 18;         // rows
    var BASE_SPEED = 140;  // initial move interval (ms)
    var MIN_SPEED = 70;    // fastest move interval

    function readBest() {
      try {
        return parseInt(localStorage.getItem("dsh_snake_best") || "0", 10) || 0;
      } catch (e) {
        return 0;
      }
    }
    function writeBest(v) {
      try {
        localStorage.setItem("dsh_snake_best", String(v));
      } catch (e) { /* ignore */ }
    }

    function initialGame() {
      return {
        snake: [
          { x: 8, y: 9 },
          { x: 7, y: 9 },
          { x: 6, y: 9 },
        ],
        dir: { x: 1, y: 0 },
        nextDir: { x: 1, y: 0 },
        food: { x: 12, y: 9 },
        score: 0,
        speed: BASE_SPEED,
      };
    }

    function placeFood(g) {
      while (true) {
        var fx = Math.floor(Math.random() * COLS);
        var fy = Math.floor(Math.random() * ROWS);
        var hit = g.snake.some(function (s) { return s.x === fx && s.y === fy; });
        if (!hit) { g.food = { x: fx, y: fy }; return; }
      }
    }

    function roundRect(c, x, y, w, h, r) {
      c.beginPath();
      c.moveTo(x + r, y);
      c.arcTo(x + w, y, x + w, y + h, r);
      c.arcTo(x + w, y + h, x, y + h, r);
      c.arcTo(x, y + h, x, y, r);
      c.arcTo(x, y, x + w, y, r);
      c.closePath();
    }

    function draw(canvas, g) {
      var c = canvas.getContext("2d");
      c.clearRect(0, 0, canvas.width, canvas.height);

      // checkerboard
      for (var r = 0; r < ROWS; r++) {
        for (var col = 0; col < COLS; col++) {
          c.fillStyle = (r + col) % 2 === 0 ? "#20242c" : "#23272f";
          c.fillRect(col * GRID, r * GRID, GRID, GRID);
        }
      }

      // food (pulsing)
      var pulse = 1 + Math.sin(Date.now() / 150) * 0.12;
      var fx = g.food.x * GRID + GRID / 2;
      var fy = g.food.y * GRID + GRID / 2;
      var fr = (GRID / 2 - 2) * pulse;
      c.fillStyle = "#f87171";
      c.beginPath();
      c.arc(fx, fy, fr, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#fecaca";
      c.beginPath();
      c.arc(fx - fr * 0.3, fy - fr * 0.3, fr * 0.3, 0, Math.PI * 2);
      c.fill();

      // snake
      for (var i = g.snake.length - 1; i >= 0; i--) {
        var s = g.snake[i];
        var isHead = i === 0;
        c.fillStyle = isHead ? "#a3e635" : "#4ade80";
        roundRect(c, s.x * GRID + 1, s.y * GRID + 1, GRID - 2, GRID - 2, 4);
        c.fill();
        if (isHead) {
          var cx = s.x * GRID + GRID / 2;
          var cy = s.y * GRID + GRID / 2;
          var ex = g.dir.x, ey = g.dir.y;
          var px = -ey, py = ex;
          c.fillStyle = "#0f1115";
          c.beginPath();
          c.arc(cx + ex * 3 + px * 3, cy + ey * 3 + py * 3, 2, 0, Math.PI * 2);
          c.arc(cx + ex * 3 - px * 3, cy + ey * 3 - py * 3, 2, 0, Math.PI * 2);
          c.fill();
        }
      }
    }

    // --- React component ----------------------------------------------------
    function SnakePanel() {
      var canvasRef = React.useRef(null);
      var gameRef = React.useRef(null);
      var timerRef = React.useRef(null);
      var touchRef = React.useRef(null);

      var _s = React.useState(false);       var open = _s[0]; var setOpen = _s[1];
      var _r = React.useState(false);       var running = _r[0]; var setRunning = _r[1];
      var _p = React.useState(false);       var paused = _p[0]; var setPaused = _p[1];
      var _o = React.useState(false);       var over = _o[0]; var setOver = _o[1];
      var _sc = React.useState(0);          var score = _sc[0]; var setScore = _sc[1];
      var _b = React.useState(readBest());  var best = _b[0]; var setBest = _b[1];

      function redraw() {
        var canvas = canvasRef.current;
        if (canvas && gameRef.current) draw(canvas, gameRef.current);
      }

      function clearTimer() {
        if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
      }

      function restartTimer() {
        clearTimer();
        timerRef.current = setInterval(step, gameRef.current.speed);
      }

      function gameOver() {
        clearTimer();
        setRunning(false);
        setOver(true);
        var g = gameRef.current;
        if (g.score > best) { setBest(g.score); writeBest(g.score); }
      }

      function step() {
        var g = gameRef.current;
        if (!g) return;
        g.dir = g.nextDir;
        var head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };
        if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) { gameOver(); return; }
        var body = g.snake.slice(0, g.snake.length - 1);
        if (body.some(function (s) { return s.x === head.x && s.y === head.y; })) { gameOver(); return; }

        g.snake.unshift(head);
        if (head.x === g.food.x && head.y === g.food.y) {
          g.score += 10;
          setScore(g.score);
          g.speed = Math.max(MIN_SPEED, BASE_SPEED - Math.floor(g.score / 50) * 8);
          placeFood(g);
          restartTimer();
        } else {
          g.snake.pop();
        }
        redraw();
      }

      function start() {
        gameRef.current = initialGame();
        setScore(0);
        setRunning(true);
        setPaused(false);
        setOver(false);
        redraw();
        restartTimer();
      }

      function togglePause() {
        if (!running) return;
        if (paused) { setPaused(false); restartTimer(); }
        else { setPaused(true); clearTimer(); }
      }

      function setDir(x, y) {
        if (!running) start();
        var g = gameRef.current;
        if (!g) return;
        if (x === -g.dir.x && y === -g.dir.y) return; // no 180-degree turn
        g.nextDir = { x: x, y: y };
      }

      function toggleOpen() {
        if (open) {
          clearTimer();
          setRunning(false);
          setPaused(false);
        }
        setOpen(!open);
      }

      function closePanel() {
        clearTimer();
        setRunning(false);
        setPaused(false);
        setOpen(false);
      }

      // redraw on pause/over transitions so the veil overlays a fresh frame
      React.useEffect(function () {
        redraw();
      }, [paused, over, open]);

      // keyboard controls while the panel is open
      React.useEffect(function () {
        if (!open) return;
        function onKey(e) {
          var el = e.target;
          if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
          var map = {
            ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, W: { x: 0, y: -1 },
            ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 }, S: { x: 0, y: 1 },
            ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, A: { x: -1, y: 0 },
            ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }, D: { x: 1, y: 0 },
          };
          if (map[e.key]) {
            e.preventDefault();
            e.stopPropagation();
            setDir(map[e.key].x, map[e.key].y);
          } else if (e.key === " " || e.code === "Space") {
            e.preventDefault();
            e.stopPropagation();
            togglePause();
          }
        }
        document.addEventListener("keydown", onKey, true);
        return function () { document.removeEventListener("keydown", onKey, true); };
      }, [open, running, paused]);

      // teardown
      React.useEffect(function () {
        return function () { clearTimer(); };
      }, []);

      // touch swipe on the canvas
      function onTouchStart(e) { touchRef.current = e.touches[0]; }
      function onTouchMove(e) {
        if (!touchRef.current) return;
        var t = e.touches[0];
        var dx = t.clientX - touchRef.current.clientX;
        var dy = t.clientY - touchRef.current.clientY;
        if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0);
        else setDir(0, dy > 0 ? 1 : -1);
        touchRef.current = t;
      }
      function onTouchEnd() { touchRef.current = null; }

      var veilText = !running && !over
        ? "方向键 / WASD 移动，空格暂停"
        : over
          ? "最终得分 " + score + " 分"
          : "已暂停 · 当前 " + score + " 分";
      var veilTitle = over ? "💀 游戏结束" : !running ? "🐍 贪吃蛇" : "⏸ 已暂停";
      var btnText = over ? "再来一局" : paused ? "继续" : !running ? "开始" : "";

      return React.createElement(
        React.Fragment,
        null,
        React.createElement("button", {
          className: "dsh-snake-fab",
          title: "贪吃蛇",
          "aria-label": open ? "关闭贪吃蛇" : "打开贪吃蛇",
          onClick: toggleOpen,
        }, "🐍"),
        open && React.createElement(
          "div",
          { className: "dsh-snake-panel" },
          React.createElement(
            "div",
            { className: "dsh-snake-head" },
            React.createElement("span", { className: "dsh-snake-title" }, "🐍 贪吃蛇"),
            React.createElement(
              "div",
              { className: "dsh-snake-stats" },
              React.createElement(
                "span",
                { className: "dsh-snake-stat" },
                React.createElement("span", null, "得分"),
                React.createElement("b", null, score)
              ),
              React.createElement(
                "span",
                { className: "dsh-snake-stat" },
                React.createElement("span", null, "最高"),
                React.createElement("b", null, best)
              )
            ),
            React.createElement("button", { className: "dsh-snake-close", onClick: closePanel, "aria-label": "关闭" }, "×")
          ),
          React.createElement(
            "div",
            { className: "dsh-snake-stage" },
            React.createElement("canvas", {
              ref: canvasRef,
              className: "dsh-snake-canvas",
              width: COLS * GRID,
              height: ROWS * GRID,
              onTouchStart: onTouchStart,
              onTouchMove: onTouchMove,
              onTouchEnd: onTouchEnd,
            }),
            (!running || paused || over) && React.createElement(
              "div",
              { className: "dsh-snake-veil" },
              React.createElement("h3", null, veilTitle),
              React.createElement("p", null, veilText),
              (!running || over) && React.createElement(
                "button",
                { className: "dsh-snake-btn", onClick: start },
                btnText
              ),
              paused && React.createElement(
                "button",
                { className: "dsh-snake-btn", onClick: togglePause },
                btnText
              )
            )
          ),
          React.createElement(
            "div",
            { className: "dsh-snake-hint" },
            "方向键 / WASD 移动 · 空格暂停 · 点击画布开始"
          )
        )
      );
    }

    // --- plugin body --------------------------------------------------------
    var inject = ["slots"];

    function apply(ctx) {
      ctx.slots.inject("shell.overlay", function () {
        return ctx.slots.register({
          name: "shell.overlay",
          id: "snake",
          order: 50,
        }, SnakePanel);
      });
    }

    exports.inject = inject;
    exports.apply = apply;
    return module.exports;
  }
});
