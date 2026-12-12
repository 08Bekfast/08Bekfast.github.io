// Placeholder case studies. Every number here is a stand-in: replace with your real results.
export type DiagramKind = "isp" | "eth" | "can" | "bms";

export type Project = {
  slug: string;
  index: string;
  title: string;
  short: string;
  tags: string[];
  year: string;
  role: string;
  status: string;
  summary: string;
  diagram: DiagramKind;
  architecture: { name: string; detail: string }[];
  metrics: { value: string; label: string; note?: string }[];
  notes: string[];
  github: string;
};

export const projects: Project[] = [
  {
    slug: "camera-isp",
    index: "01",
    title: "Camera Hardware ISP",
    short: "RTL image pipeline from raw Bayer to display-ready RGB.",
    tags: ["Verilog", "FPGA", "MIPI CSI-2"],
    year: "2026",
    role: "RTL design, verification",
    status: "In progress",
    summary:
      "A streaming image signal processor in synthesizable Verilog. Raw Bayer pixels come in over CSI-2, leave as gamma-corrected RGB on AXI-Stream, and never touch external memory on the way.",
    diagram: "isp",
    architecture: [
      { name: "CSI-2 receiver", detail: "D-PHY lanes deserialized, packet headers stripped, RAW10 unpacked to 10-bit pixels." },
      { name: "Black level correction", detail: "Per-channel offset subtraction with saturation, programmable over AXI-Lite." },
      { name: "Demosaic", detail: "5×5 bilinear interpolation using four BRAM line buffers." },
      { name: "White balance", detail: "Gray-world statistics gathered per frame, gains applied on the next." },
      { name: "Color matrix + gamma", detail: "3×3 fixed-point CCM followed by a 1024-entry gamma LUT." },
      { name: "AXI-Stream out", detail: "TUSER marks start of frame, TLAST marks end of line." },
    ],
    metrics: [
      { value: "1080p60", label: "Throughput" },
      { value: "148.5", label: "Fmax, MHz" },
      { value: "4", label: "Line buffers" },
      { value: "2", label: "Lines of latency" },
    ],
    notes: [
      "Kept the entire pipeline in one pixel clock domain after CSI-2 to avoid a second CDC.",
      "Verification runs real raw frames through a cocotb bench and diffs against a NumPy reference model.",
    ],
    github: "https://github.com/your-handle/camera-isp",
  },
  {
    slug: "same51-ethernet",
    index: "02",
    title: "SAME51 Ethernet Driver",
    short: "Bare-metal GMAC driver with DMA descriptor rings and an lwIP port.",
    tags: ["C", "Cortex-M4", "lwIP"],
    year: "2026",
    role: "Firmware",
    status: "Complete",
    summary:
      "A from-scratch Ethernet driver for the Microchip SAME51 GMAC peripheral: descriptor ring management, RMII PHY bring-up and a zero-copy receive path into lwIP.",
    diagram: "eth",
    architecture: [
      { name: "Application", detail: "HTTP status page and a UDP telemetry stream." },
      { name: "lwIP netif", detail: "Custom low_level_input / low_level_output hooks, pbufs referenced without copying." },
      { name: "Driver", detail: "TX and RX descriptor rings, ownership bits, interrupt-driven refill." },
      { name: "GMAC DMA", detail: "Scatter-gather DMA moving frames between SRAM and the MAC FIFOs." },
      { name: "RMII + PHY", detail: "KSZ8081 configured over MDIO, link state polled and reported upward." },
    ],
    metrics: [
      { value: "74", label: "TCP Mbit/s" },
      { value: "16", label: "RX descriptors" },
      { value: "0", label: "Copies on RX" },
      { value: "11.2", label: "Flash, KB" },
    ],
    notes: [
      "Cache-line alignment of descriptors was the difference between dropped frames and a stable link.",
      "Driver API mirrors the vendor HAL closely enough that existing application code ports in an afternoon.",
    ],
    github: "https://github.com/your-handle/same51-gmac",
  },
  {
    slug: "stm32-can-node",
    index: "03",
    title: "STM32 CAN Node",
    short: "Sensor node on a 500 kbit/s CAN bus with a field-updatable bootloader.",
    tags: ["C", "STM32G4", "FDCAN"],
    year: "2025",
    role: "Hardware, firmware",
    status: "Complete",
    summary:
      "A small sensor board that samples over I²C, packs readings into CAN frames on a fixed schedule and can be reflashed over the same bus it reports on.",
    diagram: "can",
    architecture: [
      { name: "Sensors", detail: "Temperature, pressure and IMU on a shared I²C bus." },
      { name: "Sampling task", detail: "Timer-driven, 100 Hz, results double-buffered." },
      { name: "Frame packer", detail: "Signals scaled and packed to a DBC-defined layout." },
      { name: "FDCAN peripheral", detail: "Hardware filters admit only node-addressed and broadcast IDs." },
      { name: "Transceiver", detail: "TJA1051 with split termination on the end nodes." },
      { name: "Bootloader", detail: "UDS-style flashing over CAN, CRC-checked before jump." },
    ],
    metrics: [
      { value: "500", label: "kbit/s" },
      { value: "18%", label: "Bus load" },
      { value: "<1", label: "ms node-to-node" },
      { value: "0", label: "Error frames / 24 h" },
    ],
    notes: [
      "Bit timing was set from a measured oscillator tolerance, not the datasheet default.",
      "Every frame layout lives in one DBC file that generates both the firmware packer and the PC-side decoder.",
    ],
    github: "https://github.com/your-handle/stm32-can-node",
  },
  {
    slug: "bms-architecture",
    index: "04",
    title: "BMS Architecture & Docs",
    short: "16S battery management architecture, specification and safety documentation.",
    tags: ["KiCad", "BQ76952", "Docs"],
    year: "2025",
    role: "System architecture, documentation",
    status: "Documented",
    summary:
      "The architecture and written specification for a 16-series lithium-ion battery management system: cell monitoring, balancing, protection, state-of-charge and the documents that let someone else build it.",
    diagram: "bms",
    architecture: [
      { name: "Cell stack", detail: "16 cells in series, each tapped for voltage and two NTCs for temperature." },
      { name: "Analog front end", detail: "BQ76952 measuring cells and driving passive balancing." },
      { name: "Isolation", detail: "Digital isolator between the high-voltage stack and the logic domain." },
      { name: "MCU", detail: "Protection state machine, coulomb counting and SoC estimation." },
      { name: "Outputs", detail: "Contactor drive, pre-charge control and CAN reporting." },
    ],
    metrics: [
      { value: "16S", label: "Configuration" },
      { value: "±5", label: "Cell accuracy, mV" },
      { value: "50", label: "Balancing, mA" },
      { value: "42", label: "Pages of spec" },
    ],
    notes: [
      "Fault responses are written as a table first, code second, so every state has a reviewed exit.",
      "Documentation follows a requirements → design → verification trace so each limit points to its test.",
    ],
    github: "https://github.com/your-handle/bms-architecture",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
