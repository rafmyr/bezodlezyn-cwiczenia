// Aplikacja (Tailwind v4, Next.js 16) wymaga Safari/WebKit 16.4+. Starsze
// przeglądarki (np. iPad na iOS 12, także Chrome, bo na iOS to ten sam
// silnik WebKit) ignorują style w @layer i kolory oklch, więc ikony SVG
// bez rozmiaru rozlewają się na cały ekran, a skrypty strony się nie
// uruchamiają. Taką przeglądarkę wykrywamy skryptem w ES5 jeszcze przed
// wyrenderowaniem treści i zamiast zepsutej aplikacji pokazujemy czytelny
// komunikat. Style są celowo poza @layer i w hex, żeby zadziałały wszędzie.

import { S } from '@/lib/strings.pl'

const DETECT_SCRIPT = `(function(){var d=document.documentElement;try{var ok=!!(window.CSS&&CSS.supports&&CSS.supports('color','oklch(0 0 0)')&&typeof window.CSSLayerBlockRule!=='undefined'&&typeof [].at==='function');if(!ok)d.className+=' legacy-browser'}catch(e){d.className+=' legacy-browser'}})();`

const LEGACY_CSS = `
html.legacy-browser,html.legacy-browser body{background:#fafafa!important;color:#1a1a1a!important}
html.legacy-browser body>*{display:none!important}
html.legacy-browser body>#legacy-browser{display:block!important}
#legacy-browser{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:17px;line-height:1.55;max-width:36em;margin:0 auto;padding:48px 24px}
#legacy-browser h1{font-size:26px;line-height:1.25;margin:0 0 16px}
#legacy-browser p{margin:0 0 14px}
#legacy-browser ul{margin:0 0 14px;padding-left:22px}
#legacy-browser li{margin-bottom:8px}
#legacy-browser .lb-box{background:#ffffff;border:1px solid #d4d4d4;border-radius:12px;padding:20px 22px;margin-top:24px}
#legacy-browser .lb-muted{color:#555555;font-size:15px}
`

export function LegacyBrowserDetect() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: DETECT_SCRIPT }} />
      <style dangerouslySetInnerHTML={{ __html: LEGACY_CSS }} />
    </>
  )
}

export function LegacyBrowserNotice() {
  return (
    <div id="legacy-browser" style={{ display: 'none' }} role="alert">
      <h1>{S.legacy.title}</h1>
      <p>{S.legacy.body1}</p>
      <p>{S.legacy.body2}</p>
      <div className="lb-box">
        <p>
          <strong>{S.legacy.whatTitle}</strong>
        </p>
        <ul>
          <li>{S.legacy.what1}</li>
          <li>{S.legacy.what2}</li>
        </ul>
        <p className="lb-muted">{S.legacy.required}</p>
      </div>
    </div>
  )
}
