// Tiny tracks for the crayon tips. The real physics rides them, so a tip can never fib.
import { pen, stroke } from './builder.js';
const blob = (x, y, r, col, k = 9) => { const p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.29, q = r * (1 + 0.13 * Math.sin(a * k)); p.push(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.6); } return stroke(p, { mat: 'scenery', color: col, fill: true }); }, bar = (x, y, x1, y1, col) => stroke([x, y, 0.6, (x + x1) / 2 + 2, (y + y1) / 2, 0.6, x1, y1, 0.6], { mat: 'scenery', color: col, width: 9 });
// at: where the rider starts. view: x, y, width, and how far it can slide. end: how many seconds before it starts again
export const DEMOS = {
  classic: { at: { x: 40, y: 37 }, view: [0, -20, 430], end: 1.9, items: () => pen(5, 40).line(60, 4).ease(250, 130).line(160, 0).end() },
  rocket: { at: { x: 50, y: 197, vx: 70 }, view: [0, -30, 430, 700], end: 2, items: () => pen(5, 200).line(90, 0).as('rocket').ease(250, -90).as('classic').line(360, 0).end() },
  spring: { at: { x: 50, y: 97, vx: 60 }, view: [0, -108, 520, 900], end: 2.5, items: () => [...pen(5, 100).line(50, 3).ease(170, 87).line(20, 0).as('spring').line(45, 0).end(), ...pen(560, 60).line(340, 0).end()] },
  magnet: { at: { x: 50, y: 267, vx: 640 }, view: [0, 20, 500], end: 1.75, items: () => pen(5, 270).line(150, 0).as('magnet').line(110, 0).arc(95, 180).line(-230, 0).end() },
  float: { at: { x: 45, y: 57, vx: 90 }, view: [0, 0, 430, 700], end: 2.7, items: () => [...pen(5, 60).line(40, 3).ease(170, 120).as('float').line(20, 0).curve(20, 0, 40, -8, 62, -24).end(), ...pen(540, 190).line(160, 0).end()] },
  sticky: { at: { x: 45, y: 57, vx: 60 }, view: [0, 0, 430], end: 2.6, items: () => pen(5, 60).line(30, 3).ease(150, 95).line(20, 0).as('sticky').line(230, 0).end() },
  scenery: { at: { x: 45, y: 177, vx: 230 }, view: [0, 0, 430], end: 1.9, items: () => [bar(150, 180, 150, 120, '#8a5a33'), blob(150, 95, 36, '#2f9447'), bar(290, 180, 290, 140, '#2f9447'), blob(290, 120, 20, '#e8609c', 5), ...pen(5, 180).line(440, 0).end()] },
};
