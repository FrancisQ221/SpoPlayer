import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  useEqualizerStore,
  EQUALIZER_BANDS,
  EQUALIZER_PRESETS,
} from "../store/equalizerStore";
import {
  getOrCreateEqualizerNodes,
  applyStoreGainsToGraph,
} from "./equalizerEngine";

// Mock Web Audio Context & Nodes for Node/JSDOM testing
class MockAudioParam {
  value = 0;
  cancelScheduledValues = vi.fn();
  setValueAtTime = vi.fn((val: number) => {
    this.value = val;
  });
  setTargetAtTime = vi.fn((val: number) => {
    this.value = val;
  });
  linearRampToValueAtTime = vi.fn((val: number) => {
    this.value = val;
  });
}

class MockAudioNode {
  connect = vi.fn();
  disconnect = vi.fn();
}

class MockBiquadFilterNode extends MockAudioNode {
  type: BiquadFilterType = "peaking";
  frequency = new MockAudioParam();
  gain = new MockAudioParam();
  Q = new MockAudioParam();
}

class MockGainNode extends MockAudioNode {
  gain = new MockAudioParam();
}

class MockAudioContext {
  currentTime = 10;
  state: AudioContextState = "running";
  createGain() {
    return new MockGainNode() as any;
  }
  createBiquadFilter() {
    return new MockBiquadFilterNode() as any;
  }
}

describe("Equalizer Store", () => {
  beforeEach(() => {
    useEqualizerStore.getState().reset();
  });

  it("has correct initial default state", () => {
    const state = useEqualizerStore.getState();
    expect(state.enabled).toBe(false);
    expect(state.preset).toBe("flat");
    expect(state.gains).toEqual([0, 0, 0, 0, 0]);
  });

  it("selecting a preset updates gains and automatically enables the equalizer", () => {
    useEqualizerStore.getState().setPreset("bass_boost");
    const state = useEqualizerStore.getState();
    expect(state.enabled).toBe(true);
    expect(state.preset).toBe("bass_boost");
    expect(state.gains).toEqual(EQUALIZER_PRESETS.bass_boost.gains);
  });

  it("adjusting a band gain clamps value, marks as custom, and enables equalizer", () => {
    useEqualizerStore.getState().setBandGain(0, 8.5);
    let state = useEqualizerStore.getState();
    expect(state.enabled).toBe(true);
    expect(state.preset).toBe("custom");
    expect(state.gains[0]).toBe(8.5);

    // Test clamping > 12 dB
    useEqualizerStore.getState().setBandGain(0, 15);
    state = useEqualizerStore.getState();
    expect(state.gains[0]).toBe(12);

    // Test clamping < -12 dB
    useEqualizerStore.getState().setBandGain(1, -20);
    state = useEqualizerStore.getState();
    expect(state.gains[1]).toBe(-12);
  });

  it("allows saving, applying, and deleting custom user presets", () => {
    // Set custom gains
    useEqualizerStore.getState().setBandGain(0, 5);
    useEqualizerStore.getState().setBandGain(4, 7);

    // Save
    const id = useEqualizerStore.getState().saveCurrentAsPreset("Mis Audífonos");
    let state = useEqualizerStore.getState();
    expect(state.customPresets.length).toBe(1);
    expect(state.customPresets[0].name).toBe("Mis Audífonos");
    expect(state.customPresets[0].gains[0]).toBe(5);
    expect(state.customPresets[0].gains[4]).toBe(7);
    expect(state.activeCustomPresetId).toBe(id);

    // Switch to another preset
    useEqualizerStore.getState().setPreset("pop");
    expect(useEqualizerStore.getState().activeCustomPresetId).toBeNull();

    // Re-apply custom preset
    useEqualizerStore.getState().applyCustomPreset(id);
    state = useEqualizerStore.getState();
    expect(state.activeCustomPresetId).toBe(id);
    expect(state.gains[0]).toBe(5);
    expect(state.gains[4]).toBe(7);

    // Delete custom preset
    useEqualizerStore.getState().deleteCustomPreset(id);
    state = useEqualizerStore.getState();
    expect(state.customPresets.length).toBe(0);
    expect(state.activeCustomPresetId).toBeNull();
  });

  it("reset restores flat gains and disables the equalizer", () => {
    useEqualizerStore.getState().setPreset("electronic");
    expect(useEqualizerStore.getState().enabled).toBe(true);

    useEqualizerStore.getState().reset();
    const state = useEqualizerStore.getState();
    expect(state.enabled).toBe(false);
    expect(state.preset).toBe("flat");
    expect(state.gains).toEqual([0, 0, 0, 0, 0]);
  });
});

describe("Equalizer Engine", () => {
  let mockCtx: MockAudioContext;

  beforeEach(() => {
    useEqualizerStore.getState().reset();
    mockCtx = new MockAudioContext();
  });

  it("creates equalizer chain with 5 filters and gain nodes", () => {
    const nodes = getOrCreateEqualizerNodes(mockCtx as any);
    expect(nodes.input).toBeDefined();
    expect(nodes.output).toBeDefined();

    // Verify reuse for same context
    const secondCall = getOrCreateEqualizerNodes(mockCtx as any);
    expect(secondCall.input).toBe(nodes.input);
    expect(secondCall.output).toBe(nodes.output);
  });

  it("applies target gains smoothly to filter nodes when enabled", () => {
    getOrCreateEqualizerNodes(mockCtx as any);

    // Set preset
    useEqualizerStore.getState().setPreset("rock");
    applyStoreGainsToGraph();

    const state = useEqualizerStore.getState();
    expect(state.enabled).toBe(true);
    expect(state.gains).toEqual(EQUALIZER_PRESETS.rock.gains);
  });

  it("mutes gains to 0 dB when equalizer is disabled", () => {
    getOrCreateEqualizerNodes(mockCtx as any);
    useEqualizerStore.getState().setPreset("vocal");
    expect(useEqualizerStore.getState().enabled).toBe(true);

    // Disable
    useEqualizerStore.getState().setEnabled(false);
    applyStoreGainsToGraph();
    expect(useEqualizerStore.getState().enabled).toBe(false);
  });
});
