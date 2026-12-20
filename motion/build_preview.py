"""Build motion-preview.html from index.html: the hero section is replaced by the
scroll-driven motion section; the rest of the home page stays as it is.
Run from the repo root:  python3 motion/build_preview.py
The preview is noindex, has no canonical or structured data, is not in the sitemap
and nothing on the site links to it."""
import re, hashlib

SCENES = [
    # id, key frame for the static fallback, kicker, title, subtitle
    ('s1', 39, None, 'Your chauffeur is here', 'Black Escalade or similar'),
    ('s2', 39, '02 &middot; Welcome', 'Step inside', 'Leather, quiet, spotless'),
    ('s3', 24, '03 &middot; Details', 'Every detail ready', 'Water, chargers, child seats'),
    ('s4', 39, '04 &middot; Luggage', 'Room for everyone', 'Up to 6 guests &amp; luggage'),
    ('s5', 39, '05 &middot; Your flight', 'We track your flight', '60 min free waiting'),
    ('s6', 20, '06 &middot; Price', 'Flat rate. No surge.', 'SAN from $60 &middot; LAX $375'),
]
DOT_LABELS = ['Arrival', 'Step inside', 'Details', 'Luggage', 'Flight tracking', 'Flat rate', 'Book']

BADGE = ('<a href="https://apps.apple.com/us/app/id6833778131" class="app-badge" target="_blank" rel="noopener" '
         'data-cta="app-motion" aria-label="Download on the App Store">'
         '<img src="web-photos/app-store-badge-en.svg" alt="Download on the App Store" width="120" height="40"></a>')


def copy_block(i, kicker, title, sub, static=False):
    # Scene 1 carries the page's H1 as its kicker, so the home page keeps its heading.
    h = 'div' if static else 'h1'
    k = (f'<{h} class="motion-kicker">Black Car Service in San Diego</{h}>' if kicker is None
         else f'<div class="motion-kicker">{kicker}</div>')
    tag = 'p' if static else 'h2'
    return (f'<div class="motion-scene-copy">{k}'
            f'<{tag} class="motion-title">{title}</{tag}>'
            f'<p class="motion-sub">{sub}</p></div>')


def final_block():
    return ('<div class="motion-kicker" style="justify-content:center">Book</div>'
            '<h2 class="motion-title">Book your ride</h2>'
            '<p class="motion-sub">Flat rate, confirmed within 15 minutes</p>'
            '<div class="motion-final-actions">'
            '<a href="booking.html" class="btn btn-primary btn-lg" data-cta="book-motion">Book Your Ride</a>'
            f'{BADGE}</div>'
            '<span class="motion-final-phone">or call <a href="tel:+16193945340" data-cta="call-motion">(619) 394-5340</a></span>')


def section():
    copies = ''.join(copy_block(i, k, t, s) for i, (_, _, k, t, s) in enumerate(SCENES))
    dots = ''.join(f'<button class="motion-dot" type="button" aria-label="{l}"></button>' for l in DOT_LABELS)
    statics = ''
    for i, (sid, kf, k, t, s) in enumerate(SCENES):
        statics += (f'<div class="motion-static-scene"><picture>'
                    f'<source media="(orientation: portrait)" srcset="motion/m/{sid}/{kf:02d}.webp">'
                    f'<img src="motion/d/{sid}/{kf:02d}.webp" alt="" loading="{"eager" if i == 0 else "lazy"}" decoding="async">'
                    f'</picture><div class="motion-shade"></div>'
                    f'<div class="motion-copy">{copy_block(i, k, t, s, static=True)}</div></div>')
    return f'''<!-- ══════════════════════════ MOTION HERO (prototype) ══════════════════════════ -->
<section class="motion" id="motion" aria-label="A ride with Pacific Elite Rides">
  <div class="motion-sticky">
    <canvas class="motion-canvas" aria-hidden="true"></canvas>
    <div class="motion-shade"></div>
    <div class="motion-dim"></div>
    <div class="motion-copy">{copies}</div>
    <div class="motion-final"><div>{final_block()}</div></div>
    <nav class="motion-dots" aria-label="Scenes">{dots}</nav>
    <div class="motion-price"><span><strong>SAN</strong> from $60 &middot; <strong>LAX</strong> $375</span><a href="booking.html" class="btn btn-primary" data-cta="book-motion-chip">Book Now</a></div>
    <div class="motion-hint">Scroll</div>
  </div>
  <div class="motion-static">{statics}<div class="motion-static-final">{final_block()}</div></div>
</section>

'''


def main():
    s = open('index.html', encoding='utf8').read()
    # head: preview, not for search
    s = re.sub(r'<title>.*?</title>', '<title>Motion Preview | Pacific Elite Rides</title>', s, count=1)
    s = re.sub(r'\s*<link rel="canonical"[^>]*>', '', s)
    s = re.sub(r'\s*<link rel="alternate" hreflang[^>]*>', '', s)
    s = re.sub(r'\s*<meta property="og:url"[^>]*>', '', s)
    s = re.sub(r'\s*<meta name="robots"[^>]*>', '', s)
    s = re.sub(r'\s*<script type="application/ld\+json">.*?</script>', '', s, flags=re.S)
    s = re.sub(r'\s*<meta name="apple-itunes-app"[^>]*>', '', s)
    ver = {f: hashlib.md5(open(f'motion/motion.{f}', 'rb').read()).hexdigest()[:8] for f in ('css', 'js')}
    head_add = ('\n  <meta name="robots" content="noindex, nofollow"/>'
                '\n  <link rel="preload" as="image" href="motion/m/s1/00.webp" media="(orientation: portrait)"/>'
                '\n  <link rel="preload" as="image" href="motion/d/s1/00.webp" media="(orientation: landscape)"/>'
                f'\n  <link rel="stylesheet" href="motion/motion.css?v={ver["css"]}"/>\n</head>')
    s = s.replace('</head>', head_add, 1)
    # hero -> motion section
    a = s.index('<section class="hero" id="home">')
    b = s.index('<!-- ══════════════════════════ BLACK CAR INTRO')
    s = s[:a] + section() + s[b:]
    # phone bottom bar: Book and the price stay in view
    s = s.replace('<a href="booking.html" class="fb-quote" data-cta="quote-bar"><span class="lang-en">Quote</span><span class="lang-es">Cotizar</span></a>',
                  '<a href="booking.html" class="fb-quote" data-cta="quote-bar"><span class="lang-en">Book &middot; from $60</span><span class="lang-es">Reservar &middot; desde $60</span></a>')
    s = s.replace('</body>', f'<script src="motion/motion.js?v={ver["js"]}" defer></script>\n</body>', 1)
    assert s.count('<h1') == 1, s.count('<h1')
    open('motion-preview.html', 'w', encoding='utf8').write(s)
    print('motion-preview.html', len(s))


if __name__ == '__main__':
    main()
