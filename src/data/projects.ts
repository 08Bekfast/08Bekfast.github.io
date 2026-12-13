/**
 * Projects shown in the Projects folder. All specs, repos and debugging notes are
 * PLACEHOLDERS: replace them with your own.
 *
 * Media: put clips in public/media/<slug>/ and set `video` (silent .mp4/.webm, 16:10).
 * Until then an animated canvas stands in. BMS board: set `pcb.kicad` (.kicad_pcb, via
 * KiCanvas) or `pcb.glb` (3D, via <model-viewer>); see src/components/pcb-viewer.tsx.
 */
export type PreviewKind = "isp" | "bms" | "eth" | "can";

export type Project = {
  slug: string;
  file: string;
  title: string;
  stack: string;
  year: string;
  summary: string;
  target: string;
  iface: string;
  language: string;
  repo: string;
  preview: PreviewKind;
  video?: string;
  special: "isp" | "pcb" | "capture";
  pcb?: { kicad?: string; glb?: string };
  overview: string;
  debug: { symptom: string; cause: string; fix: string };
};

export const projects: Project[] = [
  {
    slug: "isp",
    file: "Camera_Hardware_ISP",
    title: "Camera Hardware ISP",
    stack: "SystemVerilog · Verilator · Python",
    year: "2026",
    summary: "Streaming Bayer-to-RGB image pipeline in SystemVerilog, verified in Verilator.",
    target: "FPGA · Verilator",
    iface: "AXI-Stream video, AXI-Lite registers",
    language: "SystemVerilog, Python (cocotb)",
    repo: "https://github.com/08Bekfast/camera-isp",
    preview: "isp",
    special: "isp",
    overview:
      "Fixed-function ISP, one pixel per clock, no frame buffer: black level, 5×5 bilinear demosaic over four line buffers, grey-world AWB (stats on frame N, gains on N+1), 3×3 fixed-point CCM, 1024-entry gamma LUT. ISP_Pipeline.app runs the same stages in TypeScript.",
    debug: {
      symptom: "Zipper artifacts on diagonal edges, odd rows only.",
      cause: "Line-buffer read pointer advanced one cycle early at row wrap; green at red sites used the wrong row.",
      fix: "Row parity moved to its own register; per-pixel diff against the NumPy model added to CI.",
    },
  },
  {
    slug: "bms",
    file: "BMS_Hardware",
    title: "BMS Hardware",
    stack: "PCB Design · KiCad · Analog/Embedded",
    year: "2025",
    summary: "Cell monitoring and passive balancing board for a 16S lithium-ion pack.",
    target: "BQ76952 AFE · 16S",
    iface: "Isolated I²C, CAN, contactor drive",
    language: "KiCad, C",
    repo: "https://github.com/08Bekfast/bms",
    preview: "bms",
    special: "pcb",
    pcb: {},
    overview:
      "AFE measures 16 cells and drives balancing FETs; two NTCs per module. Digital isolator separates the HV stack from logic. MCU runs the protection state machine and coulomb counting, reports over CAN. Kelvin sense routing on every tap.",
    debug: {
      symptom: "Cell 9 read 40 mV low, only while balancing.",
      cause: "Balancing current shared a sense trace; the AFE measured the IR drop with the cell.",
      fix: "Kelvin-routed cell 9; balancing paused during each measurement window.",
    },
  },
  {
    slug: "same51",
    file: "SAME51_Ethernet_Driver",
    title: "SAME51 Ethernet Driver",
    stack: "Bare-Metal C · Cortex-M4 · GMAC/RMII",
    year: "2026",
    summary: "Bare-metal GMAC driver with DMA descriptor rings and an lwIP port.",
    target: "ATSAME51 · Cortex-M4",
    iface: "GMAC, RMII, MDIO, KSZ8081 PHY",
    language: "C (no HAL)",
    repo: "https://github.com/08Bekfast/same51-gmac",
    preview: "eth",
    special: "capture",
    overview:
      "16 RX / 8 TX descriptors in SRAM, 32-byte aligned; ownership bits hand buffers between CPU and DMA. RX interrupt passes completed buffers to lwIP as pbufs without copying, then refills the ring. PHY link polled over MDIO every 250 ms.",
    debug: {
      symptom: "RX stopped after a few minutes of sustained traffic.",
      cause: "Ownership returned to DMA before the new buffer address was written: buffer-not-available stall.",
      fix: "Write address, DMB, then return ownership; BNA interrupt restarts RX.",
    },
  },
  {
    slug: "can",
    file: "STM32_CAN_Node",
    title: "STM32 CAN Node",
    stack: "STM32 · bxCAN · DBC",
    year: "2025",
    summary: "Sensor node on a 500 kbit/s CAN bus with DBC-defined frames.",
    target: "STM32F4 · bxCAN",
    iface: "CAN 2.0B 500 kbit/s, I²C sensors, TJA1051",
    language: "C, DBC",
    repo: "https://github.com/08Bekfast/stm32-can-node",
    preview: "can",
    special: "capture",
    overview:
      "Timer-driven 100 Hz sampling over I²C, double-buffered. Frame layouts generated from one DBC file for both firmware and the PC decoder. bxCAN acceptance filters admit node-addressed and broadcast IDs only.",
    debug: {
      symptom: "Node went bus-off whenever a third node joined.",
      cause: "HSI drift plus a 75 % sample point caused bit errors against the other nodes.",
      fix: "bxCAN clocked from the HSE crystal; 87.5 % sample point on every node.",
    },
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
