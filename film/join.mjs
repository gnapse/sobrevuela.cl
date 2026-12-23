// Joins the shots into the film: node film/join.mjs wide|tall framesdir out.mp4
import { spawnSync } from 'node:child_process';
import { CLIPS } from './clips.mjs';
const [format, dir, out] = process.argv.slice(2),
  size = format == 'tall' ? '1080:1920' : '1920:1080',
  args = [],
  fl = [];
let t = 0,
  last = 'c0';
CLIPS.forEach((c, i) => {
  args.push('-framerate', '60', '-i', `${dir}/${format}-${c.id}/%05d.jpg`);
  fl.push(`[${i}]scale=${size}:flags=lanczos,format=yuv420p,settb=1/60[c${i}]`);
  if (i) {
    t -= c.fade[0];
    fl.push(`[${last}][c${i}]xfade=transition=${c.fade[1]}:duration=${c.fade[0]}:offset=${t.toFixed(4)}[x${i}]`);
    last = 'x' + i;
  }
  t += c.dur;
});
fl.push(`[${last}]fade=in:d=0.6,fade=out:st=${(t - 0.5).toFixed(3)}:d=0.5[o]`);
const r = spawnSync(
  'ffmpeg',
  [
    '-v',
    'error',
    '-y',
    ...args,
    '-filter_complex',
    fl.join(';'),
    '-map',
    '[o]',
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '20',
    '-maxrate',
    '11M',
    '-bufsize',
    '22M',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-movflags',
    '+faststart',
    out,
  ],
  { stdio: 'inherit' },
);
console.log(out, t.toFixed(1) + ' s');
process.exit(r.status);
