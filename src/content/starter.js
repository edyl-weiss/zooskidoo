import { pen, prop, resetSeeds, stroke } from './builder.js';
import { newProject } from '../editor/Document.js';
export function starter() {
  resetSeeds(1); const it = [], P = (...a) => it.push(prop(...a));
  P('mountain', 1040, 526, { size: 0.8, ch: 2 }); P('mountain', 905, 530, { size: 1.3 }); P('sun', 700, 92, { size: 0.95 }); P('cloud', 520, 60, { size: 0.8 }); P('cloud', 900, 70, { size: 0.65 }); P('cloud', 1180, 270, { size: 0.55 });
  const p = pen(96, 168).line(74, 6).ease(330, 170).line(40, 0).as('rocket', { str: 0.3 }).line(120, 0).as('classic').curve(50, 0, 70, -10, 108, -40).jump(190, 74).curve(50, 26, 100, 58, 180, 66).ease(150, 14).line(180, 0); const a = p.end(); it.push(...a);
  const ex = p.x, ey = p.y; P('flag', ex - 90, ey - 30); P('tree', 178, 520, { size: 1.15 }); P('tree', 292, 536, { size: 0.8, ch: 2 }); P('pine', 372, 536, { size: 0.95 }); P('pine', 430, 540, { size: 0.7 }); P('house', 720, 548, { size: 1.05 }); P('tree', 812, 544, { size: 0.7, ch: 2 }); P('spectator', ex - 196, ey - 2, { ch: 2 }); P('spectator', ex - 158, ey - 2, { ch: 1 });
  const hill = Array.from({ length: 110 }, (_, i) => [-160 + i * 30, 540 + Math.sin(i * 0.33) * 9 + Math.min(130, Math.max(0, i - 35) * 3.2), 0.5]);
  it.unshift(stroke([...hill, [3110, 930, 0.5], [2030, 890, 0.5], [1200, 850, 0.5], [400, 842, 0.5], [-160, 838, 0.5]].flat(), { mat: 'scenery', color: '#8cc152', fill: true, opacity: 0.62 })); it.push(stroke(hill.flat(), { mat: 'scenery', color: '#3f9a3c', width: 9 })); P('bird', 830, 190); P('bird', 882, 170, { size: 0.8 });
  P('note', 338, 92, { text: 'DRAW A LINE!!!\nthen push the\nGREEN TRIANGLE!!', size: 1.25, color: '#d8322c' });
  return newProject({ name: 'My first page!!', items: it, start: { x: 134, y: 162, vx: 30 } });
}
