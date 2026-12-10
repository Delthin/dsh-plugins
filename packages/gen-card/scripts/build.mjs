import { build } from 'esbuild';
await build({
  entryPoints: [new URL('../src/client.jsx', import.meta.url).pathname],
  outfile: new URL('../client.js', import.meta.url).pathname,
  bundle: true, format: 'cjs', platform: 'browser', target: 'es2022',
  external: ['react', 'react-dom', 'react/jsx-runtime'], loader: { '.css': 'text' },
  define: { 'process.env.NODE_ENV': '"production"' },
  banner: { js: 'window.__ModuleLoader__.load({id:"@delthin/dsh-gen-card",factory:(require)=>{const module={exports:{}};const exports=module.exports;' },
  footer: { js: 'return module.exports;}});' },
});
