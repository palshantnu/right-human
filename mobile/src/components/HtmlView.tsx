import { useState } from 'react';
import { Linking, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { cleanHtml } from '../lib/format';
import { colors } from '../theme';

const css = `
  body{margin:0;padding:0;font-family:-apple-system,Roboto,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:${colors.text};word-wrap:break-word}
  h1,h2,h3,h4{color:${colors.ink};line-height:1.3;margin:16px 0 8px} h1{font-size:20px} h2{font-size:18px} h3{font-size:16px}
  img{max-width:100%;height:auto;border-radius:8px} table{border-collapse:collapse;width:100%} td,th{border:1px solid ${colors.line};padding:6px;text-align:left}
  a{color:${colors.primary}} ul,ol{padding-left:20px}
`;

/** Admin-authored HTML (descriptions, policies). Grows to its content height inside a ScrollView. */
export function HtmlView({ html, minHeight = 40 }: { html: string; minHeight?: number }) {
  const [height, setHeight] = useState(minHeight);
  const doc = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>${cleanHtml(html)}</body></html>`;
  return (
    <View style={{ height }}>
      <WebView
        originWhitelist={['*']}
        source={{ html: doc }}
        scrollEnabled={false}
        style={{ backgroundColor: 'transparent' }}
        injectedJavaScript={`(function(){function s(){window.ReactNativeWebView.postMessage(String(document.documentElement.scrollHeight))}s();setTimeout(s,300);setTimeout(s,1200);window.addEventListener('load',s);})();true;`}
        onMessage={(e) => {
          const h = Number(e.nativeEvent.data);
          if (h > 0) setHeight(Math.max(minHeight, Math.ceil(h)));
        }}
        onShouldStartLoadWithRequest={(req) => {
          if (req.url === 'about:blank' || req.url.startsWith('data:')) return true;
          if (/^(https?|mailto|tel):/.test(req.url)) Linking.openURL(req.url);
          return false;
        }}
      />
    </View>
  );
}
