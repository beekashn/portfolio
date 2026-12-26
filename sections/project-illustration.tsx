import { useId } from "react";
import { brandIcons } from "@/components/brand-icons";

function Building({ x, y, floors, selected = false }: {
  x: number; y: number; floors: number; selected?: boolean;
}) {
  const height = floors * 16 + 8;
  return (
    <g transform={`translate(${x} ${y - height})`} className={selected ? "project-highlight" : undefined}>
      <path fill="var(--roof)" d="M0 -24 48 0 0 24 -48 0Z" />
      <path fill="var(--wall)" d={`M-48 0 0 24v${height}l-48 -24Z`} />
      <path fill="var(--shade)" d={`M0 24 48 0v${height}l-48 24Z`} />
      <path d="M-30 0 0 -15 30 0 0 15Z" fill="var(--shade)" />
      <path d="M-16 -3 0 -11 16 -3 0 5Z" fill="var(--roof)" />
      {["translate(-48 0) skewY(26.565)", "translate(0 24) skewY(-26.565)"].map(face => (
        <g key={face} transform={face} stroke="var(--window)" strokeWidth="8" strokeLinecap="butt">
          {Array.from({ length: floors }, (_, i) => (
            <path key={i} d={`M7 ${12 + 16 * i}h34`} strokeDasharray="8 5" />
          ))}
        </g>
      ))}
    </g>
  );
}

function Properties() {
  return (
    <>
      <g transform="matrix(1 .5 -1 .5 300 142)">
        <path d="M80 0V240M160 0V240M0 80H240M0 160H240" stroke="var(--shade)" strokeWidth="22" />
        <path d="M80 0V240M160 0V240M0 80H240M0 160H240" fill="none" strokeDasharray="7 6" />
        <rect x="88" y="88" width="64" height="64" fill="var(--accent)" opacity=".45" />
      </g>
      <Building x={300} y={182} floors={2} />
      <Building x={220} y={222} floors={4} />
      <Building x={380} y={222} floors={5} />
      <Building x={140} y={262} floors={2} />
      <Building x={460} y={262} floors={2} />
      <Building x={300} y={262} floors={7} selected />
      <Building x={220} y={302} floors={1} />
      {[[373, 288], [406, 305], [363, 318], [289, 343], [318, 335]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse rx="11" ry="5" fill="var(--shade)" stroke="none" />
          <path d="M0 0V-14" strokeWidth="3" />
          <path d="M0 -8Q-18 -8 0 -45Q18 -8 0 -8Z" fill="var(--tree)" />
        </g>
      ))}
      <g className="project-float">
        <path d="M300 102C295 95 268 72 268 51a32 32 0 1 1 64 0c0 21-27 44-32 51Z" fill="var(--accent)" stroke="var(--shine)" />
        <circle cx="300" cy="51" r="12" fill="var(--secondary)" stroke="none" />
      </g>
    </>
  );
}

function Container({ x, y }: { x: number; y: number }) {
  const Docker = brandIcons.docker;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0 80 -40 240 40 160 80Z" fill="var(--roof)" />
      <path d="M0 0 160 80v70L0 70Z" fill="var(--wall)" />
      <path d="M160 80 240 40v70l-80 40Z" fill="var(--shade)" />
      <g transform="skewY(26.565)">
        <path d="M10 9v52M22 9v52M34 9v52M46 9v52M114 9v52M126 9v52M138 9v52M150 9v52" strokeWidth="4" />
        <Docker x="53" y="6" stroke="none" style={{ fontSize: 54, color: "var(--window)" }} />
      </g>
      <g transform="translate(160 80) skewY(-26.565)">
        <path d="M7 7H73V63H7ZM40 7V63M21 7V63M59 7V63" fill="none" />
        <path d="M16 39h12m24 0h12" strokeWidth="4" />
      </g>
      <path d="M22 0 80 -29 218 40 160 69Z" fill="none" />
    </g>
  );
}

function Pipeline() {
  return (
    <>
      <Container x={228} y={153} />
      <Container x={132} y={201} />
      <g className="project-float">
        <path d="M132 100v101m80-141v101m80 19v101m80-141v101" stroke="var(--accent)" strokeDasharray="4 6" />
        <g className="project-highlight"><Container x={132} y={100} /></g>
      </g>
    </>
  );
}

function Payments() {
  return (
    <>
      <g transform="translate(292 105) skewY(-24)">
        <path d="M0 0h164v218l-14-9-14 9-14-9-14 9-14-9-14 9-14-9-14 9-14-9-14 9-14-9L0 218Z" fill="var(--roof)" />
        <path d="M21 31h68m-68 22h118M21 80h71m19 0h28M21 102h63m27 0h28M21 124h46m44 0h28" strokeWidth="5" />
        <path d="M21 148h118" strokeDasharray="4 5" />
        <path d="M21 175h48m27 0h43" stroke="var(--accent)" strokeWidth="9" />
      </g>
      <g transform="translate(114 94) skewY(24)" className="project-highlight">
        <rect width="240" height="150" rx="16" y="6" fill="var(--shade)" />
        <rect width="240" height="150" rx="16" fill="var(--wall)" />
        <path d="M0 37h240" stroke="var(--shade)" strokeWidth="25" strokeLinecap="butt" />
        <rect x="22" y="70" width="44" height="30" rx="6" fill="var(--window)" />
        <path d="M22 84h44m-30-14v30m16-30v30" stroke="var(--wall)" />
        <path d="M24 124h120" stroke="var(--window)" strokeWidth="7" strokeDasharray="18 14" />
      </g>
      <g className="project-float">
        <circle cx="364" cy="295" r="48" fill="var(--shade)" />
        <circle cx="370" cy="292" r="48" fill="var(--color-success)" stroke="var(--shine)" />
        <path className="payment-check" pathLength="1" d="m349 292 14 15 28-32" stroke="var(--secondary)" strokeWidth="9" fill="none" />
      </g>
    </>
  );
}

function Portfolio() {
  return (
    <>
      <g transform="translate(180 30) skewY(26.565)">
        <rect x="-9" y="6" width="240" height="181" rx="12" fill="var(--wall)" />
        <rect width="240" height="181" rx="12" fill="var(--roof)" />
        <path d="M0 28h240" />
        <path d="M15 14h30" stroke="var(--accent)" strokeDasharray="1 12" strokeWidth="7" />
        <path d="M68 14h150" strokeWidth="5" />
        <circle cx="175" cy="71" r="22" fill="var(--accent)" stroke="var(--shine)" />
        <path d="M12 151 91 57l44 53 23-20 70 61Z" fill="var(--wall)" />
        <path d="m61 93 30-36 32 39-23-10-10 12-8-16Z" fill="var(--window)" />
        <path d="M12 151q37-50 108-16t108-17v45H12Z" fill="var(--shade)" />
      </g>
      <g className="project-float">
        <path d="m341 200 82 54-35 6 19 43-21 10-20-43-24 26Z" fill="var(--accent)" stroke="var(--shine)" strokeWidth="4" />
      </g>
    </>
  );
}

const illustrations = { properties: Properties, portfolio: Portfolio, pipeline: Pipeline, payments: Payments };
export type IllustrationName = keyof typeof illustrations;

export function ProjectIllustration({ name }: { name: IllustrationName }) {
  const Illustration = illustrations[name];
  const edge = useId();
  return (
    <svg className="project-art" viewBox="0 0 600 440" aria-hidden="true">
      <defs>
        <linearGradient id={edge} x2="0" y2="1">
          <stop stopColor="var(--shine)" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity=".12" />
        </linearGradient>
      </defs>
      <g stroke="var(--edge)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
        <path d="M60 279 300 399 540 279v15L300 414 60 294Z" fill="var(--shade)" />
        <path d="M60 262 300 382 540 262v16L300 398 60 278Z" fill="var(--wall)" />
        <path d="M60 262 300 142 540 262 300 382Z" fill="var(--roof)" />
        <path d="M300 382v32" />
        <path d="m83 297 54 27m13 6 8 4m9 4 8 4" stroke="var(--accent)" strokeWidth="4" />
        <path d="M60 278 300 398 540 278" stroke={`url(#${edge})`} fill="none" strokeWidth="3" />
        <Illustration />
      </g>
    </svg>
  );
}
