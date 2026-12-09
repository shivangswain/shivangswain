/*
 * Loads what the first paint doesn't need once the page has painted, so none
 * of it competes with the page's own response: the web app manifest,
 * pwacompat on iPhone and iPad, and Cloudflare Web Analytics.
 *
 * pwacompat draws the launch image iOS and iPadOS show when the site opens
 * from the Home Screen, from site.webmanifest; other browsers read the
 * manifest themselves. public/assets/pwacompat.min.js is the v3.0.0 release of
 * github.com/shivangswain/pwacompat, pinned by the hash in its sri.json.
 *
 * Without JS there is no manifest, which only matters to installing the site.
 * build.ts strips comments by regex, so use only block or full-line ones.
 */

function append(parent: HTMLElement, tag: string, attributes: Record<string, string>): void {
	const element = document.createElement(tag);
	for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
	parent.append(element);
}

let done = false;

function afterPaint(): void {
	if (done) return;
	done = true;
	append(document.head, "link", { rel: "manifest", href: "/site.webmanifest", "data-pwacompat-splash-title": "false" });
	if (navigator.vendor.startsWith("Apple") && navigator.maxTouchPoints > 1 && !matchMedia("(display-mode: standalone)").matches) {
		append(document.head, "script", {
			src: "/assets/pwacompat.min.js",
			integrity: "sha384-vI0UkC1pINm3BfKxXOj838tHyqq/6yfcXf+mFxhBxPGJS2o2VgAtYpvQ6dYZeFYp",
			crossorigin: "anonymous",
		});
	}
	append(document.body, "script", {
		type: "module",
		src: "https://static.cloudflareinsights.com/beacon.min.js",
		"data-cf-beacon": '{"token":"a601344e5ecd4a4594c4107309d0313d"}',
	});
}

// After the largest contentful paint where browsers report it (Chromium; the
// load event can come before the first paint), else after the first frame
// that follows the load event. A page loaded in a background tab paints
// nothing, so 3s after load it runs regardless.
if (PerformanceObserver.supportedEntryTypes?.includes("largest-contentful-paint")) {
	new PerformanceObserver((_, observer) => {
		observer.disconnect();
		setTimeout(afterPaint);
	}).observe({ type: "largest-contentful-paint", buffered: true });
} else {
	addEventListener("load", () => requestAnimationFrame(() => setTimeout(afterPaint)), { once: true });
}
addEventListener("load", () => setTimeout(afterPaint, 3000), { once: true });
