import {
  EQUALIZER_BANDS,
  useEqualizerStore,
} from "../store/equalizerStore";

interface EqualizerGraph {
  ctx: AudioContext;
  filters: BiquadFilterNode[];
  vinylLowShelf: BiquadFilterNode;
  vinylHighShelf: BiquadFilterNode;
  inputGain: GainNode;
  outputGain: GainNode;
}

let activeGraph: EqualizerGraph | null = null;
let unsubscribeStore: (() => void) | null = null;
let vinylDustFxEnabled = false;

function getExistingGraph(ctx: AudioContext): EqualizerGraph | null {
  if (activeGraph && activeGraph.ctx === ctx) return activeGraph;
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win?.__spoplayer_equalizer_graph && win.__spoplayer_equalizer_graph.ctx === ctx) {
    activeGraph = win.__spoplayer_equalizer_graph;
    return activeGraph;
  }
  return null;
}

export function getOrCreateEqualizerNodes(ctx: AudioContext): {
  input: AudioNode;
  output: AudioNode;
} {
  const existing = getExistingGraph(ctx);
  if (existing) {
    return {
      input: existing.inputGain,
      output: existing.outputGain,
    };
  }

  // Dispose previous graph if any
  if (activeGraph) {
    try {
      activeGraph.inputGain.disconnect();
      activeGraph.filters.forEach((f) => f.disconnect());
      activeGraph.vinylLowShelf.disconnect();
      activeGraph.vinylHighShelf.disconnect();
      activeGraph.outputGain.disconnect();
    } catch {}
  }

  const inputGain = ctx.createGain();
  const outputGain = ctx.createGain();

  // Create 5 BiquadFilterNodes (lowshelf -> 3 peaking -> highshelf)
  const filters: BiquadFilterNode[] = EQUALIZER_BANDS.map((band) => {
    const filter = ctx.createBiquadFilter();
    filter.type = band.type;
    filter.frequency.value = band.freq;
    if (band.type === "peaking") {
      filter.Q.value = 1.0;
    }
    filter.gain.value = 0;
    return filter;
  });

  // Warm vinyl groove shaping stage (0 dB transparent passthrough unless Dust FX is enabled)
  const vinylLowShelf = ctx.createBiquadFilter();
  vinylLowShelf.type = "lowshelf";
  vinylLowShelf.frequency.value = 220;
  vinylLowShelf.gain.value = 0;

  const vinylHighShelf = ctx.createBiquadFilter();
  vinylHighShelf.type = "highshelf";
  vinylHighShelf.frequency.value = 4200;
  vinylHighShelf.gain.value = 0;

  // Chain: inputGain -> f0 -> ... -> f4 -> vinylLowShelf -> vinylHighShelf -> outputGain
  inputGain.connect(filters[0]);
  for (let i = 0; i < filters.length - 1; i++) {
    filters[i].connect(filters[i + 1]);
  }
  filters[filters.length - 1].connect(vinylLowShelf);
  vinylLowShelf.connect(vinylHighShelf);
  vinylHighShelf.connect(outputGain);

  activeGraph = {
    ctx,
    filters,
    vinylLowShelf,
    vinylHighShelf,
    inputGain,
    outputGain,
  };

  const win = typeof window !== "undefined" ? (window as any) : null;
  if (win) {
    win.__spoplayer_equalizer_graph = activeGraph;
  }

  // Sync initial gains
  applyStoreGainsToGraph();

  // Listen for changes
  if (!unsubscribeStore) {
    unsubscribeStore = useEqualizerStore.subscribe(() => {
      applyStoreGainsToGraph();
    });
  }

  return {
    input: inputGain,
    output: outputGain,
  };
}

export function applyStoreGainsToGraph() {
  const win = typeof window !== "undefined" ? (window as any) : null;
  if (!activeGraph) {
    const ctx = (win?.__spoplayer_audio_context || win?.__spoplayer_pitch_graph?.ctx) as AudioContext | undefined;
    if (ctx) {
      getOrCreateEqualizerNodes(ctx);
    }
  }
  if (!activeGraph) return;

  const { enabled, gains } = useEqualizerStore.getState();
  const ctx = activeGraph.ctx;
  const now = ctx.currentTime;

  activeGraph.filters.forEach((filter, i) => {
    const targetGain = enabled ? (gains[i] ?? 0) : 0;
    try {
      if (ctx.state === "running") {
        filter.gain.cancelScheduledValues(now);
        filter.gain.setValueAtTime(filter.gain.value, now);
        filter.gain.linearRampToValueAtTime(targetGain, now + 0.02);
      } else {
        filter.gain.value = targetGain;
      }
    } catch {
      filter.gain.value = targetGain;
    }
  });

  const lowTarget = vinylDustFxEnabled ? 2.0 : 0;
  const highTarget = vinylDustFxEnabled ? -4.2 : 0;
  const syncFilterGain = (node: BiquadFilterNode, target: number) => {
    try {
      if (ctx.state === "running") {
        node.gain.cancelScheduledValues(now);
        node.gain.setValueAtTime(node.gain.value, now);
        node.gain.linearRampToValueAtTime(target, now + 0.04);
      } else {
        node.gain.value = target;
      }
    } catch {
      node.gain.value = target;
    }
  };
  syncFilterGain(activeGraph.vinylLowShelf, lowTarget);
  syncFilterGain(activeGraph.vinylHighShelf, highTarget);
}

export function getVinylDustFxEnabled(): boolean {
  return vinylDustFxEnabled;
}

export function setVinylDustFxEnabled(enabled: boolean): void {
  vinylDustFxEnabled = Boolean(enabled);
  applyStoreGainsToGraph();
}
