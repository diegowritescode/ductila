/*
 * <ductila-player>: shows a Ductila replay in any page (ADR-017).
 *
 *   <script src="https://HOST/player.js" async></script>
 *   <ductila-player replay="AbC123xyz0" lang="es"></ductila-player>
 *
 * Attributes:
 *   replay   short id of a stored replay, or
 *   data     the replay itself, as it appears after the # in a replay link
 *   lang     "es" or "en" (default "es")
 *   height   pixels (default 560)
 *   licence  licence key; on a licensed domain the player is shown without the attribution
 *
 * The run happens inside a frame served by Ductila, in its own worker: the host page shares
 * nothing with it, and the attribution cannot be removed from outside.
 */
(function () {
  if (customElements.get("ductila-player")) return;
  var origin = new URL(document.currentScript ? document.currentScript.src : location.href).origin;

  class DuctilaPlayer extends HTMLElement {
    static get observedAttributes() { return ["replay", "data", "lang", "height", "licence"]; }
    connectedCallback() { this.render(); }
    attributeChangedCallback() { if (this.isConnected) this.render(); }

    address() {
      var lang = this.getAttribute("lang") === "en" ? "en" : "es";
      var id = this.getAttribute("replay") || "";
      var data = this.getAttribute("data") || "";
      var key = this.getAttribute("licence");
      var query = key ? "?k=" + encodeURIComponent(key) : "";
      if (/^[A-Za-z0-9]{6,20}$/.test(id)) return origin + "/embed/" + lang + "/r/" + id + query;
      if (/^[A-Za-z0-9_-]+$/.test(data)) return origin + "/embed/" + lang + query + "#" + data;
      return null;
    }

    render() {
      var root = this.shadowRoot || this.attachShadow({ mode: "open" });
      var src = this.address();
      var height = Math.max(320, parseInt(this.getAttribute("height") || "", 10) || 560);
      root.textContent = "";
      var style = document.createElement("style");
      style.textContent = ":host{display:block;max-width:100%}iframe{display:block;width:100%;border:0;border-radius:10px}";
      root.appendChild(style);
      if (!src) return;
      var frame = document.createElement("iframe");
      frame.src = src;
      frame.height = String(height);
      frame.title = this.getAttribute("title") || "Ductila";
      frame.loading = "lazy";
      // The frame's request tells Ductila which site embeds it; a licence is checked against that.
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
      root.appendChild(frame);
    }
  }
  customElements.define("ductila-player", DuctilaPlayer);
})();
