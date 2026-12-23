import { site } from "@/lib/site";

export function ReadMe() {
  return (
    <pre className="scroll h-full overflow-auto whitespace-pre-wrap p-3 font-mono text-[11.5px] leading-[1.6]">
{`${site.name}
${site.degree}
Embedded firmware · RTL · PCB design

OPEN      double-click an icon (Control Panel
          switches to single-click)
FLAGSHIP  ISP_Pipeline.app: a Bayer camera
          pipeline running on real pixels.
          Drag a photo from Photos.app onto it,
          or drop your own .jpg/.png.
LIVE      Pack_Monitor, CAN_Scope, DMA_Ring,
          Pixel_Stream: working models.
          Simulated, not logged data.
SHELL     Terminal.app, type 'help'
PLAIN     View › Plain View for a normal page

Window: drag the title bar, □ closes,
— collapses, drag the corner to resize.`}
    </pre>
  );
}
