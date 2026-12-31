'use strict';

const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const fonts = [
  'fonts/manrope-latin-wght-normal.woff2',
  'fonts/manrope-cyrillic-wght-normal.woff2',
  'fonts/manrope-cyrillic-ext-wght-normal.woff2'
];
const icons = ['nexus-cup24.svg','nexus-agartuu.svg', 'nexus-core.svg', 'nexus-trophy.svg', 'icon-192.png', 'icon-512.png',
  'maskable-192.png', 'maskable-512.png', 'agartuu-logo.png', 'agartuu-standard.png', 'agartuu-winter.png',
  'agartuu-standard-192.png', 'agartuu-standard-512.png', 'agartuu-winter-192.png', 'agartuu-winter-512.png', 'google-sign-in.svg'].map(name => 'icons/' + name);
const pdfDirectory=path.dirname(require.resolve('pdfjs-dist/package.json'));
const threeDirectory=path.dirname(require.resolve('three'));
const scriptFiles = {
  'assets/three-r180/three.module.min.js':path.join(threeDirectory,'three.module.min.js'),
  'assets/three-r180/three.core.min.js':path.join(threeDirectory,'three.core.min.js'),
  'assets/three-r180/LICENSE.txt':path.join(threeDirectory,'../LICENSE'),
  'assets/katex.js': path.join(path.dirname(require.resolve('katex')), 'katex.min.js'),
  'assets/jsqr.js': require.resolve('jsqr'),
  'assets/pdfjs/pdf.mjs':path.join(pdfDirectory,'legacy/build/pdf.min.mjs'),
  'assets/pdfjs/pdf.worker.mjs':path.join(pdfDirectory,'legacy/build/pdf.worker.min.mjs')
};

function installWebAssets(app, express, directory = __dirname) {
  const files = fs.readdirSync(directory).filter(name => /\.(html|css|js|webmanifest)$/.test(name) && !/server\.js$/.test(name));
  const manifest = JSON.parse(fs.readFileSync(path.join(directory,'manifest.webmanifest'),'utf8'));
  const installIcons = manifest.icons.map(icon=>icon.src.slice(1));
  installIcons.push('icons/agartuu-app22.ico','icons/agartuu-app22-16.png','icons/agartuu-app22-32.png',
    'icons/agartuu-app22-48.png','icons/agartuu-app22-apple.png');
  const publicFiles = new Set([...files, ...fonts, ...icons, ...installIcons, ...('bones muscle heart lung gut nerve renal hormone lymph sense'.split(' ').map(n=>'artwork/atlas27-'+n+'.glb')), 'artwork/heart26.glb','artwork/circulation26.glb','artwork/digestion26.glb','artwork/visualPath26.glb','artwork/lungs26.glb','artwork/skeleton26.glb','artwork/brain26.glb','artwork/brain25.glb','artwork/earth24.webp','artwork/journey23.webp','artwork/tian31.webp','artwork/winter21.webp', 'artwork/winter217-banner.webp', 'artwork/winter217-footer.webp']);
  const assetFiles = new Set([...publicFiles].filter(name => /\.(css|js)$/.test(name)).concat(Object.keys(scriptFiles)));
  function releaseId() {
    const hash = createHash('sha256');
    // Generated HTML must get a new release even when only the shell transformer changes.
    hash.update(fs.readFileSync(__filename));
    for (const name of [...publicFiles, ...Object.keys(scriptFiles)].sort()) {
      hash.update(name + '\0');
      hash.update(fs.readFileSync(scriptFiles[name] || path.join(directory, name)));
    }
    return hash.digest('hex').slice(0, 16);
  }
  const release = releaseId();
  const zipped = new Map();
  const documents = new Map();
  const staticFiles = express.static(directory, { dotfiles: 'ignore', cacheControl: false });
  const worker = fs.readFileSync(path.join(directory, 'sw.js'), 'utf8').replace('__AGARTUU_RELEASE__', release);
  for (const subdirectory of ['cmaps','standard_fonts']) app.use('/assets/pdfjs/'+subdirectory,
    express.static(path.join(pdfDirectory,subdirectory),{dotfiles:'deny',index:false,redirect:false,maxAge:'1h'}));

  function document(filename) {
    if (!documents.has(filename)) {
      const html = fs.readFileSync(path.join(directory, filename), 'utf8')
        .replace(/<html\b([^>]*)>/i, '<html$1 translate="no">')
        .replace(/<head>/i, '<head><meta name="google" content="notranslate">')
        .replace(/\b(src|href)=(['"])\/?icons\/(?:icon-(?:192|512)|agartuu-logo)\.png\2/gi,'$1=$2/icons/agartuu-standard.png$2')
        .replace(/(<meta\s+name=["']viewport["']\s+content=["'])([^"']+)(["'])/i,
          (tag, prefix, value, quote) => value.includes('viewport-fit=') ? tag : prefix + value + ',viewport-fit=cover' + quote);
      const sharedShell = /data-ag-page=|id=["'](?:authStatus|joinStage)["']/.test(html) ||
        ['login14.html','join.html','multiplayer.html','certificate.html'].includes(filename);
      const shell = /(?:navigation16|journey23)\.js/.test(html)
        ? html.replace(/<head>/i, '<head><script src="/cabinet23.js"></script>') : html;
      const prepared = sharedShell && assetFiles.has('i18n181.js')
        ? shell.replace(/<head>/i, '<head><script src="/i18n181.js"></script>')
          .replace(/<\/head>/i, '<link rel="stylesheet" href="/mobile181.css"><link rel="stylesheet" href="/winter21.css"></head>')
          .replace(/<\/body>/i, '<script defer src="/footer-contacts.js"></script><script defer src="/mobile181.js"></script><script defer src="/winter21.js"></script></body>')
        : shell;
      // One app identity across localized titles and standalone launchers.
      const title = value => {
        if (!value.trim()) return manifest.name;
        if (value.includes('AGARTUU')) return value.replace(/AGARTUU(?: \d+\.\d+)?/,manifest.name);
        return /^ORT \d+\.\d+$/.test(value) ? manifest.name : value+' · '+manifest.name;
      };
      const branded = (sharedShell ? prepared.replace('</head>','<link rel="stylesheet" href="/premium31.css"><link rel="stylesheet" href="/refine32.css"><script src="/premium31.js"></script></head>') : prepared)
        .replace(/<title([^>]*)>([^<]*)<\/title>/i,(_,attrs,text)=>
          '<title'+attrs.replace(/(data-(?:ky|ru)=")([^"]*)"/g,(_,attr,label)=>attr+title(label)+'"')+'>'+title(text)+'</title>')
        .replace(/<meta name="(?:apple-mobile-web-app-title|application-name)"[^>]*>/gi,'')
        .replace(/<head>/i,'<head><meta name="application-name" content="'+manifest.name+'"><meta name="apple-mobile-web-app-title" content="'+manifest.short_name+'">')
        .replace(/<link\b[^>]*\brel=["'](?:icon|shortcut icon|apple-touch-icon)["'][^>]*>/gi,'')
        .replace(/(<link\b[^>]*\brel=["']manifest["'][^>]*\bhref=["'])[^"']+/, '$1/manifest.webmanifest?v='+release)
        .replace(/<\/head>/i,'<link rel="icon" sizes="any" href="/icons/agartuu-app22.ico?v='+release+'">' +
          '<link rel="icon" type="image/png" sizes="32x32" href="/icons/agartuu-app22-32.png?v='+release+'">' +
          '<link rel="apple-touch-icon" sizes="180x180" href="/icons/agartuu-app22-apple.png?v='+release+'"></head>');
      const stamped = branded.replace(/<\/body>/i,'<script defer src="/brand21.js"></script></body>').replace(/(<(?:link|script)\b[^>]*?\b(?:href|src)\s*=\s*)(["'])([^"']+)\2/gi,
        (tag, prefix, quote, reference) => {
          if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(reference)) return tag;
          const url = new URL(reference, 'https://assets.invalid/');
          if (!assetFiles.has(url.pathname.slice(1))) return tag;
          url.searchParams.set('v', release);
          return prefix + quote + url.pathname + url.search + url.hash + quote;
        });
      documents.set(filename, stamped);
    }
    return documents.get(filename);
  }

  // Install after the application page guards so the HTML follows the same permissions as its routes.
  app.use((req, res, next) => {
    if (!['GET', 'HEAD'].includes(req.method)) return next();
    const name = req.path === '/' ? 'index.html' : req.path.slice(1);
    if (name==='favicon.ico') return res.set('Cache-Control','no-cache').sendFile(path.join(directory,'icons/agartuu-app22.ico'));
    const dependency = Object.hasOwn(scriptFiles, name) ? scriptFiles[name] : null;
    if (!dependency && !publicFiles.has(name)) return next();
    res.set('X-AGARTUU-Release', release);
    if(name.endsWith('.glb')){
      res.vary('Accept-Encoding').set('Cache-Control','no-cache').type('model/gltf-binary');
      if(req.acceptsEncodings('gzip','identity')==='gzip'){
        if(!zipped.has(name))zipped.set(name,require('node:zlib').gzipSync(fs.readFileSync(path.join(directory,name))));
        return res.set('Content-Encoding','gzip').send(zipped.get(name));
      }
    }
    if (name === 'sw.js') return res.set('Cache-Control', 'no-store').type('application/javascript').send(worker);
    if (name.endsWith('.html')) return res.set('Cache-Control', 'no-store').type('html').send(document(name));
    if (name === 'manifest.webmanifest') {
      res.set('Cache-Control','no-store');
      return res.type('application/manifest+json').send(JSON.stringify(manifest));
    }
    const currentAsset = (assetFiles.has(name) || installIcons.includes(name)) && req.query.v === release;
    res.set('Cache-Control', currentAsset ? 'public, max-age=31536000, immutable' : 'no-cache');
    if (dependency) {
      if (name.endsWith('.mjs')) res.type('application/javascript');
      return res.sendFile(dependency, { cacheControl: false });
    }
    return staticFiles(req, res, next);
  });
  return release;
}

module.exports = { installWebAssets };
