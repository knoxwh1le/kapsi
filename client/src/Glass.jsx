import { useLayoutEffect, useId, useRef } from 'react'

// A displacement texture follows the signed distance to a rounded rectangle.
// The centre stays clear. Only the curved rim bends the backdrop.
export function Lens({ radius = 28, depth = 14 }) {
  const id = 'lens' + useId().replace(/[^a-z0-9]/gi, '')
  const ref = useRef()
  useLayoutEffect(() => {
    const host = ref.current.parentElement
    if (!CSS.supports('backdrop-filter', 'url(#' + id + ')')) return
    const img = ref.current.querySelector('feImage')
    const resize = new ResizeObserver(() => {
      const w = host.clientWidth,
        h = host.clientHeight
      if (!w || !h) return
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d'),
        map = ctx.createImageData(w, h)
      const r = Math.min(radius, w / 2, h / 2)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const dx = x + 0.5 - w / 2,
            dy = y + 0.5 - h / 2
          const ax = Math.max(0, Math.abs(dx) - w / 2 + r),
            ay = Math.max(0, Math.abs(dy) - h / 2 + r)
          const length = Math.hypot(ax, ay)
          const t = Math.max(0, 1 - (r - length) / depth)
          const k = length ? (Math.sin(t * t * 2.4) * 119) / length : 0
          const i = (y * w + x) * 4
          map.data[i] = 128 - Math.sign(dx) * ax * k
          map.data[i + 1] = 128 - Math.sign(dy) * ay * k
          map.data[i + 3] = 255
        }
      ctx.putImageData(map, 0, 0)
      img.setAttribute('href', canvas.toDataURL())
      host.style.setProperty('--lens', 'url(#' + id + ')')
    })
    resize.observe(host)
    return () => resize.disconnect()
  }, [id, depth, radius])
  return (
    <svg ref={ref} className="absolute pointer-events-none" width="0" height="0" aria-hidden="true">
      <defs>
        <filter id={id} colorInterpolationFilters="sRGB" x="0%" y="0%" width="100%" height="100%">
          <feImage result="rim" width="100%" height="100%" preserveAspectRatio="none" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="rim"
            scale={depth * 1.8}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  )
}

export function Wave({ front = false }) {
  const id = useId().replace(/[^a-z0-9]/gi, '')
  return (
    <svg
      aria-hidden="true"
      className={'wave ' + (front ? 'front' : '')}
      viewBox="0 0 1440 430"
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={id + 'a'} x1=".1" y1=".8" x2=".95" y2=".2">
          {[
            '#eefaff',
            '#99d6ff',
            '#faffff',
            '#6dbdff',
            '#3186fa',
            '#dcf7ff',
            '#82c6ff',
            '#fbfeff',
          ].map((color, i) => (
            <stop key={i} offset={i / 7} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id={id + 'b'} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#1575fa" />
          <stop offset=".25" stopColor="#76c4ff" />
          <stop offset=".43" stopColor="#f4ffff" />
          <stop offset=".5" stopColor="#8cd0ff" />
          <stop offset=".9" stopColor="#f6fbff" />
        </linearGradient>
      </defs>
      {front ? (
        <g>
          <path
            fill={'url(#' + id + 'a)'}
            d="M500 499 C960 470 1040 451 1220 362 S1430 287 1550 320 L1530 600H500Z"
          />
          <path
            fill="#e8f7ff"
            opacity=".75"
            d="M690 494 C950 417 1005 500 1240 375 S1460 340 1540 357V500Z"
          />
          <path
            fill="none"
            stroke="white"
            strokeWidth="3"
            d="M500 499 C960 470 1040 451 1220 362 S1430 287 1550 320"
          />
        </g>
      ) : (
        <g>
          <path
            fill={'url(#' + id + 'a)'}
            d="M-80 430 C150 303 400 502 675 303 C940 115 1120 186 1300 7 Q1440 -130 1540 -88V560H-90Z"
          />
          <path
            fill="#fff"
            opacity=".52"
            d="M-80 422 C240 337 383 518 675 303 S1167 147 1377 -77 C1220 177 860 149 703 311 S220 428 -80 462Z"
          />
          <path
            fill={'url(#' + id + 'b)'}
            opacity=".83"
            d="M-90 477 C370 273 577 537 827 230 C1003 20 1260 300 1530 51 V511H-90Z"
          />
          <path
            fill={'url(#' + id + 'a)'}
            d="M-30 461 C242 334 649 532 868 221 S1260 457 1540 -87 V540H-30Z"
          />
          <path
            fill="#fcffff"
            opacity=".7"
            d="M-120 467 Q83 383 331 417 C602 470 705 393 893 235 S1320 450 1540 25 C1290 530 1210 155 978 265 S700 550 -120 490Z"
          />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              d={
                'M-60 ' +
                (473 + i * 4) +
                ' C255 312 534 ' +
                (550 - i * 3) +
                ' 780 ' +
                (279 + i * 5) +
                ' S1240 ' +
                (425 - i * 4) +
                ' 1520 ' +
                (36 + i * 12)
              }
              stroke={i % 2 ? '#fff' : '#449eff'}
              opacity={0.68 - i * 0.09}
              strokeWidth={i === 1 ? 4 : 1.6}
              fill="none"
            />
          ))}
        </g>
      )}
    </svg>
  )
}
