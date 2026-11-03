import { useCallback, useEffect, useRef, useState } from "react";

export type Ambient = "off" | "white" | "brown" | "rain";

export function useAmbient() {
  const ctx = useRef<AudioContext | null>(null);
  const src = useRef<AudioBufferSourceNode | null>(null);
  const nodes = useRef<AudioNode[]>([]);
  const [kind, setKind] = useState<Ambient>("off");
  const stop = useCallback(() => {
    try { src.current?.stop(); } catch { /* already stopped */ }
    src.current?.disconnect();
    src.current = null;
    nodes.current.forEach(node => node.disconnect());
    nodes.current = [];
  }, []);
  const play = useCallback((k: Ambient) => {
    stop();
    setKind(k);
    if (k === "off") return;
    try {
      const c = (ctx.current ??= new AudioContext());
      void c.resume().catch(() => {});
      const len = c.sampleRate * 4;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (k === "brown") { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else d[i] = w * 0.5;
      }
      const s = c.createBufferSource();
      s.buffer = buf; s.loop = true;
      const g = c.createGain(); g.gain.value = 0.25; g.connect(c.destination);
      nodes.current = [g];
      if (k === "rain") {
        const hp = c.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
        const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
        s.connect(hp); hp.connect(lp); lp.connect(g);
        nodes.current.push(hp, lp);
      } else s.connect(g);
      s.start(); src.current = s;
    } catch { stop(); setKind("off"); }
  }, [stop]);
  useEffect(() => () => { stop(); void ctx.current?.close().catch(() => {}); ctx.current = null; }, [stop]);
  return { kind, play };
}